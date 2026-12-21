import assert from "node:assert/strict";
import test from "node:test";
import { isStudentFacingCategory } from "./examCategories.ts";

test("keeps NGAT/GAT visible when backend uses the compact ngatgat slug", () => {
  assert.equal(isStudentFacingCategory("ngatgat"), true);
  assert.equal(isStudentFacingCategory("NGAT/GAT"), true);
  assert.equal(isStudentFacingCategory("ngat-gat"), true);
  assert.equal(isStudentFacingCategory("gat"), true);
});

test("keeps Exit Exam visible and unrelated categories hidden", () => {
  assert.equal(isStudentFacingCategory("exit-exam"), true);
  assert.equal(isStudentFacingCategory("Exit Exam"), true);
  assert.equal(isStudentFacingCategory("grade-12-natural"), false);
  assert.equal(isStudentFacingCategory("job-exam"), false);
});
