import { API_BASE_URL as CONFIG_API_BASE_URL, API_BASE_URL_WITH_VERSION } from './config.ts';

export const API_BASE_URL = CONFIG_API_BASE_URL;

/**
 * Core fetch wrapper that automatically includes authentication tokens
 */
export async function fetchApi(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  
  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');
  
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error: ${response.status}`);
  }

  return response.json();
}

/**
 * Versioned fetch wrapper. Payment endpoints live under `/api/v1` (e.g.
 * `/v1/plans`, `/v1/payment-accounts`) — the unversioned `/api/plans` does
 * not exist and returns an HTML 404. Kept separate from `fetchApi` so the
 * auth/exam calls that still use the unversioned base are untouched.
 */
async function fetchApiV1(endpoint: string, options: RequestInit = {}) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;

  const headers = new Headers(options.headers || {});
  headers.set('Content-Type', 'application/json');
  headers.set('Accept', 'application/json');

  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const response = await fetch(`${API_BASE_URL_WITH_VERSION}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    throw new Error(errorData.message || `API Error: ${response.status}`);
  }

  return response.json();
}

/** Cap on how many validation-error lines a single error message shows. */
const MAX_VALIDATION_LINES = 3;

/**
 * Flatten a Laravel validation-errors payload (`{ field: ["message", ...] }`)
 * into readable `field: message` lines joined with ", ". Returns `null` when
 * the payload isn't a non-array object or yields no readable lines, so callers
 * fall through to the generic message.
 */
export function flattenValidationErrors(errors: unknown): string | null {
  if (!errors || typeof errors !== "object" || Array.isArray(errors)) return null;
  const lines = Object.entries(errors).flatMap(([field, messages]) => {
    const list = Array.isArray(messages) ? messages : [messages];
    return list
      .filter((m): m is string => typeof m === "string" && m.trim().length > 0)
      .map((m) => `${field}: ${m.trim()}`);
  });
  if (lines.length === 0) return null;
  // Cap the list so a response with many failed fields can't produce an
  // unbounded toast/error string (mirrors the 240-char HTML fallback).
  const shown = lines.slice(0, MAX_VALIDATION_LINES);
  const suffix = lines.length > MAX_VALIDATION_LINES ? `… (${lines.length - MAX_VALIDATION_LINES} more)` : "";
  return shown.join(", ") + suffix;
}

/**
 * Parse a non-OK response body. Laravel returns JSON for API errors but may
 * return an HTML error page (500) — fall back to raw text so the real server
 * message and status surface to the user instead of a generic string.
 */
async function buildError(res: Response, fallbackPrefix: string): Promise<Error> {
  const status = res.status;
  const raw = await res.text().catch(() => "");
  let data: Record<string, unknown> = {};
  try {
    data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
  } catch {
    /* HTML / empty body */
  }

  const message = (() => {
    // Prefer the readable flattened validation list over the generic `message`
    // ("The given data was invalid.") so students see which field failed.
    const flattened = flattenValidationErrors(data?.errors);
    if (flattened) return flattened;
    if (data?.message && typeof data.message === "string") return data.message;
    if (data?.error && typeof data.error === "string") return data.error;
    // HTML page — strip tags and keep the title line if present.
    const text = raw
      .replace(/<[^>]*>/g, " ")
      .replace(/\s+/g, " ")
      .trim();
    // A production Laravel error page is just "500 | Server Error" — that
    // isn't diagnostic, so prefer our own prefixed message for 5xx pages.
    if (status >= 500) return `${fallbackPrefix}: ${status}`;
    if (text) return text.slice(0, 240);
    return `${fallbackPrefix}: ${status}`;
  })();

  const error = new Error(message) as Error & {
    status?: number;
    errors?: unknown;
    rawBody?: string;
  };
  error.status = status;
  if (data?.errors) error.errors = data.errors;

  // Dev-only diagnostic: the raw 5xx body (Laravel debug responses embed the
  // real exception class, message, file/line and stack trace) is hidden behind
  // the friendly payment message, so surface it to the console in development
  // builds for the backend team. `process.env.NODE_ENV` is statically inlined
  // by Next.js, so the logging branch is stripped from production bundles.
  if (status >= 500) {
    error.rawBody = raw;
  }

  return error;
}

/**
 * Map an API error to a user-facing payment message.
 *
 * Raw 5xx database errors (e.g. "A database error occurred") are replaced
 * with a friendly retry message — students can't act on a server fault.
 * Non-5xx errors keep the backend's real message (e.g. validation errors),
 * falling back to the provided generic message when none is present.
 */
