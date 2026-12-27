/** Pure helpers for attempt-scoped, retry-safe student answer queues. */
export interface StudentAnswerPayload {
  attempt_id: number;
  question_id: number;
  selected_option_id?: number;
  answer_text?: string;
  time_taken_seconds?: number;
}

export type StudentAnswerQueue = Record<number, StudentAnswerPayload>;

export function queueStudentAnswer(
  queue: StudentAnswerQueue,
  payload: StudentAnswerPayload,
): StudentAnswerQueue {
  return { ...queue, [payload.question_id]: payload };
}

/** A stale network completion must not delete a newer answer for the same question. */
export function removeQueuedStudentAnswer(
  queue: StudentAnswerQueue,
  payload: StudentAnswerPayload,
): StudentAnswerQueue {
  const current = queue[payload.question_id];
  if (!current || JSON.stringify(current) !== JSON.stringify(payload)) return queue;
  const next = { ...queue };
  delete next[payload.question_id];
  return next;
}
