import { test } from "node:test";
import assert from "node:assert/strict";
import {
  AUTOSAVE_MAX_AGE_MS,
  buildAutosaveEntry,
  clearExamAutosave,
  countUnanswered,
  examAutosaveKey,
  hasTimeLimit,
  loadExamAutosave,
  parseAutosaveEntry,
  resolveExamDeadline,
  restoreAnswers,
  saveExamAutosave,
  secondsUntil,
  timeWarningMessage,
  type StorageLike,
} from "./examAutosave.ts";

const memoryStorage = (): StorageLike & { data: Map<string, string> } => {
  const data = new Map<string, string>();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k)! : null),
    setItem: (k, v) => void data.set(k, v),
    removeItem: (k) => void data.delete(k),
  };
};

const NOW = 1_700_000_000_000;
const id = { examId: 42, mode: "test", userId: 7, attemptId: 900 };

test("key separates exam, mode and user", () => {
  assert.notEqual(examAutosaveKey({ examId: 1, mode: "test", userId: 1 }), examAutosaveKey({ examId: 2, mode: "test", userId: 1 }));
  assert.notEqual(examAutosaveKey({ examId: 1, mode: "test", userId: 1 }), examAutosaveKey({ examId: 1, mode: "gaming", userId: 1 }));
  assert.notEqual(examAutosaveKey({ examId: 1, mode: "test", userId: 1 }), examAutosaveKey({ examId: 1, mode: "test", userId: 2 }));
  assert.match(examAutosaveKey({ examId: 1, mode: "test" }), /guest$/);
});

test("save then load round-trips answers, index and deadline", () => {
  const s = memoryStorage();
  const entry = buildAutosaveEntry(id, { answers: { 11: "B", 12: 0, 13: undefined }, currentIndex: 3, deadline: NOW + 60_000 }, NOW);
  assert.equal(saveExamAutosave(s, entry), true);
  const loaded = loadExamAutosave(s, id, NOW + 1000);
  assert.ok(loaded);
  assert.deepEqual(loaded.answers, { "11": "B", "12": 0 });
  assert.equal(loaded.currentIndex, 3);
  assert.equal(loaded.deadline, NOW + 60_000);
  assert.equal(loaded.attemptId, "900");
});

test("entries for another exam, mode, user or attempt are not restored", () => {
  const raw = JSON.stringify(buildAutosaveEntry(id, { answers: { 1: "A" }, currentIndex: 0, deadline: null }, NOW));
  assert.ok(parseAutosaveEntry(raw, id, NOW));
  assert.equal(parseAutosaveEntry(raw, { ...id, examId: 43 }, NOW), null);
  assert.equal(parseAutosaveEntry(raw, { ...id, mode: "real-exam" }, NOW), null);
  assert.equal(parseAutosaveEntry(raw, { ...id, userId: 8 }, NOW), null);
  assert.equal(parseAutosaveEntry(raw, { ...id, userId: null }, NOW), null);
  assert.equal(parseAutosaveEntry(raw, { ...id, attemptId: 901 }, NOW), null);
  // Unknown attempt on either side still matches (attempt id not known yet).
  assert.ok(parseAutosaveEntry(raw, { ...id, attemptId: null }, NOW));
});

test("stale, malformed and foreign entries are removed on load", () => {
  const s = memoryStorage();
  saveExamAutosave(s, buildAutosaveEntry(id, { answers: { 1: "A" }, currentIndex: 0, deadline: null }, NOW));
  assert.equal(loadExamAutosave(s, id, NOW + AUTOSAVE_MAX_AGE_MS + 1), null);
  assert.equal(s.data.size, 0);

  s.setItem(examAutosaveKey(id), "{not json");
  assert.equal(loadExamAutosave(s, id, NOW), null);
  assert.equal(s.data.size, 0);

  assert.equal(parseAutosaveEntry(JSON.stringify({ v: 2 }), id, NOW), null);
  assert.equal(parseAutosaveEntry(null, id, NOW), null);
});

test("junk answer values are dropped", () => {
  const raw = JSON.stringify({ ...buildAutosaveEntry(id, { answers: {}, currentIndex: -4, deadline: null }, NOW), answers: { 1: "A", 2: { x: 1 }, 3: null, 4: NaN, 5: 2 } });
  const e = parseAutosaveEntry(raw, id, NOW);
  assert.ok(e);
  assert.deepEqual(e.answers, { "1": "A", "5": 2 });
  assert.equal(e.currentIndex, 0);
});

