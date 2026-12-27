import assert from "node:assert/strict";
import { test } from "node:test";
import { homeTotals } from "./homeTotals.ts";

test("states both live totals", () => {
  assert.equal(
    homeTotals({ questionCount: 51234, exitExamDepartmentCount: 60 }),
    "It currently has 51,234 practice questions, with Exit Exams for 60 departments.",
  );
});

test("never prints a missing total as zero", () => {
  assert.equal(homeTotals({ questionCount: 0, exitExamDepartmentCount: 0 }), null);
  assert.equal(homeTotals({ questionCount: 9, exitExamDepartmentCount: 0 }), "It currently has 9 practice questions.");
  assert.equal(homeTotals({ questionCount: 0, exitExamDepartmentCount: 1 }), "It currently has Exit Exams for 1 department.");
});
