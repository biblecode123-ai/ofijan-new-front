/**
 * Centralized student access rules — the single source of truth the UI uses
 * to decide whether content may be opened, and WHY it is locked.
 *
 * Priority order (a denial always reports the FIRST failing rule):
 *   1. profile completion    → PROFILE_INCOMPLETE
 *   2. department selected   → DEPARTMENT_REQUIRED
 *   3. department ownership  → WRONG_DEPARTMENT
 *   4. premium entitlement   → PREMIUM_REQUIRED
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
  | "PREMIUM_REQUIRED";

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
  PREMIUM_REQUIRED: "Premium Exam — Upgrade to Premium to access.",
  WRONG_DEPARTMENT: {
    exam: "This exam is for another department.",
    short_note: "This short note is for another department.",
    content: "This content is for another department.",
  } as const,
} as const;

const wrongDepartmentMessage = (kind: AccessContent["kind"]): string =>
  ACCESS_MESSAGES.WRONG_DEPARTMENT[kind ?? "content"] ?? ACCESS_MESSAGES.WRONG_DEPARTMENT.content;

/**
 * Evaluate the four access conditions in priority order.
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

  // 4. Premium entitlement.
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
  if (code === "INSUFFICIENT_ENTITLEMENT") return "PREMIUM_REQUIRED";
  return null;
}
