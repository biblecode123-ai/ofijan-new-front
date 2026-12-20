import { test } from "node:test";
import assert from "node:assert/strict";
import { answerSplit, courseExtremes, masteryLabel, performanceHeadline, performanceSubline } from "./performanceSummary.ts";

const overview = {
  total_attempts: 4,
  total_questions_attempted: 120,
  total_correct: 84,
  total_incorrect: 30,
  overall_accuracy: 70,
};

test("headline states the student's own accuracy", () => {
  assert.equal(performanceHeadline(overview), "You answer 70% of questions correctly.");
  assert.equal(performanceHeadline({ ...overview, overall_accuracy: 66.6 }), "You answer 67% of questions correctly.");
});

test("headline invites a first exam when there are no attempts", () => {
  assert.equal(performanceHeadline(null), "Take a practice exam to see where you stand.");
  assert.equal(performanceHeadline({ ...overview, total_attempts: 0 }), "Take a practice exam to see where you stand.");
});

test("subline counts questions and exams with the right plurals", () => {
  assert.equal(performanceSubline(overview), "That's 84 of 120 questions over 4 practice exams.");
  assert.equal(
    performanceSubline({ ...overview, total_attempts: 1, total_questions_attempted: 1, total_correct: 1 }),
    "That's 1 of 1 question over 1 practice exam.",
  );
});

test("mastery codes read as words", () => {
  assert.equal(masteryLabel("mastery"), "Mastered");
  assert.equal(masteryLabel("Beginner"), "Beginner");
  assert.equal(masteryLabel("insufficient"), "Needs work");
  assert.equal(masteryLabel(""), "Beginner");
  assert.equal(masteryLabel("expert"), "Expert");
});

test("answer split adds up to 100 and counts blanks", () => {
  const split = answerSplit(overview);
  assert.deepEqual(split, { correct: 70, incorrect: 25, blank: 5, blankCount: 6 });
  assert.deepEqual(answerSplit(null), { correct: 0, incorrect: 0, blank: 0, blankCount: 0 });
  // Bad totals from the API never produce more than 100%.
  const odd = answerSplit({ ...overview, total_questions_attempted: 10, total_correct: 9, total_incorrect: 9 });
  assert.equal(odd.correct + odd.incorrect + odd.blank, 100);
});

test("course extremes pick the best and the weakest course", () => {
  const courses = {
    Accounting: { total: 20, correct: 16, accuracy: 80 },
    Economics: { total: 10, correct: 4, accuracy: 40 },
    Management: { total: 15, correct: 9, accuracy: 60 },
    Empty: { total: 0, correct: 0, accuracy: 0 },
  };
  const { strongest, weakest } = courseExtremes(courses);
  assert.equal(strongest?.name, "Accounting");
  assert.equal(weakest?.name, "Economics");
});

test("one course has no weakest, none has neither", () => {
  assert.deepEqual(courseExtremes({}), { strongest: null, weakest: null });
  const one = courseExtremes({ Math: { total: 5, correct: 3, accuracy: 60 } });
  assert.equal(one.strongest?.name, "Math");
  assert.equal(one.weakest, null);
});
