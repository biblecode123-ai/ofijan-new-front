/**
 * "Complete your profile" reminder: which profile details a student is still
 * missing, how complete the profile is, and whether the reminder should show.
 *
 * Pure logic (no React, no DOM) so `npm test` can exercise it directly
 * (profileCompletion.test.mts). ProfileCompletionBanner reads the signed-in
 * user from AuthContext and asks this module what to show.
 *
 * Data source: the user payload from GET /api/auth/me, which proxies the
 * backend's GET /profile — the same payload the profile page edits. A field
 * whose key is absent from the payload is "unknown" (undefined) and is left
 * out of the count, so an older payload never nags about a detail the
 * student may already have saved.
 */

export type ProfileItemKey = "name" | "phone" | "telegram" | "department" | "university";

export interface ProfileItem {
  key: ProfileItemKey;
  /** Short label used in the reminder ("phone number"). */
  label: string;
  /** Which part of the profile page holds it (deep-link focus target). */
  section: "contact" | "academic";
}

export const PROFILE_ITEMS: readonly ProfileItem[] = [
  { key: "name", label: "full name", section: "contact" },
  { key: "phone", label: "phone number", section: "contact" },
  { key: "telegram", label: "Telegram username", section: "contact" },
  { key: "department", label: "department", section: "academic" },
  { key: "university", label: "university", section: "academic" },
];

/** The subset of the auth user this module reads. */
export interface ProfileCompletionUser {
  name?: string | null;
  phone_number?: string | null;
  telegram_username?: string | null;
  /** Linked Telegram identity (bot/widget link) also counts as Telegram. */
  telegram?: { username?: string | null } | null;
  department_id?: number | string | null;
  department?: { id?: number | string; name?: string } | string | null;
  university_id?: number | string | null;
  university?: { id?: number | string; name?: string } | string | null;
}

export interface ProfileCompletion {
  /** 0–100, rounded. 100 when nothing known is missing. */
  percent: number;
  done: number;
  total: number;
  missing: ProfileItem[];
  /** Profile-page section to open first (contact details before academic). */
  focus: "contact" | "academic" | null;
}

function filled(value: unknown): boolean {
  if (value === null || value === undefined) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (typeof value === "number") return true;
  if (typeof value === "object") {
    const v = value as { id?: unknown; name?: unknown };
    return filled(v.id) || filled(v.name);
  }
  return Boolean(value);
}

/**
 * Status of one item: true = filled, false = known to be missing,
 * null = the payload doesn't carry it (unknown → not counted).
 */
function itemStatus(key: ProfileItemKey, user: ProfileCompletionUser): boolean | null {
  switch (key) {
    case "name":
      return filled(user.name);
    case "phone":
      if (user.phone_number === undefined) return null;
      return filled(user.phone_number);
    case "telegram": {
      // A linked Telegram identity (signed widget/bot link) counts even
      // without a public username.
      if (filled(user.telegram_username) || (user.telegram !== null && typeof user.telegram === "object")) return true;
      if (user.telegram_username === undefined) return null;
      return false;
    }
    case "department":
      return filled(user.department_id) || filled(user.department);
    case "university":
      return filled(user.university_id) || filled(user.university);
  }
}

export function computeProfileCompletion(user: ProfileCompletionUser | null | undefined): ProfileCompletion {
  if (!user) return { percent: 100, done: 0, total: 0, missing: [], focus: null };

  let done = 0;
  let total = 0;
  const missing: ProfileItem[] = [];
  for (const item of PROFILE_ITEMS) {
    const status = itemStatus(item.key, user);
    if (status === null) continue;
    total += 1;
    if (status) done += 1;
    else missing.push(item);
  }

  const percent = total === 0 ? 100 : Math.round((done / total) * 100);
  const focus = missing.length === 0 ? null : missing.some((m) => m.section === "contact") ? "contact" : "academic";
  return { percent, done, total, missing, focus };
}

/** "phone number", "phone number and Telegram username", "a, b and c". */
export function joinLabels(items: readonly ProfileItem[]): string {
  const labels = items.map((i) => i.label);
  if (labels.length <= 1) return labels.join("");
  return `${labels.slice(0, -1).join(", ")} and ${labels[labels.length - 1]}`;
}

/** How long "Later" keeps the reminder quiet before it comes back. */
export const PROFILE_REMINDER_SNOOZE_DAYS = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

export function shouldShowProfileReminder(input: {
  completion: ProfileCompletion;
  /** Epoch ms of the last "Later", or null. */
  dismissedAt: number | null;
  now: number;
}): boolean {
  if (input.completion.missing.length === 0) return false;
  if (input.dismissedAt === null) return true;
  return input.now - input.dismissedAt >= PROFILE_REMINDER_SNOOZE_DAYS * DAY_MS;
}

/**
 * Routes where the reminder never shows: sign-in/sign-up/onboarding (the
 * student is already dealing with their account) and anything exam-like,
 * where a banner would distract from a running timer.
 */
export function isProfileReminderRoute(pathname: string | null | undefined): boolean {
  const path = pathname ?? "";
  if (/^\/(login|register|onboarding|forgot-password|reset-password|verify-email)(\/|$)/.test(path)) return false;
  if (path.startsWith("/student/exam/") || path.startsWith("/exam/") || path.startsWith("/real-exam")) return false;
  if (/^\/(live|play)\/[^/]+\/?$/.test(path)) return false;
  if (/^\/leagues\/[^/]+\/live\/?$/.test(path)) return false;
  // The profile page itself shows the form; no need to point at it.
  if (path.startsWith("/student/profile")) return false;
  return true;
}

// ── Snooze storage (per user, so a shared phone doesn't mix accounts) ──

const SNOOZE_KEY_PREFIX = "ofijan_profile_reminder_dismissed:";

export function profileReminderDismissedAt(userId: string): number | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(SNOOZE_KEY_PREFIX + userId);
    if (!raw) return null;
    const value = Number(raw);
    return Number.isFinite(value) ? value : null;
  } catch {
    return null;
  }
}

export function snoozeProfileReminder(userId: string, now: number = Date.now()): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(SNOOZE_KEY_PREFIX + userId, String(now));
  } catch {
    /* storage unavailable — the reminder simply returns next visit */
  }
}
