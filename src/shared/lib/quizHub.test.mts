import { test } from "node:test";
import assert from "node:assert/strict";
import { answeredCount, answerPayload, attemptSecondsLeft, finishedQuizIds, leaguesOf, quizImageUrl, restoreSaved, toggleSelection, xpLines, xpTotal } from "./quizHub.ts";

test("single choice keeps one answer, multiple choice toggles each", () => {
  assert.deepEqual(toggleSelection("single_choice", [], 3), [3]);
  assert.deepEqual(toggleSelection("single_choice", [3], 4), [4]);
  assert.deepEqual(toggleSelection("single_choice", [3], 3), []);
  assert.deepEqual(toggleSelection("multiple_choice", [3], 4), [3, 4]);
  assert.deepEqual(toggleSelection("multiple_choice", [3, 4], 3), [4]);
});

test("XP lines list correct answers, bonuses and the streak milestone", () => {
  const g = {
    question_xp: 30,
    bonuses: [
      { type: "QUIZ_COMPLETED", label: "Quiz finished", xp: 15 },
      { type: "SPEED_BONUS", label: "Speed bonus", xp: 0 },
      { type: "PERFECT_SCORE", label: "Perfect score", xp: 20 },
    ],
    streak_reward_xp: 50,
    milestone: { name: "3-day streak" },
    total_xp_this_quiz: 115,
  };
  assert.deepEqual(xpLines(g).map((l) => [l.label, l.xp]), [
    ["Correct answers", 30],
    ["Quiz finished", 15],
    ["Perfect score", 20],
    ["Streak milestone: 3-day streak", 50],
  ]);
  assert.equal(xpTotal(g), 115);
});

test("old backends that only send xp_earned still show XP", () => {
  assert.deepEqual(xpLines({ xp_earned: 25 }), [{ key: "XP", label: "Quiz XP", xp: 25 }]);
  assert.equal(xpTotal({ xp_earned: 25 }), 25);
  assert.deepEqual(xpLines(null), []);
});

test("timer counts down from the attempt start and stops at zero", () => {
  const start = "2026-12-20T09:00:00Z";
  const t = Date.parse(start);
  assert.equal(attemptSecondsLeft(start, 600, t + 61_000), 539);
  assert.equal(attemptSecondsLeft(start, 600, t + 700_000), 0);
  assert.equal(attemptSecondsLeft(start, null, t), null);
  assert.equal(attemptSecondsLeft(null, 120, t), 120);
});

test("counts answered questions, leagues and finished quizzes", () => {
  assert.equal(answeredCount([1, 2, 3], { 1: [5], 2: [], 9: [1] }), 1);
  assert.deepEqual(
    leaguesOf([{ league: { id: 2, name: "Grade 12" } }, { league: null }, { league: { id: 1, name: "Bronze" } }, { league: { id: 2, name: "Grade 12" } }]),
    [{ id: 1, name: "Bronze" }, { id: 2, name: "Grade 12" }]
  );
  assert.deepEqual(
    [...finishedQuizIds([{ quiz_id: 4, status: "submitted" }, { quiz_id: 5, status: "in_progress" }, { quiz_id: "6", status: "expired" }])],
    [4, 6]
  );
});

test("true or false keeps one answer like single choice", () => {
  assert.deepEqual(toggleSelection("true_false", [3], 4), [4]);
  assert.deepEqual(toggleSelection("true_false", [4], 4), []);
});

test("a typed answer counts as answered and is sent as answer_text", () => {
  assert.equal(answeredCount([1, 2, 3], { 1: [5] }, { 2: " Paris ", 3: "  " }), 2);
  assert.deepEqual(answerPayload({ id: 2, question_type: "fill_blank" }, {}, { 2: " Paris " }), {
    question_id: 2,
    selected_option_ids: [],
    answer_text: "Paris",
  });
  assert.deepEqual(answerPayload({ id: 2, question_type: "fill_blank" }, {}, {}), { question_id: 2, selected_option_ids: [], answer_text: null });
  assert.deepEqual(answerPayload({ id: 1, question_type: "single_choice" }, { 1: [5] }, {}), { question_id: 1, selected_option_ids: [5] });
});

test("saved answers come back as picks and typed text", () => {
  assert.deepEqual(
    restoreSaved([
      { question_id: "1", selected_option_ids: [5] },
      { question_id: 2, selected_option_ids: [], answer_text: "42" },
    ]),
    { selected: { 1: [5], 2: [] }, typed: { 2: "42" } }
  );
  assert.deepEqual(restoreSaved(undefined), { selected: {}, typed: {} });
});

test("quiz images always load from the configured backend", () => {
  const api = "https://2019api.ofijan.com";
  assert.equal(quizImageUrl("standalone-quizzes/ab-12.png", api), "https://2019api.ofijan.com/storage/standalone-quizzes/ab-12.png");
  assert.equal(quizImageUrl("http://2019api.ofijan.com/storage/standalone-quizzes/ab-12.webp", api + "/"), "https://2019api.ofijan.com/storage/standalone-quizzes/ab-12.webp");
  assert.equal(quizImageUrl("data:image/png;base64,AAAA", api), "data:image/png;base64,AAAA");
  assert.equal(quizImageUrl("https://cdn.example.com/x.png", api), "https://cdn.example.com/x.png");
  assert.equal(quizImageUrl("javascript:alert(1)", api), null);
  assert.equal(quizImageUrl("", api), null);
  assert.equal(quizImageUrl(null, api), null);
});
