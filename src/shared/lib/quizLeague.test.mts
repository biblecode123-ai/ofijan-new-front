import { test } from "node:test";
import assert from "node:assert/strict";
import { bonusIcon, formatCountdown, formatDuration, ordinal, parsePeriod, secondsLeft } from "./quizLeague.ts";

test("countdown runs on the server clock, not the device clock", () => {
  const fetchedAt = Date.parse("2026-12-20T10:00:00Z"); // device clock 10:00
  // Server said 09:00 at that moment; device clock is an hour fast.
  const left = secondsLeft("2026-12-20T09:10:00Z", "2026-12-20T09:00:00Z", fetchedAt, fetchedAt + 60_000);
  assert.equal(left, 9 * 60);
});

test("countdown never goes below zero and is null without an end", () => {
  const now = Date.parse("2026-12-20T10:00:00Z");
  assert.equal(secondsLeft("2026-12-20T09:00:00Z", "2026-12-20T10:00:00Z", now, now), 0);
  assert.equal(secondsLeft(null, "2026-12-20T10:00:00Z", now, now), null);
  assert.equal(secondsLeft("not a date", null, now, now), null);
});

test("formats countdowns and durations", () => {
  assert.equal(formatCountdown(245), "4:05");
  assert.equal(formatCountdown(3729), "1:02:09");
  assert.equal(formatCountdown(2 * 86400 + 3 * 3600), "2d 3h");
  assert.equal(formatCountdown(null), "");
  assert.equal(formatDuration(42), "42s");
  assert.equal(formatDuration(185), "3m 05s");
});

test("ordinals", () => {
  assert.deepEqual([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal), ["1st", "2nd", "3rd", "4th", "11th", "12th", "13th", "21st", "22nd", "101st"]);
});

test("bonus icons and periods", () => {
  assert.equal(bonusIcon("SPEED_BONUS"), "⚡");
  assert.equal(bonusIcon("SOMETHING_NEW"), "•");
  assert.equal(parsePeriod("monthly"), "monthly");
  assert.equal(parsePeriod("yearly"), "weekly");
  assert.equal(parsePeriod(undefined), "weekly");
});
