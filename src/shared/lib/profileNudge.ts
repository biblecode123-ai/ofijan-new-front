/**
 * One-time "set up your profile" nudge shown right after a new user signs up.
 *
 * Lifecycle:
 *  - armed at signup (markProfileSetupPending)
 *  - shown until the user taps "Later" — which stores a timestamp instead of a
 *    permanent flag, so the nudge gently returns after PROFILE_SETUP_REMIND_AFTER_DAYS
 *  - cleared for good once the profile is completed (clearProfileSetup; the
 *    banner also clears the keys once department_id is set)
 */

export const PROFILE_SETUP_NUDGE_KEY = "ofijan_profile_setup_nudge";
export const PROFILE_SETUP_NUDGE_DISMISSED_KEY = "ofijan_profile_setup_nudge_dismissed";

/** How long "Later" keeps the nudge quiet before it gently reappears. */
export const PROFILE_SETUP_REMIND_AFTER_DAYS = 3;

const DAY_MS = 24 * 60 * 60 * 1000;

function read(key: string): string | null {
  if (typeof window === "undefined") return null;
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function write(key: string, value: string | null): void {
  if (typeof window === "undefined") return;
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, value);
  } catch {
    /* storage unavailable (private mode etc.) — nudge simply won't persist */
  }
}

/** Arm the nudge right after a successful signup (email or Google). */
export function markProfileSetupPending(): void {
  write(PROFILE_SETUP_NUDGE_KEY, "1");
  write(PROFILE_SETUP_NUDGE_DISMISSED_KEY, null);
}

/** User chose "Later" — snooze the nudge; it comes back after 3 days. */
export function dismissProfileSetup(now: number = Date.now()): void {
  write(PROFILE_SETUP_NUDGE_KEY, null);
  write(PROFILE_SETUP_NUDGE_DISMISSED_KEY, String(now));
}

/** User completed (or can no longer use) the profile — clean up both keys. */
export function clearProfileSetup(): void {
  write(PROFILE_SETUP_NUDGE_KEY, null);
  write(PROFILE_SETUP_NUDGE_DISMISSED_KEY, null);
}

export function isProfileSetupPending(): boolean {
  return read(PROFILE_SETUP_NUDGE_KEY) === "1";
}

/**
 * Epoch ms when the user last dismissed with "Later", or null if never.
 * A legacy value of "1" (the old permanent-dismiss flag) has no timestamp —
 * it maps to epoch 0 so existing users get reminded instead of never.
 */
export function getProfileSetupDismissedAt(): number | null {
  const raw = read(PROFILE_SETUP_NUDGE_DISMISSED_KEY);
  if (!raw) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : 0;
}

/**
 * Pure decision logic (unit-testable without a DOM):
 * the nudge shows when it is armed AND (never dismissed OR the snooze expired).
 */
export function shouldShowProfileSetupNudge(input: {
  pending: boolean;
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (!input.pending) return false;
  if (input.dismissedAt === null) return true;
  return input.now - input.dismissedAt >= PROFILE_SETUP_REMIND_AFTER_DAYS * DAY_MS;
}

/**
 * Whether the banner should be visible right now (storage-backed):
 * armed at signup, profile not completed, and not currently snoozed by "Later".
 */
export function shouldShowProfileSetup(): boolean {
  return shouldShowProfileSetupNudge({
    pending: isProfileSetupPending(),
    dismissedAt: getProfileSetupDismissedAt(),
    now: Date.now(),
  });
}
