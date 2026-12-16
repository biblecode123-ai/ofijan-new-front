import { test } from "node:test";
import assert from "node:assert/strict";
import {
  MAX_ANSWER_TEXT,
  MAX_CONFLICT_RETRIES,
  answerFingerprint,
  applyBatchResponse,
  buildBatchPayload,
  classifySyncError,
  emptyLedger,
  pendingAnswers,
  retryDelayMs,
  syncStatusText,
  toSyncAnswers,
  unsavedCount,
  type SyncAnswer,
} from "./answerSync.ts";

const questions = [
  { id: 11, options: ["Paris", "London"], optionIds: [101, 102] },
  { id: 12, options: ["true", "false"] },
  { id: 13 },
];

test("maps chosen option text to option ids and skips empty answers", () => {
  const items = toSyncAnswers(questions, { 11: "London", 12: "true", 13: "  " });
  assert.deepEqual(items, [
    { question_id: 11, answer_text: "London", selected_option_id: 102 },
    { question_id: 12, answer_text: "true" },
  ]);
});

test("only changed answers are pending", () => {
  const items = toSyncAnswers(questions, { 11: "Paris", 13: "essay" });
  let ledger = emptyLedger();
  assert.equal(pendingAnswers(items, ledger).length, 2);

  const payload = buildBatchPayload(pendingAnswers(items, ledger), ledger);
  ledger = applyBatchResponse(ledger, payload.answers, {
    saved_count: 2,
    saved_answers: [
      { question_id: 11, version: 1 },
      { question_id: 13, version: 1 },
    ],
    skipped_question_ids: [],
  });
  assert.equal(pendingAnswers(items, ledger).length, 0);
  assert.equal(unsavedCount(items, ledger), 0);

  const changed = toSyncAnswers(questions, { 11: "London", 13: "essay" });
  assert.deepEqual(pendingAnswers(changed, ledger), [
    { question_id: 11, answer_text: "London", selected_option_id: 102 },
  ]);
});

test("payload sends the server's last version and caps the batch size", () => {
  const ledger = { ...emptyLedger(), versions: { "11": 4 } };
  const many: SyncAnswer[] = Array.from({ length: 250 }, (_, i) => ({ question_id: i + 1, answer_text: "x" }));
  assert.equal(buildBatchPayload(many, ledger).answers.length, 200);
  const one = buildBatchPayload([{ question_id: 11, selected_option_id: 7, answer_text: "A" }], ledger);
  assert.deepEqual(one, { answers: [{ question_id: 11, selected_option_id: 7, answer_text: "A", version: 4 }] });
  assert.equal(buildBatchPayload([{ question_id: 99, answer_text: "x" }], ledger).answers[0].version, 1);
});

test("saved versions are remembered and the next save sends them back", () => {
  const sent = buildBatchPayload([{ question_id: 11, answer_text: "Paris" }], emptyLedger()).answers;
  const ledger = applyBatchResponse(emptyLedger(), sent, {
    saved_answers: [{ question_id: 11, version: 2 }],
    skipped_question_ids: [],
  });
  assert.equal(ledger.versions["11"], 2);
  assert.equal(ledger.acked["11"], answerFingerprint({ question_id: 11, answer_text: "Paris" }));
  assert.equal(buildBatchPayload([{ question_id: 11, answer_text: "Rome" }], ledger).answers[0].version, 2);
});

test("a version conflict bumps the version and gives up after a few tries", () => {
  const answer: SyncAnswer = { question_id: 11, answer_text: "Paris" };
  let ledger = emptyLedger();
  for (let i = 0; i < MAX_CONFLICT_RETRIES; i++) {
    assert.equal(pendingAnswers([answer], ledger).length, 1);
    const sent = buildBatchPayload([answer], ledger).answers;
    ledger = applyBatchResponse(ledger, sent, { saved_answers: [], skipped_question_ids: [11] });
    assert.equal(ledger.versions["11"], i + 2);
  }
  // Left to the final submit; still counted as not saved online.
  assert.equal(pendingAnswers([answer], ledger).length, 0);
  assert.equal(unsavedCount([answer], ledger), 1);
});

test("a 200 without the expected lists counts everything sent as saved", () => {
  const sent = buildBatchPayload([{ question_id: 11, answer_text: "Paris" }], emptyLedger()).answers;
  const ledger = applyBatchResponse(emptyLedger(), sent, { message: "ok" });
  assert.equal(pendingAnswers([{ question_id: 11, answer_text: "Paris" }], ledger).length, 0);
});

test("answers too long for the endpoint are left to the final submit", () => {
  const long: SyncAnswer = { question_id: 13, answer_text: "x".repeat(MAX_ANSWER_TEXT + 1) };
  assert.equal(pendingAnswers([long], emptyLedger()).length, 0);
  assert.equal(unsavedCount([long], emptyLedger()), 1);
});

test("errors: 423 closes, 429 waits a minute, 4xx stops, the rest retries with backoff", () => {
  assert.equal(classifySyncError({ status: 423 }), "closed");
  assert.equal(classifySyncError({ status: 429 }), "rate_limited");
  for (const status of [401, 403, 404, 422]) assert.equal(classifySyncError({ status }), "rejected");
  assert.equal(classifySyncError(new TypeError("Failed to fetch")), "retry");
  assert.equal(classifySyncError({ status: 500 }), "retry");

  assert.equal(retryDelayMs(1, "retry"), 5000);
  assert.equal(retryDelayMs(2, "retry"), 10000);
  assert.equal(retryDelayMs(10, "retry"), 60000);
  assert.equal(retryDelayMs(1, "rate_limited"), 60000);
});

test("every visible status has words, not only a colour", () => {
  for (const s of ["saved", "pending", "saving", "offline", "partial", "stopped", "closed"] as const) {
    assert.ok(syncStatusText(s).length > 0, s);
  }
  assert.equal(syncStatusText("idle"), "");
});
