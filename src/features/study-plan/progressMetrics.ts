/**
 * Pure mapping from a backend analytics payload to `StudentProgressMetrics`.
 *
 * Deliberately dependency-free (no imports) so it can be unit-tested with
 * Node's built-in `node:test` runner without a test framework or network access.
 */

export interface StudentProgressMetrics {
  completed_topics: number;
  total_topics: number;
  questions_solved: number;
  average_accuracy: number;
  strong_areas: string[];
  weak_areas: string[];
}

export interface ProgressAnalyticsPayload {
  completed_topics?: unknown;
  total_topics?: unknown;
  questions_solved?: unknown;
  average_accuracy?: unknown;
  strong_areas?: unknown;
  weak_areas?: unknown;
  [key: string]: unknown;
}


/**
 * Coerce a value to a finite number. Missing or malformed fields remain zero.
 */
function toNumber(value: unknown, fallback: number): number {
  if (value == null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toStringArray(value: unknown, fallback: string[]): string[] {
  return Array.isArray(value) ? value : fallback;
}

/** Map a raw analytics payload to complete metrics, without synthetic fallback values. */
export function mapProgressMetrics(
  data: ProgressAnalyticsPayload | null | undefined,
): StudentProgressMetrics {
  if (data == null) {
    return {
      completed_topics: 0,
      total_topics: 0,
      questions_solved: 0,
      average_accuracy: 0,
      strong_areas: [],
      weak_areas: [],
    };
  }

  return {
    // Null-safe: missing or malformed fields remain zero.
    completed_topics: toNumber(data.completed_topics, 0),
    total_topics: toNumber(data.total_topics, 0),
    questions_solved: toNumber(data.questions_solved, 0),
    average_accuracy: Math.round(toNumber(data.average_accuracy, 0)),
    strong_areas: toStringArray(data.strong_areas, []),
    weak_areas: toStringArray(data.weak_areas, []),
  };
}
