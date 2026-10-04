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

// Base API URL — always origin + /api. Use this for unversioned backend paths
// (`/exams/public`, `/track`, `/dept-list`); use API_BASE_URL_WITH_VERSION for
// `/v1/...` routes.
export const API_BASE_URL = `${toApiOrigin(process.env.NEXT_PUBLIC_API_URL, DEFAULT_API_ORIGIN)}/api`;

// API version (if needed)
export const API_VERSION = 'v1';

// Full API URL with version
export const API_BASE_URL_WITH_VERSION = `${API_BASE_URL}/${API_VERSION}`;

// Backend origin for OAuth redirects and storage URLs. Never includes /api —
// consumers append it themselves (see googleAuth.ts, RegisterPage.tsx).
export const BACKEND_URL = toApiOrigin(process.env.NEXT_PUBLIC_BACKEND_URL, DEFAULT_API_ORIGIN);