/**
 * Centralized student access rules — the single source of truth the UI uses
 * to decide whether content may be opened, and WHY it is locked.
 *
 * Priority order (a denial always reports the FIRST failing rule):
 *   1. profile completion    → PROFILE_INCOMPLETE
 *   2. department selected   → DEPARTMENT_REQUIRED
 *   3. department ownership  → WRONG_DEPARTMENT
 *   4. premium available here → PREMIUM_NOT_AVAILABLE (department has not
 *                               reached the available-question threshold yet)
 *   5. premium entitlement   → PREMIUM_REQUIRED
 *
 * A student can open content only when every condition passes:
 *   profile complete + department selected + content belongs to the
 *   student's department + premium requirement satisfied.
 *
 * Pure functions only (no React, no fetch) so they are unit-testable and
 * reusable from lists, detail pages, exam starts and payment flows.
 * The backend re-enforces the same rules server-side
 * (`department` + `audience` middleware, payment department gate).
 */

export type AccessDenial =
  | "PROFILE_INCOMPLETE"
  | "DEPARTMENT_REQUIRED"
  | "WRONG_DEPARTMENT"
  | "PREMIUM_NOT_AVAILABLE"
  | "PREMIUM_REQUIRED"
  | "GUEST_LIMIT_REACHED";

/**
 * Department Premium eligibility — mirrors the backend payload of
 * GET /api/v1/departments/{id}/premium-eligibility. Both numbers are
 * computed server-side (database count + configured threshold); the client
 * never hardcodes department names or counts.
 */
export interface PremiumAvailability {
  eligible: boolean;
  available_questions: number;
  min_questions: number;
  /** Exact backend message when not eligible (authoritative wording). */
  message?: string | null;
}

/** Display fallback mirroring the backend config default (services.premium.min_questions). */
export const DEFAULT_PREMIUM_MIN_QUESTIONS = 400;

/** The exact sentence the spec requires, with the threshold interpolated. */
export function premiumUnavailableMessage(
  minQuestions: number = DEFAULT_PREMIUM_MIN_QUESTIONS,
): string {
  return `Premium is not available yet for this department. We are adding more questions and study materials. Premium will become available when this department reaches ${minQuestions} questions.`;
}

export interface AccessUser {
  name?: string | null;
  department_id?: number | string | null;
  is_premium?: boolean;
  role?: string;
}

export interface AccessContent {
  /** null/undefined = general content every department may open. */
  departmentId?: number | string | null;
  /** Content requires an active premium subscription. */
  requiresPremium?: boolean;
  /** Wording of the lock message. */
  kind?: "exam" | "short_note" | "content";
  /** Known department Premium eligibility (from the eligibility endpoint). */
  premiumAvailability?: PremiumAvailability | null;
}

export interface AccessResult {
  allowed: boolean;
  denial: AccessDenial | null;
  message: string | null;
}

const ALLOWED: AccessResult = { allowed: true, denial: null, message: null };

/** Roles that manage content for every department — rules don't apply. */
const STAFF_ROLES = new Set(["admin", "encoder", "teacher", "super-admin", "superadmin", "head"]);

export const ACCESS_MESSAGES = {
  PROFILE_INCOMPLETE: "Complete your profile to continue.",
  DEPARTMENT_REQUIRED: "Select your department to continue.",
  PREMIUM_NOT_AVAILABLE: premiumUnavailableMessage(DEFAULT_PREMIUM_MIN_QUESTIONS),
  PREMIUM_REQUIRED: "Premium Exam — Upgrade to Premium to access.",
  GUEST_LIMIT_REACHED: "You've reached the free 10-question limit. Register or log in to continue studying with Ofijan.",
  WRONG_DEPARTMENT: {
    exam: "This exam is for another department.",
    short_note: "This short note is for another department.",
    content: "This content is for another department.",
  } as const,
} as const;

const wrongDepartmentMessage = (kind: AccessContent["kind"]): string =>
  ACCESS_MESSAGES.WRONG_DEPARTMENT[kind ?? "content"] ?? ACCESS_MESSAGES.WRONG_DEPARTMENT.content;

/**
 * Evaluate the access conditions in priority order.
 * A null/undefined user (guest) is not restricted here — guest flows are
 * gated by login, and public test mode intentionally works without a
 * student profile.
 */
