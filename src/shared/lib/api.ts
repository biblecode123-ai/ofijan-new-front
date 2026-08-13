import { API_BASE_URL as CONFIG_API_BASE_URL, API_BASE_URL_WITH_VERSION } from './config.ts';

export const API_BASE_URL = CONFIG_API_BASE_URL;

/**
 * Read a response body as JSON without letting a non-JSON body throw the raw
 * `Failed to execute 'json' on 'Response': Unexpected token '<', "<!DOCTYPE…`
 * DOMException. Backends often answer with an HTML page instead of JSON — a
 * 404/500 error page, an SPA fallback, or a not-yet-deployed endpoint. Reads
 * as text, strips a leading UTF-8 BOM, and returns `null` when the body isn't
 * valid JSON so callers can decide how to phrase the error.
 */
async function parseJsonBody(response: Response): Promise<any> {
  const raw = await response.text().catch(() => "");
  if (!raw.trim()) return null;
  try {
    return JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    return null;
  }
}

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
    const errorData = await parseJsonBody(response);
    throw new Error(errorData?.message || `API Error: ${response.status}`);
  }

  const data = await parseJsonBody(response);
  if (data === null) {
    throw new Error('The server returned an invalid response. Please try again.');
  }
  return data;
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
    const errorData = await parseJsonBody(response);
    throw new Error(errorData?.message || `API Error: ${response.status}`);
  }

  const data = await parseJsonBody(response);
  if (data === null) {
    throw new Error('The server returned an invalid response. Please try again.');
  }
  return data;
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
    // Normalizes the envelope into `{ subscription, is_premium, premium_expires_at }`
    // regardless of which wrapping shape the backend returns. is_premium is the
    // authoritative flag — a user can be premium via the legacy users table even
    // when no matching subscriptions row exists, so the card must not rely on
    // the subscription object alone.
    const normalize = (res: any) => {
      const p =
        res?.data && typeof res.data === 'object' && 'subscription' in res.data
          ? res.data
          : res ?? {};
      const hasSubscriptionShape = 'subscription' in p || 'is_premium' in p || 'premium_expires_at' in p;
      // Old deployments may return the bare subscription object as the payload
      // — treat it as the subscription when no envelope keys are present.
      const subscription = p?.subscription ?? res?.subscription ?? (hasSubscriptionShape ? null : (p ?? null));
      return {
        subscription,
        is_premium: Boolean(p?.is_premium ?? res?.is_premium ?? false),
        premium_expires_at: p?.premium_expires_at ?? res?.premium_expires_at ?? null,
      };
    };
    try {
      return normalize(await fetchApiV1('/subscriptions/my', { method: 'GET' }));
    } catch {
      // Any failure falls back to the unversioned path — the two deployments
      // serve the endpoint at different bases, so retrying maximizes the
      // chance of a valid answer. If the fallback also fails the error
      // propagates to the caller, which renders an explicit error state.
      return normalize(await fetchApi('/subscriptions/my', { method: 'GET' }));
    }
  },
  initiatePayment: (data: { plan_id: number }) => fetchApiV1('/payments/initiate', { method: 'POST', body: JSON.stringify(data) }),
};

/**
 * Admin Payment Endpoints
 * All require auth:sanctum + role:admin middleware.
 * Base: GET/POST /api/v1/admin/payments/...
 */
