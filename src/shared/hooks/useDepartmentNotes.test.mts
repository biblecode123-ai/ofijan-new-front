// Unit tests for useDepartmentNotes — run by `npm test` (node --test).
//
// These lock in the race-condition fix: a fetch initiated for department X
// must NEVER apply its result once X is no longer the current department,
// regardless of React's batching behavior. The hook guards this with a
// currentIdRef plus an effect cleanup (cancelled) flag, and the
// "discards stale results" test below fails if that guard is removed.
//
// Infrastructure: no DOM/deps — the alias loader redirects 'react' to a
// minimal harness (reactHarness.mjs) and '@shared/lib/apiClient' to a stub
// (apiClientStub.mjs), so the real hook module runs its genuine logic.

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

if (!(globalThis as any).__ofijanHookTestLoader) {
  register("./__tests__/aliasHooks.mjs", import.meta.url);
  (globalThis as any).__ofijanHookTestLoader = true;
}

const { harness } = await import("./__tests__/reactHarness.mjs");
const { fixtures } = await import("./__tests__/apiClientStub.mjs");
const { useDepartmentNotes } = await import("./useDepartmentNotes.ts");

function deferred() {
  let resolve!: (v: any) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<any>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/** Let pending promise continuations (the hook's .then/.catch/.finally) run. */
const drain = () => new Promise<void>((r) => setImmediate(r));

test("fetches and filters active notes for the current department", async () => {
  harness.reset();
  const calls: any[] = [];
  const d = deferred();
  fixtures.list = (params: any) => {
    calls.push(params);
    return d.promise;
  };

  harness.render(useDepartmentNotes, "11", "notes");
  harness.flushEffects();
  assert.deepEqual(calls, [{ page: 1, department_id: "11" }]);

  d.resolve({
    data: [
      { id: 1, title: "Active note" },
      { id: 2, title: "Disabled note", is_active: 0 },
      { id: 3, title: "Also active", is_active: true },
    ],
  });
  await drain();

  // Re-render to observe state updates made by the promise continuations.
  const view = harness.render(useDepartmentNotes, "11", "notes");
  assert.deepEqual(
    view.notes.map((n: any) => n.title),
    ["Active note", "Also active"],
  );
  assert.equal(view.notesLoading, false);
  harness.unmount();
});

test("discards stale results when the department changes mid-flight", async () => {
  harness.reset();
  const calls: any[] = [];
  const d1 = deferred();
  const d2 = deferred();
  // Route each call by the department id requested at call time.
  fixtures.list = (params: any) => {
    calls.push(params.department_id);
    return String(params.department_id) === "1" ? d1.promise : d2.promise;
  };

  harness.render(useDepartmentNotes, "1", "notes");
  harness.flushEffects();
  assert.deepEqual(calls, ["1"]);

  // Switch departments while the dept-1 fetch is still in flight.
  harness.render(useDepartmentNotes, "2", "notes");
  harness.flushEffects();
  assert.deepEqual(calls, ["1", "2"]); // dept-2 fetch started

  // LATE response from the STALE dept-1 fetch must be discarded entirely.
  d1.resolve({ data: [{ id: 99, title: "STALE NOTE" }] });
  await drain();
  let view = harness.render(useDepartmentNotes, "2", "notes");
  assert.equal(view.notes.length, 0, "stale department notes must not apply");

  // Second window: the id has changed (ref updated during render) but the
  // effect cleanup has NOT run yet — only the currentIdRef guard catches
  // results that land between render and effect flush.
  harness.reset();
  const e1 = deferred();
  const e2 = deferred();
  fixtures.list = (params: any) =>
    String(params.department_id) === "1" ? e1.promise : e2.promise;

  harness.render(useDepartmentNotes, "1", "notes");
  harness.flushEffects();
  harness.render(useDepartmentNotes, "2", "notes"); // render only — no flush

  e1.resolve({ data: [{ id: 99, title: "STALE NOTE 2" }] });
  await drain();
  view = harness.render(useDepartmentNotes, "2", "notes");
  assert.equal(
    view.notes.length,
    0,
    "stale result must be discarded even before the cleanup runs",
  );

  // Flush: the dept-2 effect finally runs, and its response applies.
  harness.flushEffects();
  e2.resolve({ data: [{ id: 5, title: "CURRENT NOTE 2" }] });
  await drain();
  view = harness.render(useDepartmentNotes, "2", "notes");
  assert.deepEqual(view.notes.map((n: any) => n.title), ["CURRENT NOTE 2"]);
  assert.equal(view.notesLoading, false);
  harness.unmount();
});

test("does not refetch when id and section tab are unchanged", () => {
  harness.reset();
  const calls: any[] = [];
  fixtures.list = (params: any) => {
    calls.push(params);
    return deferred().promise; // never resolves; irrelevant here
  };

  harness.render(useDepartmentNotes, "3", "notes");
  harness.flushEffects();
  harness.render(useDepartmentNotes, "3", "notes");
  harness.flushEffects();
  assert.equal(calls.length, 1, "unchanged deps must not trigger a refetch");
  harness.unmount();
});

test("clears notes and skips fetching on the exams tab", () => {
  harness.reset();
  const calls: any[] = [];
  fixtures.list = (params: any) => {
    calls.push(params);
    return deferred().promise;
  };

  harness.render(useDepartmentNotes, "4", "notes");
  harness.flushEffects();
  assert.equal(calls.length, 1);

  // Switch to the exams tab: notes clear, no new fetch.
  let view = harness.render(useDepartmentNotes, "4", "exams");
  harness.flushEffects();
  assert.equal(calls.length, 1, "exams tab must not fetch notes");
  view = harness.render(useDepartmentNotes, "4", "exams");
  assert.deepEqual(view.notes, []);
  harness.unmount();
});

test("a rejected fetch leaves notes empty and loading false", async () => {
  harness.reset();
  const d = deferred();
  fixtures.list = () => d.promise;

  harness.render(useDepartmentNotes, "9", "notes");
  harness.flushEffects();

  d.reject(new Error("network down"));
  await drain();

  const view = harness.render(useDepartmentNotes, "9", "notes");
  assert.deepEqual(view.notes, []);
  assert.equal(view.notesLoading, false);
  harness.unmount();
});
