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

export const DEFAULT_STRONG_AREAS = ["Database Systems", "Software Engineering"];
export const DEFAULT_WEAK_AREAS = ["Operating Systems", "Networking"];

/**
 * Coerce a value to a finite number. Falls back only when the value is
 * missing (null/undefined) or malformed (non-numeric), so legitimate 0 values
 * (including "0") are preserved instead of being masked by the fallback.
 */
function toNumber(value: unknown, fallback: number): number {
  if (value == null) return fallback;
  const n = Number(value);
  return Number.isFinite(n) ? n : fallback;
}

function toStringArray(value: unknown, fallback: string[]): string[] {
  return Array.isArray(value) ? value : fallback;
}

/** Map a raw analytics payload to complete metrics, applying fallbacks. */
export function mapProgressMetrics(
  data: ProgressAnalyticsPayload | null | undefined,
): StudentProgressMetrics {
  if (data == null) {
    return {
      completed_topics: 120,
      total_topics: 450,
      questions_solved: 2500,
      average_accuracy: 85,
      strong_areas: [...DEFAULT_STRONG_AREAS],
      weak_areas: [...DEFAULT_WEAK_AREAS],
    };
  }

  return {
    // Null-safe: fall back only when the field is missing (null/undefined) or
    // malformed, so legitimate 0 values aren't masked by the defaults.
    completed_topics: toNumber(data.completed_topics, 120),
    total_topics: toNumber(data.total_topics, 450),
    questions_solved: toNumber(data.questions_solved, 2500),
    average_accuracy: Math.round(toNumber(data.average_accuracy, 85)),
    strong_areas: toStringArray(data.strong_areas, [...DEFAULT_STRONG_AREAS]),
    weak_areas: toStringArray(data.weak_areas, [...DEFAULT_WEAK_AREAS]),
  };
}