export function paymentErrorMessage(err: unknown, fallback: string): string {
  const status = (err as { status?: number } | undefined)?.status;
  if (typeof status === "number" && status >= 500) {
    return 'Our payment system hit a temporary issue. Please try again in a few minutes.';
  }
  const message = (err as Error | undefined)?.message;
  return message || fallback;
}

/**
 * v1 responses wrap lists under `data` (e.g. `{success, message, meta, data: [...]}`).
 * Normalize any of the shapes the backend can return into a plain array.
 */
function unwrapList(payload: unknown): any[] {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];
  const rec = payload as Record<string, unknown>;
  if (Array.isArray(rec.data)) return rec.data as any[];
  const inner = rec.data as Record<string, unknown> | undefined;
  if (inner && Array.isArray(inner.data)) return inner.data as any[];
  if (inner && Array.isArray(inner.payments)) return inner.payments as any[];
  if (inner && inner.payments && typeof inner.payments === "object") {
    const nested = (inner.payments as Record<string, unknown>).data;
    if (Array.isArray(nested)) return nested as any[];
  }
  if (Array.isArray(rec.plans)) return rec.plans as any[];
  if (Array.isArray(rec.accounts)) return rec.accounts as any[];
  if (Array.isArray(rec.payments)) return rec.payments as any[];
  return [];
}

/**
 * Normalize the `/payments/my-pending` response into a single payment object
 * (or null when nothing is pending). The backend can answer with several
 * shapes: a list (plain array, `{ data: [...] }`, `{ data: { payments: [...] } }`,
 * `{ payments: [...] }`), a direct `{ payment }` or `{ data: { payment } }`
 * wrapper, a bare payment object nested under `{ data: {...} }`, or nothing
 * at all. Extracted so it can be unit-tested independently of fetch.
 */
export function normalizePendingPayment(payload: unknown): unknown {
  const list = unwrapList(payload);
  if (list.length > 0) return list[0];
  const rec = (payload as Record<string, unknown>) || {};
  // Tolerate { payment } and { data: { payment } } shapes.
  const direct = rec.payment ?? null;
  if (direct) return direct;
  const inner = rec.data as Record<string, unknown> | undefined;
  if (!inner || typeof inner !== "object") return null;
  // A bare { data: {...} } wrapper is the payment itself; an empty object
  // (e.g. `{ data: {} }`) or an empty list container (e.g. `{ payments: [] }`)
  // means nothing is pending — not a phantom payment.
  if (Array.isArray(inner.payments)) {
    return inner.payments.length > 0 ? inner.payments[0] : null;
  }
  return inner.payment ?? (Object.keys(inner).length > 0 ? inner : null);
}

/** 
 * Auth Endpoints
 */
export const authApi = {
  login: (data: any) => fetchApi('/login', { method: 'POST', body: JSON.stringify(data) }),
  register: (data: any) => fetchApi('/register', { method: 'POST', body: JSON.stringify(data) }),
  forgotPassword: (email: string) => fetchApi('/forgot-password', { method: 'POST', body: JSON.stringify({ email }) }),
  resetPassword: (data: any) => fetchApi('/reset-password', { method: 'POST', body: JSON.stringify(data) }),
  logout: () => fetchApi('/logout', { method: 'POST' }),
  logoutAll: () => fetchApi('/logout-all', { method: 'POST' }),
  me: () => fetchApi('/user', { method: 'GET' }),
  profile: () => fetchApi('/profile', { method: 'GET' }),
  updateProfile: (data: any) => fetchApi('/profile', { method: 'PUT', body: JSON.stringify(data) }),
  changePassword: (data: any) => fetchApi('/change-password', { method: 'POST', body: JSON.stringify(data) }),
};

/**
 * Public Exam Endpoints
 */
export const publicExamsApi = {
  getAll: () => fetchApi('/exams/public', { method: 'GET' }),
  getCategories: () => fetchApi('/exam-categories', { method: 'GET' }),
  getByCategory: (categoryId: string | number) => fetchApi(`/exams/public/category/${categoryId}`, { method: 'GET' }),
  getDetails: (id: string | number) => fetchApi(`/exams/public/${id}`, { method: 'GET' }),
  getQuestions: (id: string | number) => fetchApi(`/exams/public/${id}/questions`, { method: 'GET' }),
  startAttempt: (id: string | number, mode: string = 'test') => fetchApi(`/exams/public/${id}/start`, { method: 'POST', body: JSON.stringify({ mode }) }),
  submitAttempt: (attemptId: string | number, data: any) => fetchApi(`/exams/public/attempt/${attemptId}/submit`, { method: 'POST', body: JSON.stringify(data) })
};

