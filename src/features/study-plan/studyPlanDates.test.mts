import { test } from "node:test";
import assert from "node:assert/strict";
import { daysUntil, formatStudyDate, localDateKey, parseLocalDate } from "./studyPlanDates.ts";

test("formats local calendar dates without shifting the day", () => {
  const date = new Date(2026, 11, 22, 12, 0, 0);
  assert.equal(localDateKey(date), "2026-12-22");
  assert.equal(parseLocalDate("2026-12-22")?.getDate(), 22);
});

test("counts remaining calendar days from local midnight", () => {
  assert.equal(daysUntil("2026-12-24", new Date(2026, 11, 22, 23, 30)), 2);
  assert.equal(daysUntil("2026-12-22", new Date(2026, 11, 22, 0, 5)), 0);
  assert.equal(daysUntil(null), null);
});

test("formats unknown dates honestly", () => {
  assert.equal(formatStudyDate(null), "Date not set");
});
