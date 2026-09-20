// Unit tests for useDepartmentExams — run by `npm test` (node --test).
//
// Coverage:
//  - raw payload → ExamItem mapping (year chain: academic_year → year → title;
//    gated flag; category/topic fallbacks; duration 0 for unknown)
//  - missing-count resolution through /api/exam-counts (real
//    resolveExamCounts module; its global fetch is intercepted here)
//  - visibility gate (gated exams hidden for non-plan-holders)
//  - question-count gate (drops <15, keeps unknown/0)
//  - year grouping + search + year-tab filtering
//  - invalid year tab resets to "all"
//  - stale department fetch discarded when the id changes mid-flight
//    (the `cancelled` guard — removing it fails the race test)
//
// Same rig as useDepartmentNotes.test.mts: alias loader + react harness.

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

if (!(globalThis as any).__ofijanHookTestLoader) {
  register("./__tests__/aliasHooks.mjs", import.meta.url);
  (globalThis as any).__ofijanHookTestLoader = true;
}

const { harness } = await import("./__tests__/reactHarness.mjs");
const { fixtures } = await import("./__tests__/apiClientStub.mjs");
const { useDepartmentExams } = await import("./useDepartmentExams.ts");

function deferred() {
  let resolve!: (v: any) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<any>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const drain = () => new Promise<void>((r) => setImmediate(r));

function makeSetYearTabSpy() {
  const calls: string[] = [];
  const setYearTab = (v: string) => calls.push(v);
  return { setYearTab, calls };
}

const DEPARTMENT_PAYLOAD = {
  department: { id: 7, name: "Medicine" },
  exams: [
    // explicit academic_year + real count + duration
    { id: 1, exam_title: "Anatomy 2016", academic_year: "2016 E.C.", questions_count: 20, duration: 90 },
    // year field only, missing count (resolved via /api/exam-counts)
    { id: 2, name: "Physio 2017", year: "2017", totalQuestions: 0 },
    // no year metadata → extracted from the title; micro-set (<15 Qs)
    { id: 3, exam_title: "Exit 2018 Final", totalQuestions: 3 },
    // premium → gated; no duration → 0 ("—" on the card)
    { id: 4, name: "Premium Paper", is_premium: true, question_count: 30 },
  ],
};

test("maps the raw payload: year chain, fallbacks, gated flag, duration", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => DEPARTMENT_PAYLOAD;

  const { setYearTab } = makeSetYearTabSpy();
  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();
  const view = harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");

  assert.equal(view.loading, false);
  assert.equal(view.department.name, "Medicine");
  assert.equal(view.exams.length, 4);

  const [e1, e2, e3, e4] = view.exams;
  // academic_year set explicitly
  assert.equal(e1.academicYear, "2016 E.C.");
  assert.equal(e1.category, "Medicine");
  assert.equal(e1.topic, "Medicine");
  assert.equal(e1.totalQuestions, 20);
  assert.equal(e1.duration, 90);
  assert.equal(e1.gated, false);
  assert.equal(e1.hasGamingMode, true);
  // year field fallback
  assert.equal(e2.academicYear, "2017");
  // title extraction fallback
  assert.equal(e3.academicYear, "2018");
  assert.equal(e3.duration, 0, "unknown duration maps to 0 (card shows —)");
  // premium/audience → gated
  assert.equal(e4.gated, true);
  assert.equal(e4.isPremium, true);

  // Year groups sorted by numeric core.
  assert.deepEqual(
    view.yearGroups.map((g: any) => g.key),
    ["2016", "2017", "2018"],
  );
  assert.deepEqual(
    view.yearGroups.map((g: any) => g.label),
    ["2016 E.C.", "2017", "2018"],
  );
  assert.equal(view.hasYearData, true);
  // Exam 4 ("Premium Paper") carries no year at all — unclassified.
  assert.equal(view.unclassifiedCount, 1);
  harness.unmount();
});

