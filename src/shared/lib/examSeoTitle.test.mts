import { test } from "node:test";
import assert from "node:assert/strict";
import { examSeoTitle } from "./examSeoTitle.ts";

const cs = "Computer Science";

test("keeps the exam's subject", () => {
  assert.equal(
    examSeoTitle({ title: "Networking Model exam", departmentName: cs, hasAnswers: true }),
    "Networking Model exam - Computer Science",
  );
  assert.equal(
    examSeoTitle({ title: "Artificial Intelligence — Advanced Practice Examination (100 Questions)", departmentName: cs }),
    "Artificial Intelligence — Advanced Practice Exam",
  );
});

test("exams of one department get different titles", () => {
  const titles = [
    "System and Network Administration model Exit Exam",
    "Computer Science Exit Examination model – Operating Systems – 2018",
    "Object-Oriented Programming model exam",
    "Computer Science Exit Exam 2016",
    "Web Programming – 100 Comprehensive MCQs",
  ].map((title) => examSeoTitle({ title, departmentName: cs }));
  assert.equal(new Set(titles).size, titles.length);
});

test("never repeats a word it added", () => {
  const title = examSeoTitle({ title: "Comprehensive Nursing Exit Examination Paper Number Two", departmentName: "Nursing" });
  assert.equal(title, "Comprehensive Nursing Exit Exam Paper Number Two");
  assert.doesNotMatch(title, /exam exam/i);
});

test("adds the year, department and answers only when they fit", () => {
  assert.equal(
    examSeoTitle({ title: "Nursing Exit Exam", departmentName: "Nursing", year: "2016", hasAnswers: true }),
    "Nursing Exit Exam 2016 with Answers",
  );
  assert.equal(examSeoTitle({ title: "Computer Science Exit Exam 2016", departmentName: cs, year: "2016" }), "Computer Science Exit Exam 2016");
});

test("always fits a search result", () => {
  for (const title of [
    "Graduate Admission Test (GAT) Model Exam - Quantitative and Logical Reasoning",
    "Ethiopian National Graduate Admission Test (NGAT) – 100 Practice Questions",
    "x".repeat(90),
  ]) {
    assert.ok(examSeoTitle({ title, departmentName: cs, year: "2018", hasAnswers: true }).length <= 50, title);
  }
});
