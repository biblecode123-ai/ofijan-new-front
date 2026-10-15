/**
 * "Set a password" nudge for social sign-ups (Telegram/Google) that have never
 * chosen a password — the same lockout-protection gap the profile SecurityCard
 * and the Telegram unlink guard guard against.
 *
 * Lifecycle (mirrors profileNudge.ts):
 *  - shown while the session user reports has_password === false
 *  - "Later" stores a timestamp instead of a permanent flag, so the nudge
 *    gently returns after PASSWORD_NUDGE_REMIND_AFTER_DAYS
 *  - cleared for good once a password is set (the banner clears the key as
 *    soon as has_password is no longer false)
 */

export const PASSWORD_NUDGE_DISMISSED_KEY = "ofijan_password_nudge_dismissed";

/** How long "Later" keeps the nudge quiet before it gently reappears. */
export const PASSWORD_NUDGE_REMIND_AFTER_DAYS = 7;

const DAY_MS = 24 * 60 * 60 * 1000;

function read(): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(PASSWORD_NUDGE_DISMISSED_KEY);
  } catch {
    return null;
  }
}

/** User chose "Later" — snooze the nudge; it comes back after 7 days. */
export function dismissPasswordNudge(now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(PASSWORD_NUDGE_DISMISSED_KEY, String(now));
  } catch {
    /* storage unavailable (private mode etc.) — nudge simply won't persist */
  }
}

/** User set a password (or can no longer use the nudge) — clean up. */
export function clearPasswordNudge(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(PASSWORD_NUDGE_DISMISSED_KEY);
  } catch {
    /* ignore */
  }
}

/** Epoch ms when the user last dismissed with "Later", or null if never. */
export function getPasswordNudgeDismissedAt(): number | null {
  const raw = read();
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Pure decision logic (unit-testable without a DOM):
 * the nudge shows when the account has NO user-chosen password AND
 * (never dismissed OR the snooze expired). hasPassword is the tri-state from
 * the auth payload: `false` = social sign-up that never chose a password;
 * `true`/`undefined` = has one, or the payload predates the flag.
 */
export function shouldShowPasswordNudge(input: {
  hasPassword: boolean | undefined;
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (input.hasPassword !== false) return false;
  if (input.dismissedAt === null) return true;
  return input.now - input.dismissedAt >= PASSWORD_NUDGE_REMIND_AFTER_DAYS * DAY_MS;
}