export function evaluateAccess(
  user: AccessUser | null | undefined,
  content: AccessContent = {},
): AccessResult {
  if (!user) return ALLOWED;

  const role = String(user.role ?? "").toLowerCase();
  if (STAFF_ROLES.has(role)) return ALLOWED;

  // 1. Profile completion.
  if (!String(user.name ?? "").trim()) {
    return { allowed: false, denial: "PROFILE_INCOMPLETE", message: ACCESS_MESSAGES.PROFILE_INCOMPLETE };
  }

  // 2. Department selected.
  if (user.department_id === null || user.department_id === undefined || user.department_id === "") {
    return { allowed: false, denial: "DEPARTMENT_REQUIRED", message: ACCESS_MESSAGES.DEPARTMENT_REQUIRED };
  }

  // 3. Department ownership (null content department = general content).
  if (
    content.departmentId !== null &&
    content.departmentId !== undefined &&
    content.departmentId !== "" &&
    String(content.departmentId) !== String(user.department_id)
  ) {
    return { allowed: false, denial: "WRONG_DEPARTMENT", message: wrongDepartmentMessage(content.kind) };
  }

  // 4. Premium availability: the student's department has not reached the
  // available-question threshold, so Premium does not exist there yet —
  // never point them at an upgrade that the backend would reject.
  if (content.requiresPremium && content.premiumAvailability && !content.premiumAvailability.eligible) {
    return {
      allowed: false,
      denial: "PREMIUM_NOT_AVAILABLE",
      message:
        content.premiumAvailability.message ||
        premiumUnavailableMessage(content.premiumAvailability.min_questions ?? DEFAULT_PREMIUM_MIN_QUESTIONS),
    };
  }

  // 5. Premium entitlement.
  if (content.requiresPremium && !user.is_premium) {
    return { allowed: false, denial: "PREMIUM_REQUIRED", message: ACCESS_MESSAGES.PREMIUM_REQUIRED };
  }

  return ALLOWED;
}

/** True when the denial should surface the profile-completion popup. */
export function isProfileDenial(denial: AccessDenial | null): boolean {
  return denial === "PROFILE_INCOMPLETE" || denial === "DEPARTMENT_REQUIRED";
}

/**
 * Map a backend `error_code` to the matching dialog. The backend's
 * `department` middleware answers DEPARTMENT_REQUIRED / DEPARTMENT_MISMATCH
 * and the existing `audience` middleware answers INSUFFICIENT_ENTITLEMENT —
 * surfacing them keeps client and server wording identical.
 */
export function denialFromErrorCode(code: string | null | undefined): AccessDenial | null {
  if (!code) return null;
  if (code === "DEPARTMENT_REQUIRED") return "DEPARTMENT_REQUIRED";
  if (code === "DEPARTMENT_MISMATCH") return "WRONG_DEPARTMENT";
  if (code === "PREMIUM_NOT_AVAILABLE") return "PREMIUM_NOT_AVAILABLE";
  if (code === "INSUFFICIENT_ENTITLEMENT") return "PREMIUM_REQUIRED";
  return null;
}

/**
 * True when the backend refused a purchase/access request because the
 * student's department has not reached the Premium question threshold:
 *
 *   422/403 {"message":"Premium is not available yet for this department. …",
 *            "error_code":"PREMIUM_NOT_AVAILABLE"}
 */
export function isPremiumUnavailableError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { code?: unknown; error_code?: unknown };
  return e.code === "PREMIUM_NOT_AVAILABLE" || e.error_code === "PREMIUM_NOT_AVAILABLE";
}

/**
 * True when the backend rejected an attempt start because the student used
 * up their free attempts for the day:
 *
 *   403 {"message":"Daily exam attempt limit exceeded","limit":5,"remaining_attempts":0}
 *
 * The payload carries NO `error_code`, so pages that keyed only on the code
 * (or on a bare 403) mislabeled this as a premium gate ("reserved for Premium
 * members") or a department mismatch. This is a quota, not an access rule.
 */
export function isAttemptLimitError(err: unknown): boolean {
  if (!err) return false;
  const e = err as { message?: unknown; limit?: unknown; remaining_attempts?: unknown } | string;
  const msg = typeof e === "string" ? e : String(e?.message ?? "");
  if (!msg) return false;
  if (/attempt limit|daily (exam\s+)?attempt/i.test(msg)) return true;
  return (
    typeof e !== "string" &&
    typeof e.remaining_attempts === "number" &&
    e.limit !== undefined &&
    /\blimit\b/i.test(msg)
  );
}
