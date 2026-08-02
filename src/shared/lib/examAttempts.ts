import "server-only";

/**
 * Server-side in-memory per-exam attempt tracker.
 *
 * The backend exposes no per-exam attempt counts (verified: every public
 * JSON endpoint omits attempt fields and /exams?popular=1 returns the default
 * order), so we rank the homepage "Featured Exams" by real usage recorded in
 * this app. Counts are held in memory per server process and reset on restart
 * — the same tradeoff as the /api/exam-counts cache.
 */
const attemptCounts = new Map<string, number>();

/** Increment the attempt counter for an exam and return its new count. */
export function recordExamAttempt(examId: string | number): number {
  const key = String(examId);
  const next = (attemptCounts.get(key) ?? 0) + 1;
  attemptCounts.set(key, next);
  return next;
}

/** Read-only view of all recorded attempt counts (exam id -> count). */
export function getExamAttemptRanking(): ReadonlyMap<string, number> {
  return attemptCounts;
}

/** Exam ids sorted by attempts descending (most attempted first). */
export function getTopAttemptedExamIds(limit = 50): string[] {
  return [...attemptCounts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([id]) => id);
}