test("resolves missing counts through /api/exam-counts", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => DEPARTMENT_PAYLOAD;

  const fetchCalls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: any) => {
    fetchCalls.push(String(url));
    return { ok: true, json: async () => ({ counts: { "2": 42 } }) };
  }) as any;

  try {
    const { setYearTab } = makeSetYearTabSpy();
    harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
    harness.flushEffects();
    await drain();
    const view = harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");

    // Only exam 2 was missing a count (exam 3 has 3, truthy).
    assert.equal(fetchCalls.length, 1);
    assert.ok(fetchCalls[0].includes("/api/exam-counts"), "hits the count cache route");
    assert.ok(fetchCalls[0].includes("ids=2"), "batches exactly the missing ids");

    // Resolved count lands on the exam; exam 3 keeps its metadata count.
    const e2 = view.exams.find((e: any) => e.id === "2");
    assert.equal(e2.totalQuestions, 42);
  } finally {
    globalThis.fetch = realFetch;
    harness.unmount();
  }
});

test("visibility + question-count gates and the totals aggregate", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => DEPARTMENT_PAYLOAD;

  // Count resolution for exam 2 (its metadata count is 0/missing).
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async () => ({
    ok: true,
    json: async () => ({ counts: { "2": 42 } }),
  })) as any;

  try {
    const { setYearTab } = makeSetYearTabSpy();

  // Non-plan-holder: gated exam hidden; micro-set (<15) dropped; unknown (0→42) kept.
  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();
  let view = harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  assert.deepEqual(
    view.gatedExams.map((e: any) => e.id),
    ["1", "2"],
  );
  assert.equal(view.totalQuestions, 20 + 42);

  // Plan-holder sees the gated exam too.
  view = harness.render(useDepartmentExams, "7", true, "all", setYearTab, "");
  assert.deepEqual(
    view.gatedExams.map((e: any) => e.id),
    ["1", "2", "4"],
  );
  assert.equal(view.totalQuestions, 20 + 42 + 30);
  harness.unmount();
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("search and year-tab filtering drive filteredExams", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => DEPARTMENT_PAYLOAD;

  const { setYearTab } = makeSetYearTabSpy();
  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();

  // Search is case-insensitive across name/topic/category.
  let view = harness.render(useDepartmentExams, "7", false, "all", setYearTab, "PHYSIO");
  assert.deepEqual(
    view.filteredExams.map((e: any) => e.id),
    ["2"],
  );

  // Year tab narrows to that year's exams.
  view = harness.render(useDepartmentExams, "7", false, "2016", setYearTab, "");
  assert.deepEqual(
    view.filteredExams.map((e: any) => e.id),
    ["1"],
  );
  harness.unmount();
});

test("an invalid year tab resets to all", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => DEPARTMENT_PAYLOAD;

  const { setYearTab, calls } = makeSetYearTabSpy();
  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();
  assert.deepEqual(calls, [], "valid tab must not trigger a reset");

  harness.render(useDepartmentExams, "7", false, "bogus", setYearTab, "");
  harness.flushEffects();
  assert.deepEqual(calls, ["all"], "invalid tab resets to all");
  harness.unmount();
});

test("discards a stale department response when the id changes mid-flight", async () => {
  harness.reset();
  const d1 = deferred();
  const d2 = deferred();
  fixtures.getDepartmentExams = (id: any) =>
    String(id) === "1" ? d1.promise : d2.promise;

  const { setYearTab } = makeSetYearTabSpy();
  harness.render(useDepartmentExams, "1", false, "all", setYearTab, "");
  harness.flushEffects();

  // Navigate to another department while dept-1 is still loading.
  harness.render(useDepartmentExams, "2", false, "all", setYearTab, "");
  harness.flushEffects();

  // LATE response from dept 1 must be discarded: no department, still loading.
  d1.resolve({ department: { name: "OLD DEPT" }, exams: [{ id: 1, name: "old exam" }] });
  await drain();
  let view = harness.render(useDepartmentExams, "2", false, "all", setYearTab, "");
  assert.equal(view.department, null, "stale department must not apply");
  assert.deepEqual(view.exams, [], "stale exams must not apply");
  assert.equal(view.loading, true);

  // The current department's response applies.
  d2.resolve({ department: { name: "NEW DEPT" }, exams: [] });
  await drain();
  view = harness.render(useDepartmentExams, "2", false, "all", setYearTab, "");
  assert.equal(view.department.name, "NEW DEPT");
  assert.equal(view.loading, false);
  harness.unmount();
});