test("clear removes the entry; broken storage never throws", () => {
  const s = memoryStorage();
  saveExamAutosave(s, buildAutosaveEntry(id, { answers: { 1: "A" }, currentIndex: 0, deadline: null }, NOW));
  clearExamAutosave(s, id);
  assert.equal(s.data.size, 0);

  const broken: StorageLike = {
    getItem: () => { throw new Error("denied"); },
    setItem: () => { throw new Error("quota"); },
    removeItem: () => { throw new Error("denied"); },
  };
  assert.equal(loadExamAutosave(broken, id, NOW), null);
  assert.equal(saveExamAutosave(broken, buildAutosaveEntry(id, { answers: {}, currentIndex: 0, deadline: null }, NOW)), false);
  assert.doesNotThrow(() => clearExamAutosave(broken, id));
  assert.equal(loadExamAutosave(null, id, NOW), null);
});

test("restoreAnswers keeps only questions still in the exam", () => {
  assert.deepEqual(restoreAnswers({ "11": "B", "99": "C", "12": 0 }, [11, 12, 13]), { 11: "B", 12: 0 });
});

test("countUnanswered treats blank text as unanswered", () => {
  assert.equal(countUnanswered([1, 2, 3, 4], { 1: "A", 2: "  ", 3: 0 }), 2);
  assert.equal(countUnanswered([], {}), 0);
});

test("duration 0 or missing means no time limit", () => {
  assert.equal(hasTimeLimit(0), false);
  assert.equal(hasTimeLimit(undefined), false);
  assert.equal(hasTimeLimit("abc"), false);
  assert.equal(hasTimeLimit(30), true);
  assert.equal(resolveExamDeadline({ durationMinutes: 0, serverExpiresAt: new Date(NOW).toISOString(), now: NOW }), null);
});

test("deadline: server first, then saved, then full duration, all capped", () => {
  const server = new Date(NOW + 10 * 60_000).toISOString();
  assert.equal(resolveExamDeadline({ durationMinutes: 30, serverExpiresAt: server, savedDeadline: NOW + 5_000, now: NOW }), NOW + 10 * 60_000);
  assert.equal(resolveExamDeadline({ durationMinutes: 30, serverExpiresAt: "garbage", savedDeadline: NOW + 5_000, now: NOW }), NOW + 5_000);
  assert.equal(resolveExamDeadline({ durationMinutes: 30, now: NOW }), NOW + 30 * 60_000);
  // A deadline further out than the exam's duration is capped.
  assert.equal(resolveExamDeadline({ durationMinutes: 1, savedDeadline: NOW + 999_999, now: NOW }), NOW + 60_000);
});

test("secondsUntil never goes negative", () => {
  assert.equal(secondsUntil(NOW + 1500, NOW), 2);
  assert.equal(secondsUntil(NOW - 1500, NOW), 0);
});

test("time warning only changes at the 5 min / 1 min / 0 thresholds", () => {
  assert.equal(timeWarningMessage(null), "");
  assert.equal(timeWarningMessage(301), "");
  assert.equal(timeWarningMessage(300), "Less than 5 minutes remaining.");
  assert.equal(timeWarningMessage(61), "Less than 5 minutes remaining.");
  assert.equal(timeWarningMessage(60), "Less than 1 minute remaining.");
  assert.equal(timeWarningMessage(0), "Time is up.");
});

test("submitRejectionMessage only reports explicit failures", async () => {
  const { submitRejectionMessage } = await import("./examAutosave.ts");
  assert.equal(submitRejectionMessage(undefined), null);
  assert.equal(submitRejectionMessage({ success: true }), null);
  assert.equal(submitRejectionMessage({ data: {} }), null);
  assert.equal(submitRejectionMessage({ success: false, message: "Attempt expired" }), "Attempt expired");
  assert.equal(submitRejectionMessage({ success: false, error: { message: "Nope" } }), "Nope");
  assert.equal(submitRejectionMessage({ success: false }), "The server did not accept the submission.");
});
