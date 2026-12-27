import test from "node:test";
import assert from "node:assert/strict";
import { queueStudentAnswer, removeQueuedStudentAnswer } from "./studentAnswerQueue.ts";

test("student answer queue retains the latest answer and ignores stale retries", () => {
  const first = { attempt_id: 44, question_id: 7, selected_option_id: 11, time_taken_seconds: 8 };
  const newer = { attempt_id: 44, question_id: 7, selected_option_id: 12, time_taken_seconds: 13 };
  const queued = queueStudentAnswer({}, first);
  const updated = queueStudentAnswer(queued, newer);
  assert.deepEqual(updated, { 7: newer });
  assert.equal(removeQueuedStudentAnswer(updated, first), updated);
  assert.deepEqual(removeQueuedStudentAnswer(updated, newer), {});
});
