/**
 * Helpers shared by the sign-in and registration pages.
 *
 * Pure functions (no React, no browser globals) so they can be unit tested
 * with `node --test`.
 */

/** Query parameter that pages use to say where to return after sign-in. */
export const RETURN_PARAM = "redirect";

const AUTH_ROUTE = /^\/(login|register|forgot-password|reset-password|auth)(\/|\?|#|$)/i;

/**
 * Turn the raw `?redirect=` value into a safe same-site path, or null.
 *
 * Accepted: a relative path that starts with a single "/" (query and hash
 * allowed), e.g. "/quizzes/12?tab=2".
 * Rejected: missing/empty values, absolute URLs ("https://..."),
 * protocol-relative URLs ("//evil.com"), backslash tricks ("/\\evil.com",
 * which browsers treat like "//"), control characters, and the auth pages
 * themselves (to avoid sign-in loops).
 */
export function safeReturnPath(raw: string | null | undefined): string | null {
  if (typeof raw !== "string") return null;
  const value = raw.trim();
  if (!value.startsWith("/")) return null;
  if (value.startsWith("//")) return null;
  if (value.includes("\\")) return null;
  if (/[\u0000-\u001f\u007f]/.test(value)) return null;
  if (AUTH_ROUTE.test(value)) return null;
  return value;
}

/** Append `?redirect=<path>` to an auth page link when a safe path exists. */
export function withReturnParam(href: string, returnPath: string | null): string {
  if (!returnPath) return href;
  const sep = href.includes("?") ? "&" : "?";
  return `${href}${sep}${RETURN_PARAM}=${encodeURIComponent(returnPath)}`;
}

/** Login page link that brings the visitor back to `currentPath` after sign-in. */
export function loginRedirectHref(currentPath: string | null | undefined): string {
  return withReturnParam("/login", safeReturnPath(currentPath ?? null));
}

/**
 * Registration password rule, copied from the backend's RegisterRequest
 * (min:8 plus regex /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/).
 * Keep the two in step: the client must not be stricter or looser.
 */
export const REGISTER_PASSWORD_SPECIALS = "@$!%*?&";
export const REGISTER_PASSWORD_HINT =
  "At least 8 characters, with an uppercase letter, a lowercase letter, a number and one of @ $ ! % * ? &. Only letters, numbers and those symbols are allowed.";

const REGISTER_PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

/** Returns a list of unmet requirements (empty when the password is accepted). */
export function registerPasswordProblems(password: string): string[] {
  const problems: string[] = [];
  if (password.length < 8) problems.push("at least 8 characters");
  if (!/[A-Z]/.test(password)) problems.push("an uppercase letter");
  if (!/[a-z]/.test(password)) problems.push("a lowercase letter");
  if (!/\d/.test(password)) problems.push("a number");
  if (!/[@$!%*?&]/.test(password)) problems.push(`one of ${REGISTER_PASSWORD_SPECIALS.split("").join(" ")}`);
  if (password.length > 0 && !/^[A-Za-z\d@$!%*?&]+$/.test(password)) {
    problems.push(`only letters, numbers and ${REGISTER_PASSWORD_SPECIALS.split("").join(" ")} (no spaces or other symbols)`);
  }
  return problems;
}

/** True when the backend's register rule would accept the password. */
export function isValidRegisterPassword(password: string): boolean {
  return password.length >= 8 && REGISTER_PASSWORD_PATTERN.test(password);
}
