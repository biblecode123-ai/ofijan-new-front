// Contract tests for useDepartmentNotes — `npm test`.
//
// Behavior contract:
//  1. On the notes tab: fetch notes for the current department, keep only
//     active ones, expose loading.
//  2. A fetch for department X never applies once X is no longer current —
//     both after the effect cleanup runs and in the render-before-cleanup
//     window (the currentIdRef guard; removing it fails test 2).
//  3. Refetch only when the department or tab actually changes; leaving the
//     notes tab clears without fetching.
//  4. A rejected fetch leaves notes empty and loading false.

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

const drain = () => new Promise<void>((r) => setImmediate(r));

const render = (id: string, tab: "exams" | "notes") =>
  harness.render(useDepartmentNotes, id, tab);
const commit = (id: string, tab: "exams" | "notes") => {
  render(id, tab);
  harness.flushEffects();
};

test("fetches active notes for the current department", async () => {
  harness.reset();
  const calls: any[] = [];
  const d = deferred();
  fixtures.list = (params: any) => {
    calls.push(params);
    return d.promise;
  };

  commit("11", "notes");
  assert.deepEqual(calls, [{ page: 1, department_id: "11" }]);
  assert.equal(render("11", "notes").notesLoading, true);

  d.resolve({
    data: [
      { id: 1, title: "Active note" },
      { id: 2, title: "Disabled", is_active: 0 },
      { id: 3, title: "Also active", is_active: true },
    ],
  });
  await drain();
  const view = render("11", "notes");
  assert.deepEqual(
    view.notes.map((n: any) => n.title),
    ["Active note", "Also active"],
  );
  assert.equal(view.notesLoading, false);
  harness.unmount();
});

test("stale responses never apply — both race windows", async () => {
  harness.reset();

  // Window 1: the effect cleanup ran (cancelled) when the id changed.
  const calls: string[] = [];
  const d1 = deferred();
  const d2 = deferred();
  fixtures.list = (params: any) => {
    calls.push(String(params.department_id));
    return String(params.department_id) === "1" ? d1.promise : d2.promise;
  };

  commit("1", "notes");
  commit("2", "notes");
  assert.deepEqual(calls, ["1", "2"], "dept-2 fetch starts");

  d1.resolve({ data: [{ id: 99, title: "STALE" }] });
  await drain();
  assert.equal(render("2", "notes").notes.length, 0);

  d2.resolve({ data: [{ id: 5, title: "CURRENT" }] });
  await drain();
  assert.deepEqual(
    render("2", "notes").notes.map((n: any) => n.title),
    ["CURRENT"],
  );

  // Window 2: id changed (ref updated during render) but the cleanup has NOT
  // run yet — only the currentIdRef guard catches this one.
  harness.reset();
  const e1 = deferred();
  const e2 = deferred();
  fixtures.list = (params: any) =>
    String(params.department_id) === "1" ? e1.promise : e2.promise;

  commit("1", "notes");
  render("2", "notes"); // render only — no flush, cleanup not yet run

  e1.resolve({ data: [{ id: 99, title: "STALE 2" }] });
  await drain();
  assert.equal(
    render("2", "notes").notes.length,
    0,
    "stale result discarded before cleanup runs",
  );

  commit("2", "notes");
  e2.resolve({ data: [{ id: 5, title: "CURRENT 2" }] });
  await drain();
  assert.deepEqual(
    render("2", "notes").notes.map((n: any) => n.title),
    ["CURRENT 2"],
  );
  harness.unmount();
});

test("refetches only when the department or tab changes", () => {
  harness.reset();
  const calls: string[] = [];
  fixtures.list = (params: any) => {
    calls.push(String(params.department_id));
    return deferred().promise; // never resolves; irrelevant here
  };

  commit("1", "notes");
  commit("1", "notes"); // same id+tab → no refetch
  assert.deepEqual(calls, ["1"]);

  commit("2", "notes"); // id change → refetch
  assert.deepEqual(calls, ["1", "2"]);

  const view = render("2", "exams"); // tab change → clear, no fetch
  commit("2", "exams");
  assert.deepEqual(calls, ["1", "2"]);
  assert.deepEqual(view.notes, []);
  harness.unmount();
});

test("a rejected fetch leaves notes empty and loading false", async () => {
  harness.reset();
  const d = deferred();
  fixtures.list = () => d.promise;

  commit("9", "notes");
  d.reject(new Error("network down"));
  await drain();

  const view = render("9", "notes");
  assert.deepEqual(view.notes, []);
  assert.equal(view.notesLoading, false);
  harness.unmount();
});
