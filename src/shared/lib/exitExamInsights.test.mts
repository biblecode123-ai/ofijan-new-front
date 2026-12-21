import { test } from "node:test";
import assert from "node:assert/strict";
import { formatRate, hardestCourses, hasPublishableInsights, parseInsights } from "./exitExamInsights.ts";

const api = {
  data: {
    generated_at: "2026-12-21T06:00:00+03:00",
    thresholds: { min_course_answers: 50, min_course_students: 10, min_department_students: 10 },
    departments: [
      {
        department_id: 1, department_name: "Computer  Science", answers: 900, students: 40, attempts: 60, correct_rate: 61.2,
        courses: [
          { course_id: 10, course_name: "Compiler Design", answers: 120, students: 30, correct_rate: 38.5 },
          { course_id: 11, course_name: "Databases", answers: 200, students: 35, correct_rate: 70 },
        ],
      },
      {
        department_id: 2, department_name: "Nursing", answers: 400, students: 20, attempts: 25, correct_rate: 55,
        courses: [{ course_id: 20, course_name: "Pharmacology", answers: 90, students: 15, correct_rate: 41 }],
      },
      { department_id: 3, department_name: "", answers: 10, students: 10, attempts: 1, correct_rate: 1, courses: [] },
    ],
  },
};

test("parses the API, tidies names and drops nameless departments", () => {
  const i = parseInsights(api)!;
  assert.equal(i.departments.length, 2);
  assert.equal(i.departments[0].departmentName, "Computer Science");
  assert.deepEqual(i.totals, { departments: 2, answers: 1300, students: 60 });
  assert.equal(i.thresholds.minCourseAnswers, 50);
});

test("hardest courses across departments, lowest share correct first", () => {
  const hardest = hardestCourses(parseInsights(api)!, 2);
  assert.deepEqual(hardest.map((c) => `${c.courseName}/${c.departmentName}`), ["Compiler Design/Computer Science", "Pharmacology/Nursing"]);
});

test("publishable only with at least one course", () => {
  assert.equal(hasPublishableInsights(parseInsights(api)), true);
  assert.equal(hasPublishableInsights(parseInsights({ data: { departments: [] } })), false);
  assert.equal(hasPublishableInsights(null), false);
  assert.equal(parseInsights({}), null);
});

test("rates print without needless decimals", () => {
  assert.equal(formatRate(40), "40%");
  assert.equal(formatRate(38.5), "38.5%");
});
