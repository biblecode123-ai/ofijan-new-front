/**
 * One-time "set up your profile" nudge shown right after a new user signs up.
 *
 * The nudge is armed at signup (markProfileSetupPending) and removed when the
 * user either taps "Later" (dismissProfileSetup) or completes their profile
 * (the banner clears the keys once department_id is set).
 */

export const PROFILE_SETUP_NUDGE_KEY = "ofijan_profile_setup_nudge";
export const PROFILE_SETUP_NUDGE_DISMISSED_KEY = "ofijan_profile_setup_nudge_dismissed";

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

/** User chose "Later" — don't show this nudge again. */
export function dismissProfileSetup(): void {
  write(PROFILE_SETUP_NUDGE_KEY, null);
  write(PROFILE_SETUP_NUDGE_DISMISSED_KEY, "1");
}

/** User completed (or can no longer use) the profile — clean up both keys. */
export function clearProfileSetup(): void {
  write(PROFILE_SETUP_NUDGE_KEY, null);
  write(PROFILE_SETUP_NUDGE_DISMISSED_KEY, null);
}

export function isProfileSetupPending(): boolean {
  return read(PROFILE_SETUP_NUDGE_KEY) === "1";
}

export function isProfileSetupDismissed(): boolean {
  return read(PROFILE_SETUP_NUDGE_DISMISSED_KEY) === "1";
}
