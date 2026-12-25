import test from "node:test";
import assert from "node:assert/strict";
import { normalizeExamDurationMinutes } from "./examDuration.ts";

test("keeps ordinary minute-based exam durations unchanged", () => {
  assert.equal(normalizeExamDurationMinutes(120), 120);
  assert.equal(normalizeExamDurationMinutes("90"), 90);
});

test("converts legacy second-based durations to minutes", () => {
  assert.equal(normalizeExamDurationMinutes(7200), 120);
  assert.equal(normalizeExamDurationMinutes("5400"), 90);
});

test("returns null for missing, invalid, or non-positive durations", () => {
  for (const value of [null, undefined, "", "unknown", 0, -5, Infinity]) {
    assert.equal(normalizeExamDurationMinutes(value), null);
  }
});
