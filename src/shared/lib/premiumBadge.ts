/**
 * Premium-ready badge logic for department pickers.
 *
 * A department is Premium-ready when its available-question pool has reached
 * the configured threshold. Both numbers come from the backend's dept-list
 * payload (premium_available_questions / premium_min_questions) — the same
 * source the eligibility endpoint uses, so badges reconcile with the
 * server-side purchase gate.
 *
 * Pure functions only (no React, no fetch) so they are unit-testable and
 * reusable from any department selector.
 */

export interface PremiumBadgeInput {
  premium_available_questions?: number | null;
  premium_min_questions?: number | null;
  premium_eligible?: boolean | null;
  [key: string]: unknown;
}

export interface PremiumBadge {
  /** True only when the backend says the pool reached the threshold. */
  ready: boolean;
  /** Available-question pool (absent on undecorated rows). */
  availableQuestions: number | null;
  /** Configured threshold (absent on undecorated rows). */
  minQuestions: number | null;
  /** e.g. "Premium Ready — 455 questions" */
  label: string | null;
}

/**
 * Premium-ready badge for one department row.
 *
 * Trusts `premium_eligible` when the backend provides it (authoritative);
 * otherwise falls back to comparing the counts (same rule server-side).
 * Returns ready=false with a null label for undecorated rows (no badge at
 * all) — an absent flag never means "not ready", it means "unknown".
 */
export function premiumBadgeFor(dept: PremiumBadgeInput | null | undefined): PremiumBadge {
  const available = typeof dept?.premium_available_questions === 'number' ? dept.premium_available_questions : null;
  const min = typeof dept?.premium_min_questions === 'number' ? dept.premium_min_questions : null;

  if (available === null) {
    return { ready: false, availableQuestions: null, minQuestions: min, label: null };
  }

  const ready =
    typeof dept?.premium_eligible === 'boolean'
      ? dept.premium_eligible
      : min !== null && available >= min;

  return {
    ready,
    availableQuestions: available,
    minQuestions: min,
    label: ready ? `Premium Ready — ${available} questions` : null,
  };
}
