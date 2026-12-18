import { test } from "node:test";
import assert from "node:assert/strict";
import { isFocusExamCategory, isIndexableFocusExam } from "./seoExamVisibility.ts";

test("recognizes only Exit Exam and NGAT/GAT categories", () => {
  assert.equal(isFocusExamCategory(5), true);
  assert.equal(isFocusExamCategory("7"), true);
  assert.equal(isFocusExamCategory("NGAT/GAT"), true);
  assert.equal(isFocusExamCategory("Exit Exam"), true);
  assert.equal(isFocusExamCategory(3), false);
  assert.equal(isFocusExamCategory("Grade 12"), false);
  assert.equal(isFocusExamCategory(null), false);
});

test("sitemap includes exams with an explicit focus category", () => {
  const focusDepartments = new Set(["101"]);
  assert.equal(isIndexableFocusExam({ id: 1, exam_category_id: 5 }, focusDepartments), true);
  assert.equal(isIndexableFocusExam({ id: 2, category: { slug: "gat" } }, focusDepartments), true);
});

test("sitemap excludes non-focus and unknown categories even if department matches", () => {
  const focusDepartments = new Set(["101"]);
  assert.equal(isIndexableFocusExam({ id: 1, exam_category_id: 3, department_id: 101 }, focusDepartments), false);
  assert.equal(isIndexableFocusExam({ id: 2, department_id: 999 }, focusDepartments), false);
  assert.equal(isIndexableFocusExam({ id: 3 }, focusDepartments), false);
});

test("missing category may be resolved only through a known focus department", () => {
  const focusDepartments = new Set(["101"]);
  assert.equal(isIndexableFocusExam({ id: 1, department_id: 101 }, focusDepartments), true);
  assert.equal(isIndexableFocusExam({ id: 2, department: { id: 101 } }, focusDepartments), true);
});
