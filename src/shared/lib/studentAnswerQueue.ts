/** Pure helpers for attempt-scoped, retry-safe student answer queues. */
export interface StudentAnswerPayload {
  attempt_id: number;
  question_id: number;
  selected_option_id?: number;
  selected_option?: string;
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

export function studentAnswerQueueKey(attemptId: number): string {
  return `ofijan:student-answer-queue:${attemptId}`;
}

export function loadStudentAnswerQueue(attemptId: number): StudentAnswerQueue {
  if (typeof window === "undefined") return {};
  try {
    const raw = window.localStorage.getItem(studentAnswerQueueKey(attemptId));
    const parsed = raw ? JSON.parse(raw) as StudentAnswerQueue : {};
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

export function persistStudentAnswerQueue(attemptId: number, queue: StudentAnswerQueue): void {
  if (typeof window === "undefined") return;
  try {
    const key = studentAnswerQueueKey(attemptId);
    if (Object.keys(queue).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(queue));
  } catch {
    // Storage restrictions must not prevent the live network request.
  }
}

export function clearStudentAnswerQueue(attemptId: number): void {
  if (typeof window === "undefined") return;
  try { window.localStorage.removeItem(studentAnswerQueueKey(attemptId)); } catch { /* ignore unavailable storage */ }
}