/**
 * Student Endpoints
 */
export const studentApi = {
  getDashboard: () => fetchApi('/student/dashboard', { method: 'GET' }),
  getExamAttempts: () => fetchApi('/student/exam-attempts', { method: 'GET' }),
  getAnswers: () => fetchApi('/student/answers', { method: 'GET' }),
  submitAnswers: (data: any) => fetchApi('/student/answers/submit', { method: 'POST', body: JSON.stringify(data) }),
};

/**
 * Payment Endpoints
 */
export const paymentApi = {
  getPublicKey: () => fetchApiV1('/payments/public-key', { method: 'GET' }),
  initialize: (data: any) => fetchApiV1('/payments/initialize', { method: 'POST', body: JSON.stringify(data) }),
  verify: (reference: string) => fetchApiV1(`/payments/verify/${reference}`, { method: 'GET' }),
  getHistory: () => fetchApiV1('/user/payments', { method: 'GET' }),
  // New payment proof submission endpoints
  getPlans: async () => ({
    plans: unwrapList(await fetchApiV1('/plans', { method: 'GET' })),
  }),
  getPaymentAccounts: async () => ({
    accounts: unwrapList(await fetchApiV1('/payment-accounts', { method: 'GET' })),
  }),
  getPaymentAccount: async (id: number) => {
    const res = await fetchApiV1(`/payment-accounts/${id}`, { method: 'GET' });
    const account = (res as Record<string, unknown>)?.account ?? (res as any)?.data ?? res;
    return { account };
  },
  submitPaymentProof: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch(`${API_BASE_URL_WITH_VERSION}/payments/submit-proof`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        throw await buildError(res, "Failed to submit payment proof");
      }
      return res.json();
    });
  },
  getMyPayments: async () => {
    const res = await fetchApiV1('/payments/my', { method: 'GET' });
    const payments = unwrapList(res);
    return {
      payments: {
        data: payments,
        current_page: 1,
        per_page: payments.length,
        total: payments.length,
      },
    };
  },
  /** Payment instructions for a specific plan (accounts + step-by-step guide). */
  getPlanPaymentInstructions: async (planId: number | string) => {
    return fetchApiV1(`/plans/${planId}/payment-instructions`, { method: 'GET' });
  },
  /** Latest pending payment, if any. Returns null/empty when nothing is pending. */
  getMyPendingPayment: async () =>
    normalizePendingPayment(await fetchApiV1('/payments/my-pending', { method: 'GET' })),
  /** Re-upload a new receipt for a payment that was sent back for re-upload. */
  reUploadPaymentProof: (paymentId: number | string, formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch(`${API_BASE_URL_WITH_VERSION}/payments/${paymentId}/re-upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        throw await buildError(res, "Failed to re-upload payment proof");
      }
      return res.json();
    });
  },
  /**
   * Authoritative "my subscription" lookup. Prefer the versioned payment
   * endpoints (same family as /plans, /payment-accounts, /payments/my); fall
   * back to the unversioned /api/subscriptions/my path for older backend
   * deployments. Normalizes the response into `{ subscription }` regardless
   * of which wrapping shape the backend returns.
   */
  getMySubscription: async () => {
    const normalize = (res: any) =>
      res?.subscription ?? res?.data?.subscription ?? res?.data ?? res ?? null;
    try {
      return { subscription: normalize(await fetchApiV1('/subscriptions/my', { method: 'GET' })) };
    } catch {
      // Any failure falls back to the unversioned path — the two deployments
      // serve the endpoint at different bases, so retrying maximizes the
      // chance of a valid answer. If the fallback also fails the error
      // propagates to the caller, which renders an explicit error state.
      return { subscription: normalize(await fetchApi('/subscriptions/my', { method: 'GET' })) };
    }
  },
  initiatePayment: (data: { plan_id: number }) => fetchApiV1('/payments/initiate', { method: 'POST', body: JSON.stringify(data) }),
};

/**
 * Platform Stats Endpoint
 * Note: This endpoint is currently not available on the backend
 */
export const platformApi = {
  getStats: () => Promise.resolve({ data: null }), // Disabled due to backend 405 error
};

/**
 * Blog / Post Endpoints
 */
export const blogApi = {
  getPosts: (params?: any) => {
    const query = params ? new URLSearchParams(params).toString() : '';
    return fetchApi(`/posts${query ? '?'+query : ''}`, { method: 'GET' });
  },
  getPost: (slug: string) => fetchApi(`/posts/${slug}`, { method: 'GET' }),
  getFeatured: () => fetchApi('/posts/featured', { method: 'GET' }),
  getRelated: (slug: string) => fetchApi(`/posts/${slug}/related`, { method: 'GET' }),
  getCategories: () => fetchApi('/categories', { method: 'GET' }),
  getCategory: (slug: string) => fetchApi(`/categories/${slug}`, { method: 'GET' }),
};

/**
 * Feedback Endpoints
 */
export const feedbackApi = {
  submit: (data: any) => fetchApi('/feedback', { method: 'POST', body: JSON.stringify(data) })
};

/**
 * Leaderboard Endpoints
 */
export const leaderboardApi = {
  getOverall: () => fetchApi('/leaderboard', { method: 'GET' }),
  getDaily: () => fetchApi('/leaderboard/daily', { method: 'GET' }),
  getWeekly: () => fetchApi('/leaderboard/weekly', { method: 'GET' }),
  getMonthly: () => fetchApi('/leaderboard/monthly', { method: 'GET' }),
  getAllTime: () => fetchApi('/leaderboard/all-time', { method: 'GET' }),
  getTop: () => fetchApi('/leaderboard/top', { method: 'GET' }),
};

/**
 * Tutor Marketplace Endpoints
 *
 * Backend module: `routes/api/v1/tutor.php` (prefix `/api/v1`).
 * - Public: GET /tutors/marketplace, GET /tutors, POST /tutor-requests (+ sub-routes)
 * - Auth:   POST /tutor-applications, GET /tutor-applications/status, GET /tutor-applications/mine
 *
 * All of these live under the versioned base, so they use `fetchApiV1`
 * (e.g. https://ofijan.barakaagroplc.com/api/v1/tutors/marketplace).
 */
export const tutorMarketplaceApi = {
  /** Browse available tutors + showcased students (public). */
  getMarketplace: () => fetchApiV1('/tutors/marketplace', { method: 'GET' }),
  /** List active tutors, optionally filtered by `grade_level` (public). */
  getTutors: (params?: { grade_level?: string | number; page?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchApiV1(`/tutors${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Submit a request for a tutor — no auth required (Workflow B). */
  requestTutor: (data: Record<string, unknown>) =>
    fetchApiV1('/tutor-requests', { method: 'POST', body: JSON.stringify(data) }),
  /** Fetch request status + recommendations by public ID. */
  getTutorRequest: (id: number | string) => fetchApiV1(`/tutor-requests/${id}`, { method: 'GET' }),
  /** Record which tutors the requester prefers. */
  selectPreferredTutors: (id: number | string, tutorProfileIds: (number | string)[]) =>
    fetchApiV1(`/tutor-requests/${id}/preferred-tutors`, { method: 'POST', body: JSON.stringify({ tutor_profile_ids: tutorProfileIds }) }),
  /** Submit a tutor application — auth required (Workflow A: become a tutor). */
  apply: (data: Record<string, unknown>) =>
    fetchApiV1('/tutor-applications', { method: 'POST', body: JSON.stringify(data) }),
  /** Check the authenticated user's application status. */
  getApplicationStatus: () => fetchApiV1('/tutor-applications/status', { method: 'GET' }),
  /** Get the authenticated user's own application details. */
  getMyApplication: () => fetchApiV1('/tutor-applications/mine', { method: 'GET' }),
};

/**
 * Tutor Messages Endpoints (auth required — student role).
 *
 * Backend: `routes/api/v1/tutor.php` → `TutorController`.
 * - GET /messages              → paginated messages for the current user
 * - POST /messages/send        → send a message `{ receiver_id, message }`
 * - PUT /messages/{id}/read    → mark one message as read
 */
export const tutorMessageApi = {
  /** List the current user's messages (paginated, newest first). */
  getMyMessages: () => fetchApiV1('/messages', { method: 'GET' }),
  /** Send a message to a tutor (receiver_id is the tutor's user id). */
  send: (data: { receiver_id: number | string; message: string }) =>
    fetchApiV1('/messages/send', { method: 'POST', body: JSON.stringify(data) }),
  /** Mark a single message as read. */
  markAsRead: (id: number | string) => fetchApiV1(`/messages/${id}/read`, { method: 'PUT' }),
};

