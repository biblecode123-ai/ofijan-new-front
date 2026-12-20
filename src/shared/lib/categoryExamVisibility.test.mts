import test from "node:test";
import assert from "node:assert/strict";
import { filterCategoryExamsForStudent } from "./categoryExamVisibility.ts";

const exams = [
  { id: 1, departmentId: 10 },
  { id: 2, departmentId: 20 },
  { id: 3, departmentId: undefined },
];

test("GAT/NGAT keeps shared exams visible regardless of student department", () => {
  assert.deepEqual(filterCategoryExamsForStudent(exams, false, 10), exams);
});

test("department-scoped categories only show the student's department exams", () => {
  assert.deepEqual(
    filterCategoryExamsForStudent(exams, true, 10),
    [{ id: 1, departmentId: 10 }],
  );
});

test("department-scoped category keeps all exams when student has no department", () => {
  assert.deepEqual(filterCategoryExamsForStudent(exams, true, null), exams);
});
