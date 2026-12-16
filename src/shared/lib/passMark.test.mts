import { test } from "node:test";
import assert from "node:assert/strict";
import { NATIONAL_PASS_MARK, passMarkLabel, resolvePassMark, resolvePassed } from "./passMark.ts";

test("uses the first pass mark the backend sent", () => {
  assert.deepEqual(resolvePassMark(undefined, null, "60", 70), { value: 60, isDefault: false });
  assert.deepEqual(resolvePassMark(55.5), { value: 55.5, isDefault: false });
});

test("falls back to the national 50% only when none is usable, and says so", () => {
  const pm = resolvePassMark(undefined, null, "", 0, -5, 150, "abc", true);
  assert.deepEqual(pm, { value: NATIONAL_PASS_MARK, isDefault: true });
  assert.equal(passMarkLabel(pm), "50% (national pass mark)");
  assert.equal(passMarkLabel(resolvePassMark(50)), "50%");
  assert.equal(passMarkLabel(resolvePassMark(65)), "65%");
});

test("prefers the backend's passed flag, else compares with the pass mark", () => {
  const pm60 = resolvePassMark(60);
  assert.equal(resolvePassed(true, 10, pm60), true);
  assert.equal(resolvePassed(false, 90, pm60), false);
  assert.equal(resolvePassed(undefined, 59.9, pm60), false);
  assert.equal(resolvePassed(undefined, 60, pm60), true);
  // The old page passed 55% against a hard-coded 50 even when the exam needs 60.
  assert.equal(resolvePassed(null, 55, pm60), false);
});
