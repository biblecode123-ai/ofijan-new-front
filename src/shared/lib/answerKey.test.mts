import test from "node:test";
import assert from "node:assert/strict";

import { parseCorrectAnswerIndex, resolveCorrectIndex, extractQuestionsArray } from "./answerKey.ts";

const OPTIONS = [
  "Kegel's exercise",
  "Perineal exercises",
  "Buttock tightening",
  "Start loading dose of MgSO4",
];

test("parseCorrectAnswerIndex: numeric index (number and string)", () => {
  assert.equal(parseCorrectAnswerIndex(2, OPTIONS), 2);
  assert.equal(parseCorrectAnswerIndex("2", OPTIONS), 2);
});

test("parseCorrectAnswerIndex: bare letters and parenthesised labels", () => {
  assert.equal(parseCorrectAnswerIndex("b", OPTIONS), 1);
  assert.equal(parseCorrectAnswerIndex("B", OPTIONS), 1);
  assert.equal(parseCorrectAnswerIndex("(b)", OPTIONS), 1);
  assert.equal(parseCorrectAnswerIndex("option c", OPTIONS), 2);
});

test("parseCorrectAnswerIndex: labelled backend form 'D. <option text>'", () => {
  assert.equal(parseCorrectAnswerIndex("D. Start loading dose of MgSO4", OPTIONS), 3);
  assert.equal(parseCorrectAnswerIndex("D) Start loading dose of MgSO4", OPTIONS), 3);
});

test("parseCorrectAnswerIndex: labelled form falls back to the letter when text mismatches", () => {
  assert.equal(parseCorrectAnswerIndex("C. something that is not an option", OPTIONS), 2);
});

test("parseCorrectAnswerIndex: free text starting with a letter never becomes option A", () => {
  // Whitespace-separated + unmatched trailing text = free text, not a label.
  assert.equal(parseCorrectAnswerIndex("A cat", OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex("Boulders", OPTIONS), -1);
  // …but whitespace-separated trailing text that matches an option resolves,
  // and an explicit punctuation label may still fall back to its letter.
  assert.equal(parseCorrectAnswerIndex("D Start loading dose of MgSO4", OPTIONS), 3);
  assert.equal(parseCorrectAnswerIndex("C. something that is not an option", OPTIONS), 2);
});

test("parseCorrectAnswerIndex: whole option text matches case-insensitively", () => {
  assert.equal(parseCorrectAnswerIndex("  buttock tightening ", OPTIONS), 2);
});

test("parseCorrectAnswerIndex: correct option object", () => {
  assert.equal(parseCorrectAnswerIndex({ option_text: "Perineal exercises" }, OPTIONS), 1);
});

test("parseCorrectAnswerIndex: missing or unresolvable keys return -1, never 0", () => {
  assert.equal(parseCorrectAnswerIndex(undefined, OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex(null, OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex("", OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex("not an option at all", OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex(9, OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex("e", OPTIONS), -1);
  assert.equal(parseCorrectAnswerIndex("D. Start loading dose of MgSO4", []), -1);
});

test("resolveCorrectIndex: is_correct flags win", () => {
  const q = {
    options: [
      { option_text: OPTIONS[0], is_correct: false },
      { option_text: OPTIONS[1], is_correct: 0 },
      { option_text: OPTIONS[2], is_correct: "1" },
    ],
    answer: "a",
  };
  assert.equal(resolveCorrectIndex(q, undefined, OPTIONS), 2);
});

test("resolveCorrectIndex: answer field shapes (question and wrapper)", () => {
  assert.equal(resolveCorrectIndex({ answer: "c" }, undefined, OPTIONS), 2);
  assert.equal(resolveCorrectIndex({}, { correct_answer: "b" }, OPTIONS), 1);
  assert.equal(resolveCorrectIndex({ correctAnswer: 3 }, undefined, OPTIONS), 3);
  assert.equal(
    resolveCorrectIndex({}, { answer: "D. Start loading dose of MgSO4" }, OPTIONS),
    3
  );
});

test("resolveCorrectIndex: keyless payload resolves to -1 (the option-A bug)", () => {
  const keyless = {
    id: 42,
    question: "Which exercise?",
    options: OPTIONS.map((t) => ({ option_text: t })),
  };
  assert.equal(resolveCorrectIndex(keyless, keyless, OPTIONS), -1);
  assert.equal(resolveCorrectIndex(undefined, undefined, OPTIONS), -1);
});

test("resolveCorrectIndex: true/false questions match option text", () => {
  assert.equal(resolveCorrectIndex({ answer: "False" }, undefined, ["true", "false"]), 1);
  assert.equal(resolveCorrectIndex({ answer: "true" }, undefined, ["true", "false"]), 0);
});

test("extractQuestionsArray: handles various backend envelopes", () => {
  const dummy = [{ id: 1 }];
  assert.deepEqual(extractQuestionsArray(dummy), dummy);
  assert.deepEqual(extractQuestionsArray({ questions: dummy }), dummy);
  assert.deepEqual(extractQuestionsArray({ data: { questions: dummy } }), dummy);
  assert.deepEqual(extractQuestionsArray({ data: dummy }), dummy);
  assert.deepEqual(extractQuestionsArray({ data: { data: dummy } }), dummy);
  assert.deepEqual(extractQuestionsArray({ exam: { questions: dummy } }), dummy);
  assert.deepEqual(extractQuestionsArray({ exam_questions: dummy }), dummy);
  assert.deepEqual(extractQuestionsArray({ data: { exam_questions: dummy } }), dummy);
  assert.deepEqual(extractQuestionsArray(null), []);
  assert.deepEqual(extractQuestionsArray(undefined), []);
  assert.deepEqual(extractQuestionsArray({}), []);
  assert.deepEqual(extractQuestionsArray("invalid"), []);
});
