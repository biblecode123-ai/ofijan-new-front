import { test } from "node:test";
import assert from "node:assert/strict";
import {
  correctOptionText,
  gradeAgainstServerKey,
  parseServerAnswerCheck,
  scoreGamingAnswer,
  timeBonusActive,
} from "./gamingScore.ts";

const options = ["Paris", "London", "Rome", "Berlin"];

test("grades against the server's key: option text, 'B - text' or a bare letter", () => {
  assert.equal(gradeAgainstServerKey("Paris", options, "Paris"), "correct");
  assert.equal(gradeAgainstServerKey("Paris", options, "A - Paris"), "correct");
  assert.equal(gradeAgainstServerKey("Rome", options, "C. Rome"), "correct");
  assert.equal(gradeAgainstServerKey("London", options, "A - Paris"), "wrong");
  assert.equal(gradeAgainstServerKey("London", options, "A"), "wrong");
  assert.equal(gradeAgainstServerKey("true", ["true", "false"], "True"), "correct");
  // The label is not trusted when its text names no option.
  assert.equal(gradeAgainstServerKey("Paris", options, "A - Madrid"), "unknown");
  assert.equal(correctOptionText("B - London", options), "London");
});

test("no usable key from the server is 'unknown', never 'wrong'", () => {
  assert.equal(gradeAgainstServerKey("Paris", options, null), "unknown");
  assert.equal(gradeAgainstServerKey("Paris", options, ""), "unknown");
  assert.equal(gradeAgainstServerKey("Paris", options, "not an option"), "unknown");
  assert.equal(gradeAgainstServerKey("Paris", options, "Z"), "unknown");
});

test("reads the practice-check response and drops placeholder explanations", () => {
  assert.deepEqual(
    parseServerAnswerCheck({
      success: true,
      data: { question_id: 5, correct_answer: "B - London", explanation: "Because.", source: "database" },
    }),
    { correctAnswer: "B - London", explanation: "Because." },
  );
  assert.deepEqual(
    parseServerAnswerCheck({
      success: true,
      data: { questionId: 5, correctAnswer: null, explanation: "Explanation is currently unavailable.", source: "error" },
    }),
    { correctAnswer: null, explanation: null },
  );
  assert.deepEqual(
    parseServerAnswerCheck({ data: { correct_answer: "Not specified", explanation: "x", source: "fallback" } }),
    { correctAnswer: null, explanation: null },
  );
  assert.deepEqual(parseServerAnswerCheck(undefined), { correctAnswer: null, explanation: null });
});

test("wrong and unknown answers earn no points", () => {
  for (const verdict of ["wrong", "unknown"] as const) {
    const r = scoreGamingAnswer({ verdict, points: 5, streak: 4, secondsRemaining: 599, totalSeconds: 600 });
    assert.deepEqual(r, { basePoints: 0, timeBonus: 0, streakBonus: 0, totalPoints: 0 });
  }
});

test("time bonus compares seconds with seconds", () => {
  // 30-minute exam = 1800 s: bonus only while more than 1440 s remain.
  assert.equal(timeBonusActive(1500, 1800), true);
  assert.equal(timeBonusActive(1400, 1800), false);
  // The old bug compared 1400 s against 30 min * 0.8 = 24 and always paid.
  assert.equal(timeBonusActive(1400, 30 * 60), false);
  assert.equal(timeBonusActive(10, 0), false);
});

test("correct answers earn base, time and streak bonuses", () => {
  const r = scoreGamingAnswer({ verdict: "correct", points: 10, streak: 3, secondsRemaining: 1700, totalSeconds: 1800 });
  assert.deepEqual(r, { basePoints: 10, timeBonus: 2, streakBonus: 3, totalPoints: 15 });
  const late = scoreGamingAnswer({ verdict: "correct", points: undefined, streak: 0, secondsRemaining: 10, totalSeconds: 1800 });
  assert.deepEqual(late, { basePoints: 1, timeBonus: 0, streakBonus: 0, totalPoints: 1 });
});

test("game-mode check: a quiz verdict never carries the answer key", async () => {
  const { parseGamingAnswerCheck } = await import("./gamingScore.ts");
  const quiz = parseGamingAnswerCheck({
    success: true,
    data: {
      verdict: "wrong", reveals_answer: false, correct_answer: "Paris", explanation: "x",
      selected_option_id: 12, selected_answer: "London", already_answered: false,
    },
  });
  assert.equal(quiz.verdict, "wrong");
  assert.equal(quiz.correctAnswer, null);
  assert.equal(quiz.explanation, null);
  assert.equal(quiz.selectedOptionId, 12);

  const practice = parseGamingAnswerCheck({
    data: { verdict: "correct", reveals_answer: true, correct_answer: "Paris", explanation: "Capital", already_answered: true },
  });
  assert.equal(practice.verdict, "correct");
  assert.equal(practice.correctAnswer, "Paris");
  assert.equal(practice.explanation, "Capital");
  assert.equal(practice.alreadyAnswered, true);

  assert.equal(parseGamingAnswerCheck({ data: { verdict: "maybe" } }).verdict, "unknown");
  assert.equal(parseGamingAnswerCheck(null).verdict, "unknown");
});

test("falls back to the practice check only when the attempt check is missing (404 or 405)", async () => {
  const { attemptCheckMissing } = await import("./gamingScore.ts");
  assert.equal(attemptCheckMissing(404), true);
  assert.equal(attemptCheckMissing(405), true);
  for (const s of [400, 401, 403, 422, 423, 429, 500, 503, undefined, null, "405"]) {
    assert.equal(attemptCheckMissing(s), false, String(s));
  }
});
