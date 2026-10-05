/**
 * Centralized API Configuration
 * All API base URLs should be imported from this file
 */

const DEFAULT_BACKEND_URL = 'https://2019api.ofijan.com';

// Keep the backend/service provider in one place so app code never has to
// remember the production host or fall back to a literal URL in each component.
export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') || DEFAULT_BACKEND_URL;

export const API_ORIGIN = (() => {
  try {
    return new URL(BACKEND_URL).origin;
  } catch {
    return DEFAULT_BACKEND_URL;
  }
})();

// The live backend exposes routes under /api/v1, not on the bare domain root.
// Keep the base at the API root so adding the version produces the correct URL
// shape: https://2019api.ofijan.com/api/v1/...
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || `${API_ORIGIN}/api`;

// API version (if needed)
export const API_VERSION = 'v1';

// Full API URL with version
export const API_BASE_URL_WITH_VERSION = `${API_BASE_URL}/${API_VERSION}`;
