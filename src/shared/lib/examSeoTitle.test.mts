import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildExamSeoTitle,
  cleanExamPhrase,
  disambiguateExamTitle,
  trimExamTitle,
  withAnswersSuffix,
  MAX_EXAM_SEO_TITLE,
} from "./examSeoTitle.ts";

const ACCOUNTING = "Accounting and  Finance";

test("keeps the real exam title and its part number instead of collapsing to one shared title", () => {
  const first = buildExamSeoTitle({
    title: "Cost and Managerial Accounting I Model Exit Examination",
    departmentName: ACCOUNTING,
  });
  const second = buildExamSeoTitle({
    title: "Cost and Managerial Accounting II Model Exit Examination",
    departmentName: ACCOUNTING,
  });
  assert.equal(first, "Cost and Managerial Accounting I Model Exit Examination");
  assert.equal(second, "Cost and Managerial Accounting II Model Exit Examination");
  assert.notEqual(first, second);
});

test("never appends Exam to a title that already ends in Exam", () => {
  const title = buildExamSeoTitle({
    title: "Advanced Financial Accounting I Tutorial Questions",
    departmentName: ACCOUNTING,
  });
  assert.equal(title, "Advanced Financial Accounting I Tutorial Questions");
  assert.doesNotMatch(title, /Exam Exam/);
});

test("drops the repeated exam word when context is added", () => {
  const title = buildExamSeoTitle({
    title: "Computer Science Model Exam",
    departmentName: "Computer Science",
    year: "2015",
  });
  assert.equal(title, "Computer Science Model Exam - 2015");
  assert.doesNotMatch(title, /Exam Exam/);
});

test("uses the full title when it fits, with a readable department", () => {
  const title = buildExamSeoTitle({
    title: "communication stearm",
    departmentName: "Electrical and Computer Engineering",
  });
  assert.equal(title, "communication stearm - Electrical & Computer Engineering");
  assert.ok(title.length <= MAX_EXAM_SEO_TITLE);
});

test("respects the maximum length and cuts at a word boundary", () => {
  const long = "An Extremely Long Official Examination Title About Advanced Financial Reporting And Audit Practice Standards";
  const title = buildExamSeoTitle({ title: long });
  assert.ok(title.length <= MAX_EXAM_SEO_TITLE);
  assert.ok(title.endsWith("…"));
  assert.doesNotMatch(title, /\s…$/);
  assert.equal(trimExamTitle("Short title"), "Short title");
});

test("removes doubled words in data and text", () => {
  assert.equal(cleanExamPhrase("Electrical & Exam Exam"), "Electrical & Exam");
  assert.equal(cleanExamPhrase("Accounting and  Finance"), "Accounting and Finance");
});

test("keeps 'with Answers' only when it still fits", () => {
  assert.equal(withAnswersSuffix("Financial Management I"), "Financial Management I with Answers");
  assert.equal(withAnswersSuffix("Already has Answers"), "Already has Answers");
  const long = "An Extremely Long Official Examination Title About Advanced Financial Reporting";
  assert.equal(withAnswersSuffix(long), long);
});

test("numbers exams that really share a title, by id order", () => {
  const siblings = [
    { id: "10056", title: "Accounting & Finance Model Exam" },
    { id: "10055", title: "Accounting & Finance Model Exam" },
    { id: "57", title: "Other exam" },
  ];
  assert.equal(disambiguateExamTitle("Accounting & Finance Model Exam", "10055", siblings), "Accounting & Finance Model Exam (Part 1)");
  assert.equal(disambiguateExamTitle("Accounting & Finance Model Exam", "10056", siblings), "Accounting & Finance Model Exam (Part 2)");
  assert.equal(disambiguateExamTitle("Other exam", "57", siblings), "Other exam");
});
