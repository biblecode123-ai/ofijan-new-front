/**
 * Client-safe, fire-and-forget record of an exam attempt. Never blocks
 * navigation and never throws — a failed ping simply means the attempt isn't
 * counted toward the homepage "Featured Exams" ranking.
 */
export function trackExamAttempt(examId: string | number): void {
  try {
    fetch("/api/exam-attempts", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ examId: String(examId) }),
      keepalive: true,
    }).catch(() => {
      /* best-effort only */
    });
  } catch {
    /* best-effort only */
  }
}
