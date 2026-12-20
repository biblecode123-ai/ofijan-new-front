import { test } from "node:test";
import assert from "node:assert/strict";
import {
  answerShares,
  clockOffset,
  countdownSeconds,
  msUntil,
  normaliseCode,
  optionStyle,
  phaseKey,
  phaseLabel,
} from "./liveShow.ts";

test("timers run on the server clock", () => {
  const received = Date.parse("2026-12-20T10:00:00.000Z"); // device clock
  const offset = clockOffset("2026-12-20T09:59:58.000Z", received); // device 2 s fast
  assert.equal(offset, -2000);
  // Question ends 10 s after the server time we saw.
  assert.equal(msUntil("2026-12-20T10:00:08.000Z", offset, received), 10_000);
  assert.equal(msUntil("2026-12-20T09:00:00.000Z", offset, received), 0);
  assert.equal(msUntil(null, offset, received), null);
  assert.equal(clockOffset("not a date", received), 0);
});

test("countdown shows whole seconds rounded up", () => {
  assert.equal(countdownSeconds(4200), 5);
  assert.equal(countdownSeconds(0), 0);
  assert.equal(countdownSeconds(null), null);
});

test("answer shares add up per option and handle no answers", () => {
  assert.deepEqual(answerShares({ "1": 3, "2": 1, "3": 0 }, [1, 2, 3]), { 1: 75, 2: 25, 3: 0 });
  assert.deepEqual(answerShares({}, [1, 2]), { 1: 0, 2: 0 });
});

test("codes, phases and option styles", () => {
  assert.equal(normaliseCode(" k7q-2xm "), "K7Q2XM");
  assert.equal(phaseKey({ status: "question", question_index: 2 }), "question:2");
  assert.equal(phaseKey(null), "");
  assert.equal(phaseLabel({ status: "reveal", question_index: 0, question_count: 10 }), "Question 1 of 10");
  assert.equal(phaseLabel({ status: "ended", question_index: 9, question_count: 10 }), "Final results");
  assert.equal(optionStyle("C").shape, "●");
  assert.equal(optionStyle("Z").shape, "▲");
});
