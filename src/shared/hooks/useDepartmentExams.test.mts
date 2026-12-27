// Contract tests for useDepartmentExams / mapRawExams — `npm test`.
//
// Behavior contract:
//  1. mapRawExams: raw payload → display shape (year chain, gating,
//     duration 0 when unknown, count coalescing) — table below.
//  2. Hook fetch: missing counts resolved via /api/exam-counts; visibility
//     gate (gated hidden for non-plan-holders); count gate (drops <15,
//     keeps unknown); totals aggregate.
//  3. Year groups (newest first, "E.C." labels) + year-tab/search
//     filtering; invalid year tab resets.
//  4. A stale department response after an id change is discarded.

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

if (!(globalThis as any).__ofijanHookTestLoader) {
  register("./__tests__/aliasHooks.mjs", import.meta.url);
  (globalThis as any).__ofijanHookTestLoader = true;
}

const { harness } = await import("./__tests__/reactHarness.mjs");
const { fixtures } = await import("./__tests__/apiClientStub.mjs");
const { mapRawExams, useDepartmentExams } = await import(
  "./useDepartmentExams.ts"
);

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

/* ── 1. Mapping contract (pure, table-driven) ─────────────────────────── */

const MAPPING_CASES: [string, any, Record<string, unknown>][] = [
  ["academic_year wins", { exam_title: "A 2016", academic_year: "2016 E.C." }, { academicYear: "2016 E.C." }],
  ["year field is the first fallback", { name: "B", year: "2017" }, { academicYear: "2017" }],
  ["4-digit title year is the last fallback", { exam_title: "Exit 2018 Final" }, { academicYear: "2018" }],
  ["no year anywhere stays null", { name: "No Year" }, { academicYear: null }],
  ["is_premium gates", { name: "P", is_premium: true }, { gated: true, isPremium: true }],
  ["tutorial audience gates", { name: "T", audience: "tutorial" }, { gated: true }],
  ["unknown duration maps to 0", { name: "D" }, { duration: 0, hasGamingMode: true }],
  ["seconds-based category time converts to minutes", { name: "GAT", total_time: 7200, category: { name: "GAT", time_limit_unit_seconds: true } }, { duration: 120 }],
  ["minute-based category time stays in minutes", { name: "Exit Exam", total_time: 180, category: { name: "Exit Exam", time_limit_unit_seconds: false } }, { duration: 180 }],
  ["pre-normalized duration is not converted twice", { name: "GAT", duration: 120, total_time: 7200, category: { name: "GAT", time_limit_unit_seconds: true } }, { duration: 120 }],
  ["exam_category relation supplies the seconds flag", { name: "GAT", total_time: 1200, exam_category: { name: "GAT", time_limit_unit_seconds: 1 } }, { duration: 20 }],
  ["large duration field is normalized from seconds", { name: "GAT", duration: 7200 }, { duration: 120 }],
  ["top-level seconds flag is honored", { name: "GAT", total_time: 5400, time_limit_unit_seconds: "1" }, { duration: 90 }],
  ["snake_case count coalesces", { name: "C", question_count: 25 }, { totalQuestions: 25 }],
];

test("mapRawExams maps every payload variant per the table", () => {
  const mapped = mapRawExams(
    MAPPING_CASES.map(([, raw]) => ({ ...raw })),
    { fallbackCategory: "Medicine", yearFromTitle: true },
  );
  MAPPING_CASES.forEach(([name, , expected], i) => {
    for (const [field, value] of Object.entries(expected)) {
      assert.equal(
        (mapped[i] as any)[field],
        value,
        `${name}: ${field}`,
      );
    }
  });
  // Category/topic fall back to the provided name; nulls are skipped.
  assert.equal(mapped[0].category, "Medicine");
  assert.equal(mapped[0].topic, "Medicine");
  assert.equal(mapRawExams([null, { id: 1, name: "X" }] as any, { fallbackCategory: "X" }).length, 1);
});

test("yearFromTitle=false keeps years metadata-only", () => {
  const [only] = mapRawExams([{ exam_title: "Exit 2018 Final" }], {
    fallbackCategory: "Exit Exam",
  });
  assert.equal(only.academicYear, null);
});

/* ── 2-4. Hook behavior ───────────────────────────────────────────────── */

const PAYLOAD = {
  department: { id: 7, name: "Medicine" },
  exams: [
    { id: 1, name: "Anatomy 2016", academic_year: "2016 E.C.", questions_count: 20, duration: 90 },
    { id: 2, name: "Physio 2017", year: "2017" }, // missing count → resolved 42
    { id: 3, name: "Micro", totalQuestions: 3 }, // micro-set → gated out
    { id: 4, name: "Premium", is_premium: true, question_count: 30 }, // gated
  ],
};