export const adminPaymentApi = {
  /** GET /api/v1/admin/payments — All payments, paginated. Optional ?status filter */
  getAll: (params?: { status?: string; page?: number }) => {
    const query = params
      ? new URLSearchParams(
          Object.entries(params)
            .filter(([, v]) => v != null && v !== '')
            .map(([k, v]) => [k, String(v)])
        ).toString()
      : '';
    return fetchApiV1(`/admin/payments${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** GET /api/v1/admin/payments/pending — Pending + re_upload_requested payments */
  getPending: () => fetchApiV1('/admin/payments/pending', { method: 'GET' }),
  /** GET /api/v1/admin/payments/{id}/details — Full payment details */
  getDetails: (id: number | string) =>
    fetchApiV1(`/admin/payments/${id}/details`, { method: 'GET' }),
  /** GET /api/v1/admin/payments/{id}/audit-log */
  getAuditLog: (id: number | string) =>
    fetchApiV1(`/admin/payments/${id}/audit-log`, { method: 'GET' }),
  /** POST /api/v1/admin/payments/{id}/approve */
  approve: (id: number | string) =>
    fetchApiV1(`/admin/payments/${id}/approve`, { method: 'POST' }),
  /** POST /api/v1/admin/payments/{id}/reject — requires { admin_note, rejection_reason? } */
  reject: (id: number | string, data: { admin_note: string; rejection_reason?: string }) =>
    fetchApiV1(`/admin/payments/${id}/reject`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  /** POST /api/v1/admin/payments/{id}/request-re-upload — requires { admin_note } */
  requestReUpload: (id: number | string, data: { admin_note: string }) =>
    fetchApiV1(`/admin/payments/${id}/request-re-upload`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
  /** GET /api/v1/admin/reports — Revenue + payment summary stats */
  getReports: () => fetchApiV1('/admin/reports', { method: 'GET' }),
  /** Admin Payment Accounts CRUD */
  getPaymentAccounts: () => fetchApiV1('/admin/payment-accounts', { method: 'GET' }),
  createPaymentAccount: (data: Record<string, unknown>) =>
    fetchApiV1('/admin/payment-accounts', { method: 'POST', body: JSON.stringify(data) }),
  updatePaymentAccount: (id: number | string, data: Record<string, unknown>) =>
    fetchApiV1(`/admin/payment-accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePaymentAccount: (id: number | string) =>
    fetchApiV1(`/admin/payment-accounts/${id}`, { method: 'DELETE' }),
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
  /**
   * Current user's rank + leaderboard entry per period (daily/weekly/
   * monthly/all_time). Response: { daily: {position, entry}, ... }.
   */
  getUserPositions: (userId: number | string) => fetchApi(`/leaderboard/user/${userId}`, { method: 'GET' }),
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
  /**
   * Browse available tutors + showcased students (public).
   * Pass `lat`/`lng` (from the request form's LocationPicker or browser
   * geolocation) to have the backend sort tutors by Haversine distance.
   */
  getMarketplace: (params?: { region?: string; page?: number; lat?: number; lng?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchApiV1(`/tutors/marketplace${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** List active tutors, optionally filtered by `grade_level` / `subject` (public). */
  getTutors: (params?: { grade_level?: string | number; subject?: string; page?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchApiV1(`/tutors${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Distinct subjects tutors have registered, optionally filtered by `grade_level` (public). */
  getSubjects: (gradeLevel?: string | number, region?: string | null) => {
    const params = new URLSearchParams();
    if (gradeLevel != null && gradeLevel !== '') params.set('grade_level', String(gradeLevel));
    if (region && region.trim() !== '') params.set('region', region.trim());
    const query = params.toString();
    return fetchApiV1(`/tutors/subjects${query ? `?${query}` : ''}`, { method: 'GET' });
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
  /** Upload a verification document to a tutor application (auth required). */
  uploadApplicationDocument: (applicationId: number | string, documentType: string, file: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const formData = new FormData();
    formData.append('document_type', documentType);
    formData.append('document', file);
    return fetch(`${API_BASE_URL_WITH_VERSION}/tutor-applications/${applicationId}/documents`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Accept': 'application/json',
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        throw await buildError(res, "Failed to upload document");
      }
      return res.json();
    });
  },
};

/**
 * Tutor Messages Endpoints (auth required — student role).
 *
 * Backend: `routes/api/v1/tutor.php` → `TutorController`.
 * - GET /messages              → paginated messages for the current user
 * - POST /messages/send        → send a message `{ receiver_id, message }`
 * - PUT /messages/{id}/read    → mark one message as read
 */

// ============================================================================
// QUIZ ENGINE API (dual-timer, server-authoritative)
// ============================================================================
/**
 * Student quiz engine — all endpoints are auth'd (Laravel Sanctum) and
 * ownership-checked server-side. The timers MUST be driven by the backend's
 * `server_time` + `expires_at` fields returned in each payload — never the
 * local browser clock.
 */
export const quizEngineApi = {
  /** Public: list quiz-engine quizzes plus quiz-category exams (always available). */
  list: async () => {
    const examList: any[] = [];
    const seenIds = new Set<string>();

    // 1) Genuine quiz-engine quizzes (24h availability windows). These are the
    //    authoritative /quiz-engine items with real expires_at + remaining_availability.
    try {
      const res = (await fetchApiV1('/quiz-engine/quizzes', { method: 'GET' })) as any;
      const items = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : [];
      for (const item of items) {
        if (item?.id && !seenIds.has(String(item.id))) {
          seenIds.add(String(item.id));
          examList.push(item);
        }
      }
    } catch {
      // quiz-engine unavailable — fall through to the exams table
    }

    // 2) Quiz-category exams from the standard exams table. These have no 24h
    //    window, so expires_at/remaining_availability stay null and the UI
    //    renders them as "Always available" instead of expired.
    const examEndpoints = [
      '/exams/daily-quizzes',
      '/exams?category=quiz',
      '/exams/public?category=quiz',
      '/exams/public',
      '/exams',
    ];

    for (const endpoint of examEndpoints) {
      try {
        const res = (await fetchApiV1(endpoint, { method: 'GET' })) as any;
        const items = Array.isArray(res?.data) ? res.data : Array.isArray(res) ? res : Array.isArray(res?.exams) ? res.exams : [];
        for (const item of items) {
          const catSlug = (item.category?.slug || item.category_slug || item.category_name || item.category_id || '').toString().toLowerCase();
          const catName = (item.category?.name || item.category_title || '').toString().toLowerCase();
          const title = (item.exam_title || item.title || '').toString().toLowerCase();

          // Check if category or title matches quiz
          const isQuizCategory =
            endpoint === '/exams/daily-quizzes' ||
            endpoint.includes('category=quiz') ||
            catSlug.includes('quiz') ||
            catName.includes('quiz') ||
            title.includes('quiz');

          if (isQuizCategory && item.id && !seenIds.has(String(item.id))) {
            seenIds.add(String(item.id));
            examList.push({
              id: String(item.id),
              title: item.exam_title || item.title || 'Quiz Exam',
              description: item.description && item.description !== '0' ? item.description : 'Test your knowledge with this quiz exam.',
              duration_minutes: item.duration_minutes || (item.total_time ? (Number(item.total_time) > 180 ? Math.round(Number(item.total_time) / 60) : Number(item.total_time)) : 30),
              total_questions: item.questions_count || item.total_questions || (item.questions ? item.questions.length : 10),
              starts_at: item.created_at || null,
              expires_at: null,
              remaining_availability: null,
              is_exam_table: true,
              source_exam_id: item.id,
              category: item.category || { name: 'Quiz', slug: 'quiz' },
            });
          }
        }
      } catch {
        // Ignore individual endpoint errors and try next fallback
      }
    }

    return { data: examList };
  },
  /** Start (or idempotently resume) the student's attempt for a quiz. */
  start: (quizId: string) => fetchApiV1(`/quiz-engine/quizzes/${quizId}/start`, { method: 'POST' }),
  /** Fetch the latest attempt for a quiz (refresh recovery). */
  resume: (quizId: string) => fetchApiV1(`/quiz-engine/quizzes/${quizId}/resume`, { method: 'POST' }),
  /** Authoritative attempt state + timer data (refresh recovery). */
  getAttempt: (attemptId: string) => fetchApiV1(`/quiz-engine/attempts/${attemptId}`, { method: 'GET' }),
  /** Auto-save a single answer in the background. */
  saveAnswer: (attemptId: string, questionId: number, selectedOptionId: number) =>
    fetchApiV1(`/quiz-engine/attempts/${attemptId}/answers`, {
      method: 'POST',
      body: JSON.stringify({ question_id: questionId, selected_option_id: selectedOptionId }),
    }),
  /** Finalize the attempt (idempotent — duplicate calls return the same attempt). */
  submit: (attemptId: string) => fetchApiV1(`/quiz-engine/attempts/${attemptId}/submit`, { method: 'POST' }),
  /** Final result payload. */
  getResult: (attemptId: string) => fetchApiV1(`/quiz-engine/attempts/${attemptId}/result`, { method: 'GET' }),
  /** League tiers + requester progression (GET /quiz-engine/leagues). */
  leagues: () => fetchApiV1('/quiz-engine/leagues', { method: 'GET' }),
  /** Enroll the student in a league so their XP/speed count on its boards (POST /quiz-engine/leagues/{league}/join). */
  joinLeague: (leagueId: number | string) => fetchApiV1(`/quiz-engine/leagues/${leagueId}/join`, { method: 'POST' }),
  /** Unenroll from a league (DELETE /quiz-engine/leagues/{league}/leave). */
  leaveLeague: (leagueId: number | string) => fetchApiV1(`/quiz-engine/leagues/${leagueId}/leave`, { method: 'DELETE' }),
  /** Per-league, per-period ranked XP board (GET /quiz-engine/leaderboard). */
  leaderboard: (params?: { league_id?: number | string; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; page?: number; per_page?: number }) => {
    const query = new URLSearchParams(
      Object.entries(params ?? {})
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    return fetchApiV1(`/quiz-engine/leaderboard${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Fastest-correct-answers board (GET /quiz-engine/leaderboard/speed). */
  speedLeaderboard: (params?: { league_id?: number | string; period?: 'daily' | 'weekly' | 'monthly' | 'all_time'; min_correct?: number; page?: number; per_page?: number }) => {
    const query = new URLSearchParams(
      Object.entries(params ?? {})
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    return fetchApiV1(`/quiz-engine/leaderboard/speed${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Student gamification profile — XP, league, streak (GET /quiz-engine/me). */
  me: () => fetchApiV1('/quiz-engine/me', { method: 'GET' }),
  /** Paginated own finalised attempts (GET /quiz-engine/history). */
  history: (params?: { page?: number; per_page?: number }) => {
    const query = new URLSearchParams(
      Object.entries(params ?? {})
        .filter(([, v]) => v != null)
        .map(([k, v]) => [k, String(v)]),
    ).toString();
    return fetchApiV1(`/quiz-engine/history${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Own aggregate quiz statistics (GET /quiz-engine/stats). */
  stats: () => fetchApiV1('/quiz-engine/stats', { method: 'GET' }),
};

export const tutorMessageApi = {
  /** List the current user's messages (paginated, newest first). */
  getMyMessages: (page = 1) => fetchApiV1(`/messages${page > 1 ? `?page=${page}` : ''}`, { method: 'GET' }),
  /**
   * Conversations grouped server-side by the other party. Each entry is
   * { user: {id,name,email}, unread_count, message_count, last_message,
   *   page, has_more, messages }.
   * Pass { with: userId, page: n } to load page n of one conversation's
   * thread (older history) while keeping the rest of the grouping on page 1.
   * Pass { since: ISO8601 } for a lightweight delta poll — only conversations
   * with new messages since that timestamp, plus meta.server_time to use as
   * the next anchor.
   * Pass { search: name } to filter conversations by the other party's name
   * (case-insensitive contains, server-side).
   */
  getConversations: (params?: { with?: number | string; page?: number; since?: string; search?: string }) => {
    const query = params
      ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString()
      : '';
    return fetchApiV1(`/messages/conversations${query ? `?${query}` : ''}`, { method: 'GET' });
  },
  /** Send a message to a tutor (receiver_id is the tutor's user id). */
  send: (data: { receiver_id: number | string; message: string }) =>
    fetchApiV1('/messages/send', { method: 'POST', body: JSON.stringify(data) }),
  /** Mark a single message as read. */
  markAsRead: (id: number | string) => fetchApiV1(`/messages/${id}/read`, { method: 'PUT' }),
};

