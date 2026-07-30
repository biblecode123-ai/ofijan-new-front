/**
 * Centralized API Configuration
 * All API base URLs should be imported from this file
 */

// Base API URL - can be overridden by environment variable
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'https://ofijan.barakaagroplc.com/api';

// API version (if needed)
export const API_VERSION = 'v1';

// Full API URL with version
export const API_BASE_URL_WITH_VERSION = `${API_BASE_URL}/${API_VERSION}`;

// Backend URL for OAuth redirects (if different from API)
export const BACKEND_URL = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/$/, '') || 'https://ofijan.barakaagroplc.com';
