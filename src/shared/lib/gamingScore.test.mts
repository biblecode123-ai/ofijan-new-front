import { test } from "node:test";
import assert from "node:assert/strict";
import { gradeGamingAnswer, scoreGamingAnswer, timeBonusActive } from "./gamingScore.ts";

const options = ["Paris", "London", "Rome", "Berlin"];

test("grades against text, letter or index answer keys", () => {
  assert.equal(gradeGamingAnswer("Paris", options, "Paris"), "correct");
  assert.equal(gradeGamingAnswer("Paris", options, "A"), "correct");
  assert.equal(gradeGamingAnswer("Rome", options, "C. Rome"), "correct");
  assert.equal(gradeGamingAnswer("London", options, "A"), "wrong");
  assert.equal(gradeGamingAnswer("true", ["true", "false"], "True"), "correct");
});

test("a missing answer key is 'unknown', never 'wrong'", () => {
  assert.equal(gradeGamingAnswer("Paris", options, undefined), "unknown");
  assert.equal(gradeGamingAnswer("Paris", options, ""), "unknown");
  assert.equal(gradeGamingAnswer("Paris", options, "not an option"), "unknown");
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
