/**
 * Minimal in-memory rate limiter for the Next.js API routes.
 *
 * Counts only FAILED attempts (successful logins/registrations reset the
 * window), so a busy shared connection — e.g. an entire university lab
 * behind one NAT IP — can't be locked out by a single student's typo'd
 * password. Per-process only: on serverless platforms each instance keeps
 * its own window, which still raises the bar against brute force.
 */

const WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX = 15; // failed attempts per window per key

const hits = new Map<string, number[]>();

/** Drop entries older than the window so the map can't grow unbounded. */
function prune(now: number) {
  for (const [key, times] of hits) {
    const kept = times.filter((t) => now - t < WINDOW_MS);
    if (kept.length === 0) hits.delete(key);
    else hits.set(key, kept);
  }
}

/**
 * True when `key` has already accumulated `max` FAILED attempts inside the
 * sliding window (the caller should reject with HTTP 429). Read-only — use
 * `recordFailure` to count attempts and `clearAttempts` on success.
 */
export function isRateLimited(key: string, max: number = DEFAULT_MAX): boolean {
  prune(Date.now());
  const times = hits.get(key) ?? [];
  return times.length >= max;
}

/** Record one failed attempt for the key. */
export function recordFailure(key: string): void {
  const now = Date.now();
  prune(now);
  const times = hits.get(key) ?? [];
  times.push(now);
  hits.set(key, times);
}

/** Clear the failure history for the key — call on a successful attempt. */
export function clearAttempts(key: string): void {
  hits.delete(key);
}

/** Best-effort client IP: honors X-Forwarded-For, falls back to x-real-ip. */
export function clientIp(request: Request): string {
  const fwd = request.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return request.headers.get("x-real-ip") ?? "unknown";
}
