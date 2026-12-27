/**
 * Where ads and auto-opening popups may appear, and who never sees them.
 *
 * Plain functions (no React, no browser globals) so the rules can be unit
 * tested and shared by the AdSense loader, the site's own ad slots and the
 * popups in <SiteShell>.
 */

/**
 * Routes where a student is taking or reviewing an exam, signing in, paying
 * or working in their own area. No ads and no auto-opening popups here: they
 * interrupt the task the student came for.
 */
export const AD_FREE_ROUTE_PREFIXES = [
  "/exam",
  "/real-exam",
  "/attempts",
  "/practice",
  "/student",
  "/login",
  "/register",
  "/auth",
  "/forgot-password",
  "/reset-password",
  "/verify-email",
  "/onboarding",
  "/admin",
  // Live quiz show: the stream's stage screen and the phone game.
  "/live",
  "/play",
  // Study material and planning: reading a paper or notes, planning study.
  "/short-notes",
  "/study-plan",
  // Choosing and paying for a plan.
  "/pricing",
  "/payment",
] as const;

/** `/leagues/3/live`, shown on TikTok streams. */
const LEAGUE_LIVE = /^\/leagues\/[^/]+\/live\/?$/;

/**
 * One past paper being read (`/past-papers/{slug}`). The listing
 * (`/past-papers`) and department lists (`/past-papers/department/{dept}`)
 * are browsing pages and may show ads.
 */
const PAST_PAPER_DETAIL = /^\/past-papers\/(?!department(?:\/|$))[^/]+\/?$/;

export function isAdFreeRoute(pathname: string | null | undefined): boolean {
  const path = (pathname ?? "").split(/[?#]/)[0];
  if (!path) return false;
  // The league live board is a stream overlay.
  if (LEAGUE_LIVE.test(path)) return true;
  if (PAST_PAPER_DETAIL.test(path)) return true;
  return AD_FREE_ROUTE_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
}

/**
 * The first pages a new student sees: the homepage and the exit exam
 * department pages. No ads, sticky bars or auto-opening popups here. Sold
 * sponsor blocks placed in the page itself are not affected.
 */
export function isCalmRoute(pathname: string | null | undefined): boolean {
  const path = (pathname ?? "").split(/[?#]/)[0].replace(/\/+$/, "") || "/";
  return path === "/" || path === "/exams/exit-exam" || path.startsWith("/exams/exit-exam/");
}

export interface PremiumLike {
  is_premium?: unknown;
  isPremium?: unknown;
  premium_expires_at?: unknown;
}

/**
 * True when the stored user has Premium. Reads the same fields the existing ad
 * components checked, but treats an expiry date in the past as not Premium.
 */
export function isPremiumUser(user: PremiumLike | null | undefined, now: number = Date.now()): boolean {
  if (!user) return false;
  if (user.is_premium === true || user.isPremium === true) return true;
  const expires = user.premium_expires_at;
  if (typeof expires === "string" && expires.trim()) {
    const at = Date.parse(expires);
    return Number.isFinite(at) ? at > now : false;
  }
  return false;
}

/** Reads the cached user that AuthContext keeps in localStorage. */
export function readStoredUser(storage: Pick<Storage, "getItem"> | null | undefined): PremiumLike | null {
  if (!storage) return null;
  try {
    const raw = storage.getItem("user");
    return raw ? (JSON.parse(raw) as PremiumLike) : null;
  } catch {
    return null;
  }
}
