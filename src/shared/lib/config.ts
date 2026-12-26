/**
 * Centralized API Configuration
 * All API base URLs should be imported from this file
 */

const DEFAULT_API_ORIGIN = 'https://2019api.ofijan.com';

/**
 * Reduce a configured URL to a bare origin (no trailing slash, no /api).
 *
 * The Laravel backend mounts every route group under /api, and callers in this
 * codebase append their own suffix (`/v1/...`, `/api/v1/...`, `/storage/...`).
 * Callers therefore disagree about whether the base already contains /api, and
 * a value that included it produced `/api/api/v1/auth/google` from one call
 * site and `/v1/auth/google` (a 404) from another. Normalising once here keeps
 * every call site correct regardless of how the env var is written.
 */
function toApiOrigin(raw: string | undefined, fallback: string): string {
  const value = (raw ?? '')
    .trim()
    .replace(/\/+$/, '')
    .replace(/\/api$/, '');

  return value || fallback;
}

// Where the backend actually lives — used by server-side callers (Next route
// handlers, SSR) and by the same-origin proxy itself.
const BACKEND_API_BASE = `${toApiOrigin(process.env.NEXT_PUBLIC_API_URL, DEFAULT_API_ORIGIN)}/api`;

// In the browser, route API calls through the same-origin `/api` catch-all
// proxy (src/app/api/[...path]/route.ts). The production API only CORS-allows
// http://localhost:3000, so a direct absolute fetch fails silently from any
// other origin (127.0.0.1, LAN IP, tunnels) and pages fall back to empty
// states like "No questions available for this exam yet." Server-side code
// keeps the absolute URL — a relative fetch there has no origin to resolve
// against, and the proxy itself must not call itself.
const isBrowser = typeof window !== 'undefined';

// Base API URL — same-origin /api in the browser, origin + /api on the server.
// Use this for unversioned backend paths (`/exams/public`, `/track`,
// `/dept-list`); use API_BASE_URL_WITH_VERSION for `/v1/...` routes.
export const API_BASE_URL = isBrowser ? '/api' : BACKEND_API_BASE;

// API version (if needed)
export const API_VERSION = 'v1';

// Full API URL with version
export const API_BASE_URL_WITH_VERSION = `${API_BASE_URL}/${API_VERSION}`;

// Backend origin for OAuth redirects and storage URLs. Never includes /api —
// consumers append it themselves (see googleAuth.ts, RegisterPage.tsx).
export const BACKEND_URL = toApiOrigin(process.env.NEXT_PUBLIC_BACKEND_URL, DEFAULT_API_ORIGIN);

// Use an explicitly configured measurement ID everywhere it is intended;
// otherwise use the existing ID only on production builds (never previews/local).
// prevents preview and local builds from silently sending data to production.
export const googleAnalyticsId = process.env.NEXT_PUBLIC_GOOGLE_ANALYTICS_ID || (
  process.env.VERCEL_ENV === 'production' || process.env.GITHUB_REF === 'refs/heads/main'
    ? 'G-EXY9M07971'
    : undefined
);

// Google AdSense Client ID
export const adsenseClientId = process.env.NEXT_PUBLIC_ADSENSE_CLIENT_ID || 'ca-pub-8449765590756444';
