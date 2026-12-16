/**
 * Pass mark for a result screen. The backend sends the exam's own pass mark
 * (`pass_mark` / `passing_percentage` on the attempt, its exam, or the result
 * payload's `performance` block). Only when none is present do we fall back to
 * 50% — the national exit exam pass mark — and say so, rather than implying
 * that 50% is the exam's own setting.
 *
 * Pure functions only, so they run under node:test.
 */

export const NATIONAL_PASS_MARK = 50;

export interface ResolvedPassMark {
  /** Percentage, 0 < value <= 100. */
  value: number;
  /** True when no pass mark came from the backend and 50% was assumed. */
  isDefault: boolean;
}

const asPercent = (v: unknown): number | null => {
  if (v === null || v === undefined || v === '' || typeof v === 'boolean') return null;
  const n = Number(v);
  return Number.isFinite(n) && n > 0 && n <= 100 ? n : null;
};

/** The first usable pass mark among `candidates` (most specific first). */
export function resolvePassMark(...candidates: unknown[]): ResolvedPassMark {
  for (const c of candidates) {
    const n = asPercent(c);
    if (n !== null) return { value: n, isDefault: false };
  }
  return { value: NATIONAL_PASS_MARK, isDefault: true };
}

/** "60%" for a backend pass mark, "50% (national pass mark)" for the fallback. */
export function passMarkLabel(pm: ResolvedPassMark): string {
  const pct = `${Math.round(pm.value * 100) / 100}%`;
  return pm.isDefault ? `${pct} (national pass mark)` : pct;
}

/**
 * Pass/fail: the backend's own `passed` flag when it sent one, otherwise the
 * score compared with the pass mark.
 */
export function resolvePassed(serverPassed: unknown, percentage: unknown, pm: ResolvedPassMark): boolean {
  if (typeof serverPassed === 'boolean') return serverPassed;
  if (serverPassed === 1 || serverPassed === 0) return serverPassed === 1;
  const pct = Number(percentage);
  return Number.isFinite(pct) && pct >= pm.value;
}
