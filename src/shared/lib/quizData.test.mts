import { test } from "node:test";
import assert from "node:assert/strict";
import { extractPublicQuiz, extractPublicQuizList, normalizePublicQuiz, quizFacts } from "./quizData.ts";

const item = {
  id: 12,
  exam_title: "Weekly accounting quiz",
  description: "Ten questions",
  total_time: 15,
  duration_seconds: 900,
  active_from: "2026-12-16T00:00:00Z",
  active_until: "2026-12-17T00:00:00Z",
  questions_count: 10,
  availability: "active",
  league: { id: 3, name: "Gold" },
};

test("normalizePublicQuiz maps the backend fields and the server-clock countdown", () => {
  const quiz = normalizePublicQuiz(item, "2026-12-16T23:00:00Z");
  assert.ok(quiz);
  assert.equal(quiz.id, "12");
  assert.equal(quiz.title, "Weekly accounting quiz");
  assert.equal(quiz.total_questions, 10);
  assert.equal(quiz.duration_seconds, 900);
  assert.equal(quiz.remaining_availability, 3600);
  assert.deepEqual(quiz.league, { id: 3, name: "Gold" });
  assert.equal(quiz.my_attempt, null);
});

test("normalizePublicQuiz leaves the countdown empty without a window or clock", () => {
  assert.equal(normalizePublicQuiz({ ...item, active_until: null }, "2026-12-16T23:00:00Z")?.remaining_availability, null);
  assert.equal(normalizePublicQuiz(item, null)?.remaining_availability, null);
  assert.equal(normalizePublicQuiz({ title: "no id" }, null), null);
});

test("extractPublicQuizList reads a paginator with its server time", () => {
  const page = extractPublicQuizList({
    server_time: "2026-12-16T23:00:00Z",
    data: { data: [item, { nope: true }], current_page: 1, last_page: 2, per_page: 1, total: 2 },
  });
  assert.equal(page.quizzes.length, 1);
  assert.equal(page.quizzes[0].remaining_availability, 3600);
  assert.deepEqual(page.meta, { current_page: 1, last_page: 2, per_page: 1, total: 2 });
});

test("extractPublicQuizList reads a bare list and bad input", () => {
  assert.equal(extractPublicQuizList({ data: [item] }).quizzes.length, 1);
  assert.equal(extractPublicQuizList({ data: [item] }).meta, null);
  assert.deepEqual(extractPublicQuizList(null), { quizzes: [], meta: null });
});

test("extractPublicQuiz reads one quiz", () => {
  assert.equal(extractPublicQuiz({ data: item })?.id, "12");
  assert.equal(extractPublicQuiz({ data: { quiz: item } })?.id, "12");
  assert.equal(extractPublicQuiz({ data: null }), null);
});

test("quizFacts uses only real numbers", () => {
  assert.equal(quizFacts({ total_questions: 10, duration_seconds: 900, duration_minutes: 15 }), "10 questions, 15 minutes");
  assert.equal(quizFacts({ total_questions: 1, duration_seconds: null, duration_minutes: 0 }), "1 question");
  assert.equal(quizFacts({ total_questions: 0, duration_seconds: null, duration_minutes: 0 }), "");
});
