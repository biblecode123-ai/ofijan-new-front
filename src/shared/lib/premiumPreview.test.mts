import assert from "node:assert/strict";
import { test } from "node:test";
import { applyPremiumPreview } from "./premiumPreview.ts";

const list = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
const base = { limitInfo: null, isPremiumExam: true, hasPremium: false };

test("an uncapped payload never opens a Premium exam past 10 questions", () => {
  const r = applyPremiumPreview({ ...base, questions: list(100) });
  assert.deepEqual(r.questions, list(10));
  assert.equal(r.limitInfo?.lock, "premium");
  assert.equal(r.limitInfo?.total_questions, 100);
  assert.equal(r.limitInfo?.question_limit, 10);
});

test("has_limit false or a zero limit does not lift the cap", () => {
  for (const limitInfo of [{ has_limit: false, question_limit: 500 }, { has_limit: true, question_limit: 0 }]) {
    assert.equal(applyPremiumPreview({ ...base, limitInfo, questions: list(60) }).questions.length, 10);
  }
});

test("follows the limit the API sets and trims anything beyond it", () => {
  const limitInfo = { has_limit: true, question_limit: 5, total_questions: 80, lock: "guest" as const };
  const r = applyPremiumPreview({ ...base, limitInfo, questions: list(12) });
  assert.equal(r.questions.length, 5);
  assert.equal(r.limitInfo?.lock, "premium");
  assert.equal(r.limitInfo?.total_questions, 80);
});

test("uses the exam's own total when the payload holds only the preview", () => {
  const r = applyPremiumPreview({ ...base, questions: list(10), examQuestionCount: 100 });
  assert.equal(r.limitInfo?.total_questions, 100);
  assert.equal(r.limitInfo?.has_limit, true);
});

test("Premium students and free exams are untouched", () => {
  const questions = list(100);
  for (const who of [{ hasPremium: true }, { isPremiumExam: false }]) {
    const r = applyPremiumPreview({ ...base, ...who, questions });
    assert.equal(r.questions, questions);
    assert.equal(r.limitInfo, null);
  }
});
