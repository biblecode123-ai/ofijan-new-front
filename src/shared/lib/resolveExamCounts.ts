"use client";

/** Maximum ids per request — must match the /api/exam-counts route cap. */
const IDS_PER_REQUEST = 30;

/**
 * Shared helper for resolving true question counts for exams whose metadata
 * reports a null count (the backend returns questions_count: null even when
 * exams have questions). Delegates to the server-side /api/exam-counts cache.
 *
 * Pass any array of exams (or id-like objects); ids with a missing/zero count
 * are batched into requests of at most IDS_PER_REQUEST ids (the route caps the
 * query string), and the results are merged into a single count map.
 */
/**
 * Read the auth token from localStorage for forwarding to the count cache.
 *
 * SSR-safe: returns null when `window` is undefined (server-side rendering).
 * This function is only called from useEffect callbacks and async fetches
 * inside "use client" components, so window is always present at call time —
 * but the guard defends against accidental server-side import.
 */
function getAuthToken(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = localStorage.getItem('ofijan_token');
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed?.state?.token ?? parsed?.token ?? null;
  } catch {
    return null;
  }
}

export async function resolveMissingExamCounts(
  exams: { id?: string | number; totalQuestions?: number }[],
): Promise<Record<string, number>> {
  const missingIds = [
    ...new Set(
      exams
        .filter((e) => e?.id != null && !e?.totalQuestions)
        .map((e) => String(e.id)),
    ),
  ];

  if (missingIds.length === 0) return {};

  // Forward auth token so premium-gated exam counts resolve for plan-holders
  const token = getAuthToken();
  const headers: Record<string, string> = {};
  if (token) headers['Authorization'] = `Bearer ${token}`;

  const merged: Record<string, number> = {};
  try {
    const chunks: string[][] = [];
    for (let i = 0; i < missingIds.length; i += IDS_PER_REQUEST) {
      chunks.push(missingIds.slice(i, i + IDS_PER_REQUEST));
    }
    const results = await Promise.allSettled(
      chunks.map(async (chunk) => {
        const res = await fetch(`/api/exam-counts?ids=${chunk.join(",")}`, { headers });
        const data = await res.json();
        return (data?.counts as Record<string, number>) || {};
      }),
    );
    for (const r of results) {
      if (r.status === "fulfilled") Object.assign(merged, r.value);
    }
  } catch (error) {
    // Failed to resolve exam counts - return empty map
  }
  return merged;
}

/** Merge resolved counts back into an exam array, leaving existing counts intact. */
export function applyResolvedCounts<T extends { id?: string | number; totalQuestions?: number }>(
  exams: T[],
  counts: Record<string, number>,
): T[] {
  return exams.map((e) => {
    const count = counts[String(e.id)];
    if (count && !e.totalQuestions) {
      return { ...e, totalQuestions: count };
    }
    return e;
  });
}