function makeSpy() {
  const calls: string[] = [];
  return { setYearTab: (v: string) => calls.push(v), calls };
}

test("fetch resolves missing counts and applies both gates", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => PAYLOAD;

  const fetchCalls: string[] = [];
  const realFetch = globalThis.fetch;
  globalThis.fetch = (async (url: any) => {
    fetchCalls.push(String(url));
    return { ok: true, json: async () => ({ counts: { "2": 42 } }) };
  }) as any;

  try {
    const { setYearTab } = makeSpy();
    const commit = () => {
      harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
      harness.flushEffects();
    };
    commit();
    await drain();
    commit();
    const view = harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");

    assert.equal(view.loading, false);
    assert.equal(view.department.name, "Medicine");
    assert.ok(
      fetchCalls.length === 1 && fetchCalls[0].includes("ids=2"),
      "exactly the missing ids go to /api/exam-counts",
    );

    // Premium exams stay LISTED for every student (ExamCard locks them —
    // see the visibility note in useDepartmentExams); the count gate drops
    // the micro-set; the unknown count (0 → 42) stays.
    assert.deepEqual(
      view.gatedExams.map((e: any) => e.id),
      ["1", "2", "4"],
    );
    // totalQuestions aggregates ALL department exams — including the
    // gated-out micro-set (3) — not just the visible gatedExams list.
    assert.equal(view.totalQuestions, 20 + 42 + 30 + 3);
    // Newest year first; every year chip names the Ethiopian calendar,
    // whether or not the CMS label carried "E.C." ("2017" -> "2017 E.C.").
    assert.deepEqual(
      view.yearGroups.map((g: any) => [g.key, g.label]),
      [
        ["2017", "2017 E.C."],
        ["2016", "2016 E.C."],
      ],
    );
    assert.equal(view.unclassifiedCount, 2);

    // Plan-holder sees the gated exam too.
    const holder = harness.render(useDepartmentExams, "7", true, "all", setYearTab, "");
    assert.deepEqual(
      holder.gatedExams.map((e: any) => e.id),
      ["1", "2", "4"],
    );
    assert.equal(holder.totalQuestions, 20 + 42 + 30 + 3);
  } finally {
    globalThis.fetch = realFetch;
    harness.unmount();
  }
});

test("year tab and search filtering", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => PAYLOAD;
  const { setYearTab } = makeSpy();

  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();

  const CASES: [string, string, string, string[]][] = [
    ["year tab narrows", "2016", "", ["1"]],
    ["search is case-insensitive across name", "all", "PHYSIO", ["2"]],
    ["no match filters everything", "all", "zzz", []],
  ];
  for (const [name, yearTab, query, expected] of CASES) {
    const view = harness.render(useDepartmentExams, "7", false, yearTab, setYearTab, query);
    assert.deepEqual(
      view.filteredExams.map((e: any) => e.id),
      expected,
      name,
    );
  }
  harness.unmount();
});

test("an invalid year tab resets to all", async () => {
  harness.reset();
  fixtures.getDepartmentExams = async () => PAYLOAD;
  const { setYearTab, calls } = makeSpy();

  harness.render(useDepartmentExams, "7", false, "all", setYearTab, "");
  harness.flushEffects();
  await drain();
  assert.deepEqual(calls, [], "valid tab never resets");

  harness.render(useDepartmentExams, "7", false, "bogus", setYearTab, "");
  harness.flushEffects();
  assert.deepEqual(calls, ["all"]);
  harness.unmount();
});

test("a stale department response after an id change is discarded", async () => {
  harness.reset();
  const d1 = deferred();
  const d2 = deferred();
  fixtures.getDepartmentExams = (id: any) =>
    String(id) === "1" ? d1.promise : d2.promise;
  const { setYearTab } = makeSpy();
  const render = (id: string) =>
    harness.render(useDepartmentExams, id, false, "all", setYearTab, "");

  render("1");
  harness.flushEffects();
  render("2");
  harness.flushEffects();

  // LATE dept-1 response must not leak into dept-2 state.
  d1.resolve({ department: { name: "OLD DEPT" }, exams: [{ id: 1, name: "old exam" }] });
  await drain();
  let view = render("2");
  assert.equal(view.department, null);
  assert.equal(view.loading, true);

  d2.resolve({ department: { name: "NEW DEPT" }, exams: [] });
  await drain();
  view = render("2");
  assert.equal(view.department.name, "NEW DEPT");
  assert.equal(view.loading, false);
  harness.unmount();
});
