/**
 * API Client for Ofijan Backend
 * Base URL: https://2019api.ofijan.com/api
 */
import type {
  User,
  UpdateProfileData,
  LoginCredentials,
  RegisterUserData,
  AuthResponse,
  TelegramIdentity,
  Exam,
  ExamCategory,
  ExamWithQuestions,
  ExamAttempt,
  ExamMode,
  StartAttemptRequest,
  StartAttemptResponse,
  StudentAnswer,
  FeedbackData,
  Question,
  ChallengeQuestion,
  StudentPerformanceStats,
  TopicPerformance,
  QuestionTypeAnalysis,
  StudentDashboardData,
  StudentActivitySummary,
  StudentExamPreference,
  Scholarship,
  Plan,
  ApiError,
  ApiResponse,
  PaginatedResponse,
} from './apiTypes.ts';
import { API_BASE_URL, API_BASE_URL_WITH_VERSION } from './config.ts';
import { extractQuestionsArray } from './answerKey.ts';
import {
  buildActiveAdsPath,
  buildTrackBody,
  buildTrackPath,
  getAdViewerId,
  itemsFromResponse,
  randomId,
  type AdEventType,
  type AdRequestContext,
} from './ads/adDelivery.ts';
import type { AdItem } from './apiTypes.ts';
import type { LiveShowMe, LiveShowState } from './liveShow.ts';
// Define missing types inline for now
interface DashboardStats {
  total_exams_taken: number;
  average_score: number;
  time_spent: string;
  current_rank?: number;
  member_since?: string;
  total_exams?: number;
  gaming_points?: number;
}
interface LeaderboardEntry {
  id: string;
  rank: number;
  name: string;
  points: number;
  badge: string;
}
interface Post {
  id: number;
  title: string;
  content: string;
  excerpt?: string;
  featured_image?: string;
  author?: User;
  category?: string;
  slug: string;
  published_at: string;
  created_at: string;
  updated_at: string;
  status: 'published' | 'draft';
}
interface SubmitExamRequest {
  answers: { question_id: number; selected_option_id?: number; answer_text?: string }[];
  time_taken?: number;
}
interface SubmitExamResponse {
  message: string;
  result: {
    score: number;
    correct_answers: number;
    wrong_answers: number;
    skipped_answers: number;
    total_questions: number;
  };
  remaining_attempts?: number;
}
// Additional missing types
interface SubmitAnswerRequest {
  attempt_id: number;
  question_id: number;
  selected_option_id?: number;
  answer_text?: string;
}
interface SubmitAnswerResponse {
  success: boolean;
  message?: string;
  data?: any;
  error?: string;
}
interface ScholarshipType {
  id: number;
  name: string;
  description?: string;
  requirements?: string[];
  benefits?: string[];
  application_deadline?: string;
  max_award_amount?: number;
  is_active?: boolean;
}
interface PaymentRequest {
  payment_method: string;
  amount: number;
  currency?: string;
  description?: string;
  metadata?: Record<string, any>;
}
interface PaymentProofRequest {
  payment_id: number;
  proof_file_path?: string;
  proof_description?: string;
  additional_notes?: string;
}
interface PaymentProofResponse {
  success: boolean;
  data?: any;
  message?: string;
}
interface PaymentData {
  id: number;
  user_id: number;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  payment_method: string;
  transaction_id?: string;
  created_at: string;
  updated_at: string;
}
interface PaymentResponse {
  success: boolean;
  data?: PaymentData;
  message?: string;
  error?: string;
}
interface PaymentInitiateRequest {
  plan_id: number;
  amount?: number;
  currency?: string;
  payment_method: string;
  return_url?: string;
  cancel_url?: string;
}
interface PaymentInitiateResponse {
  success: boolean;
  data?: {
    payment_url?: string;
    payment_id?: number;
    amount?: number;
    currency?: string;
  };
  message?: string;
}
interface SubscriptionPayment {
  id: number;
  user_id: number;
  plan_id: number;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'expired';
  payment_method: string;
  transaction_id?: string;
  started_at?: string;
  ends_at?: string;
  created_at: string;
  updated_at: string;
}
import { currentUser, mockQuestions, mockExams, type Student } from '../../app/data/mockData.ts';
// Helper functions for user preferences
const extractPreferences = (userData: Record<string, unknown>): string[] => {
  if (!userData || typeof userData !== 'object') return [];
  const direct = userData.preferences || userData.preferredCategories || userData.preferred_categories || userData.exam_preferences;
  if (Array.isArray(direct)) {
    return direct.map(String).filter(Boolean);
  }
  if (typeof direct === 'string') {
    return direct.split(',').map(s => s.trim()).filter(Boolean);
  }
  return [];
};
const persistPreferences = (preferences: string[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem('preferredCategories', JSON.stringify(preferences || []));
  }
};
const BASE_URL = API_BASE_URL_WITH_VERSION;
// Extended Error type with API error properties
type ApiErrorWithProps = Error & Partial<ApiError> & { status?: number };
/**
 * Core fetch function with authentication and error handling
 */
export async function fetchAPI<T = unknown>(
  endpoint: string,
  options: RequestInit = {},
  baseUrl: string = BASE_URL,
): Promise<T> {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers: Record<string, string> = {
    'Accept': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...((options.headers as Record<string, string>) || {}),
  };
  // Only set Content-Type to application/json if it's not FormData
  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }
  try {
    const res = await fetch(`${baseUrl}${endpoint}`, { ...options, headers });
    const data = (await res.json()) as T;
    if (!res.ok) {
      if (res.status === 401) {
        console.error(`[API 401] Unauthorized access to ${baseUrl}${endpoint}`, { status: res.status });
      }
      const errorData = data as unknown as ApiError;
      // Laravel 422s carry `{ message: "Validation failed", errors: {…} }`.
      // Preferring the raw message hid WHICH field broke ("Validation failed"
      // was all the profile page could show) — flatten the per-field errors
      // into the message and keep them structured on the error as well.
      const validationErrors = (errorData as any)?.errors;
      const flattened = flattenValidationErrors(validationErrors);
      const message =
        // Rate limit ("Too Many Attempts.") — tell the student what to
        // actually do instead of quoting the backend's terse throttle text.
        res.status === 429
          ? 'The server is busy — please wait about a minute and try again.'
          : flattened ||
            String(errorData?.message || errorData?.error || `HTTP ${res.status} ${res.statusText}`);
      const error = new Error(message) as ApiErrorWithProps;
      // Attach API error properties
      if (validationErrors) (error as any).errors = validationErrors;
      error.code = errorData?.code || (errorData as any)?.error_code;
      error.require_login = errorData?.require_login;
      error.require_premium = errorData?.require_premium;
      error.limit = errorData?.limit;
      error.remaining_attempts = errorData?.remaining_attempts;
      (error as any).existing_attempt = (errorData as any)?.existing_attempt;
      error.status = res.status;
      // Raw response body — some 4xx payloads carry usable state (e.g. the
      // 422 "already have an ongoing attempt" response includes the attempt
      // row itself), which would otherwise be lost behind the throw.
      (error as any).data = data;
      throw error;
    }
    return data as T;
  } catch (err) {
    // Suppress console warnings for expected errors (401 auth, 404 not found, 500 server errors)
    // These are handled gracefully by the UI with fallbacks
    const error = err as ApiErrorWithProps;
    const isExpectedError =
      error?.status === 401 || error?.status === 403 || error?.status === 404 || error?.status === 500;
    throw err;
  }
}
// ============================================================================
// AUTHENTICATION API
// ============================================================================
interface AuthAPI {
  login: (credentials: LoginCredentials) => Promise<AuthResponse>;
  register: (userData: RegisterUserData) => Promise<AuthResponse>;
  telegramLogin: (payload: Record<string, string>) => Promise<AuthResponse & { telegram_known?: boolean }>;
  telegramRegister: (payload: Record<string, string>, acquisition?: { referral_code?: string; visitor_id?: string }) => Promise<AuthResponse & { telegram_known?: boolean }>;
  telegramLink: (payload: Record<string, string>) => Promise<AuthResponse & { telegram_linked?: boolean }>;
  telegramUnlink: () => Promise<{ message?: string }>;
  telegramStatus: () => Promise<{ telegram_linked: boolean; telegram?: TelegramIdentity | null }>;
  getTelegramNotificationPreference: () => Promise<{
    connected: boolean;
    telegram_username?: string | null;
    new_question_opt_in: boolean;
  }>;
  updateTelegramNotificationPreference: (newQuestionOptIn: boolean) => Promise<{
    message?: string;
    connected: boolean;
    telegram_username?: string | null;
    new_question_opt_in: boolean;
  }>;
  resendVerification: () => Promise<{ already_verified?: boolean; message?: string }>;
  verifyEmailToken: (params: URLSearchParams) => Promise<{ already_verified?: boolean; email?: string }>;
  getProfile: () => Promise<{ user: User }>;
  updateProfile: (data: UpdateProfileData) => Promise<{ user: User }>;
  changePassword: (data: { current_password: string; password: string; password_confirmation: string }) => Promise<void>;
  logout: () => Promise<void>;
  logoutAll: () => Promise<void>;
  student: {
    getDashboardStats: () => Promise<any>;
    getExams: () => Promise<any>;
    getExamsByCategory: (slug: string, page?: number) => Promise<any>;
    getExam: (id: string) => Promise<any>;
    getExamQuestions: (id: string) => Promise<any>;
    checkPracticeAnswer: (questionId: string | number, selectedAnswer: string, opts?: { signal?: AbortSignal }) => Promise<unknown>;
    updateProfile: (data: UpdateProfileData) => Promise<any>;
    getProfile: () => Promise<any>;
    submitFeedback: (feedback: FeedbackData) => Promise<any>;
    getUserFeedback: (userId: string | number) => Promise<any>;
    getExamAttempts: () => Promise<any>;
    submitAnswers: (attemptId: string | number, answers: unknown) => Promise<any>;
    startExamAttempt: (id: string | number, data?: any) => Promise<any>;
    finishExamAttempt: (attemptId: string | number) => Promise<any>;
    getActivities: () => Promise<any>;
    getExamPreferences: () => Promise<any>;
    getScholarshipPreferences: () => Promise<any>;
    getCategoryStats: (categories: string[]) => Promise<any>;
    getExamModes: (id: string) => Promise<any>;
  };
}
export const authAPI: AuthAPI = {
  login: async (credentials: LoginCredentials): Promise<AuthResponse> => {
    return await fetchAPI<AuthResponse>('/login', {
      method: 'POST',
      body: JSON.stringify(credentials),
    });
  },
  register: async (userData: RegisterUserData): Promise<AuthResponse> => {
    const response = await fetchAPI<AuthResponse>('/register', {
      method: 'POST',
      body: JSON.stringify(userData),
    });
    if (response.token && typeof window !== 'undefined') {
      localStorage.setItem('token', response.token);
    }
    return response;
  },
  getProfile: async (): Promise<{ user: User }> => {
    return fetchAPI<{ user: User }>('/profile');
  },
  updateProfile: async (data: UpdateProfileData): Promise<{ user: User }> => {
    return fetchAPI<{ user: User }>('/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  },
  // --- Telegram login / linking (Phase D) ---------------------------------
  telegramLogin: async (payload: Record<string, string>): Promise<AuthResponse & { telegram_known?: boolean }> => {
    return fetchAPI('/auth/telegram', {
      method: 'POST',
      body: JSON.stringify({ telegram: payload }),
    });
  },
  telegramRegister: async (payload: Record<string, string>, acquisition?: { referral_code?: string; visitor_id?: string }): Promise<AuthResponse & { telegram_known?: boolean }> => {
    return fetchAPI('/auth/telegram/register', {
      method: 'POST',
      body: JSON.stringify({ telegram: payload, ...acquisition }),
    });
  },
  telegramLink: async (payload: Record<string, string>): Promise<AuthResponse & { telegram_linked?: boolean }> => {
    return fetchAPI('/auth/telegram/link', {
      method: 'POST',
      body: JSON.stringify({ telegram: payload }),
    });
  },
  telegramUnlink: async (): Promise<{ message?: string }> => {
    return fetchAPI('/auth/telegram', {
      method: 'DELETE',
    });
  },
  telegramStatus: async (): Promise<{ telegram_linked: boolean; telegram?: TelegramIdentity | null }> => {
    return fetchAPI('/auth/telegram/status');
  },
  getTelegramNotificationPreference: async () => {
    // Envelope: { success, message, data: {...} } — unwrap `data`, tolerating
    // a bare payload for robustness.
    const res = await fetchAPI<{
      data?: { connected: boolean; telegram_username?: string | null; new_question_opt_in: boolean };
    }>('/telegram/notification-preference');
    return (res.data ?? res) as { connected: boolean; telegram_username?: string | null; new_question_opt_in: boolean };
  },
  updateTelegramNotificationPreference: async (newQuestionOptIn: boolean) => {
    const res = await fetchAPI<{
      message?: string;
      data?: { connected: boolean; telegram_username?: string | null; new_question_opt_in: boolean };
    }>('/telegram/notification-preference', {
      method: 'PATCH',
      body: JSON.stringify({ new_question_opt_in: newQuestionOptIn }),
    });
    return (res.data ?? res) as { connected: boolean; telegram_username?: string | null; new_question_opt_in: boolean };
  },
  resendVerification: async (): Promise<{ already_verified?: boolean; message?: string }> => {
    return fetchAPI('/auth/email/verification-notification', {
      method: 'POST',
    });
  },
  verifyEmailToken: async (params: URLSearchParams): Promise<{ already_verified?: boolean; email?: string }> => {
    // The signed URL's query (expires/signature) must reach the backend
    // byte-for-byte: the route is GET /auth/email/verify/{userId}/{hash}
    // with signature+expires in the query, validated by Laravel's 'signed'
    // middleware. Raw fetch keeps the exact bytes and skips the auth header
    // (the link arrives by email and is unauthenticated by design).
    const userId = params.get("id");
    const hash = params.get("hash");
    if (!userId || !hash) {
      throw new Error("Invalid verification link: missing parameters.");
    }
    const query = new URLSearchParams(params);
    query.delete("id");
    query.delete("hash");
    const qs = query.toString();
    const res = await fetch(
      `${API_BASE_URL_WITH_VERSION}/auth/email/verify/${encodeURIComponent(userId)}/${encodeURIComponent(hash)}${qs ? `?${qs}` : ""}`,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(String((data as { message?: string })?.message || "Verification failed."));
    }
    return data as { already_verified?: boolean; email?: string };
  },
  changePassword: async (data: { current_password: string; password: string; password_confirmation: string }): Promise<void> => {
    return fetchAPI('/change-password', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  },
  logout: async (): Promise<void> => {
    try {
      await fetchAPI('/logout', { method: 'POST' });
    } catch {
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
      }
    }
  },
  logoutAll: async (): Promise<void> => {
    try {
      await fetchAPI('/logout-all', { method: 'POST' });
    } catch {
    } finally {
      if (typeof window !== 'undefined') {
        localStorage.removeItem('token');
      }
    }
  },
  student: {
    getDashboardStats: async () => {
      try {
        const res = await fetchAPI('/student/dashboard');
        const payload = res as any;
        if (payload && typeof payload === 'object') {
          return {
            data: {
              total_exams_taken: payload.total_exams_taken || 0,
              average_score: payload.average_score || 0,
              time_spent: payload.time_spent || "0h",
              current_rank: payload.current_rank || "-"
            }
          };
        }
      } catch (e) {
      }
      return { data: { total_exams_taken: 0, average_score: 0, time_spent: "0h", current_rank: "-" } };
    },
    getExams: async () => {
      try {
        const res = await fetchAPI<any>('/exams');
        let rawExams: any[] = Array.isArray(res) ? res : (res.exams || res.data || []);
        const mappedExams = rawExams.map((exam) => {
          const e = exam as Record<string, unknown>;
          const questionCount = Number(e.total_questions_count || e.question_count || e.questions_count || 0);
          return {
            id: Number(e.id) || 0,
            exam_title: String(e.exam_title || `Exam #${e.id}`),
            name: String(e.exam_title || `Exam #${e.id}`),
            total_time: Number(e.total_time) || 60,
            duration: Number(e.total_time) || 60,
            category: e.category as any,
            question_count: questionCount,
            totalQuestions: questionCount,
            exam_type: String(e.exam_type || 'General'),
            hasGamingMode: true,
            isPremium: false,
          } as any;
        });
        return { data: mappedExams };
      } catch (e) {
        return { data: [] };
      }
    },
    getExamsByCategory: async (slug: string, page: number = 1) => {
      try {
        const res = await fetchAPI<any>(`/exams/public/category/${encodeURIComponent(slug)}?page=${page}`, {}, API_BASE_URL);
        let rawExams = res.exams || res.data || res || [];
        const mappedExams = (Array.isArray(rawExams) ? rawExams : []).map((e: any) => {
          const questionCount = Number(e.total_questions_count || e.question_count || e.questions_count || 0);
          return {
            id: Number(e.id) || 0,
            name: String(e.exam_title || e.name || `Exam #${e.id}`),
            duration: Number(e.total_time || e.duration) || 60,
            totalQuestions: questionCount,
            category: slug,
            isPremium: Boolean(e.is_premium)
          } as any;
        });
        return { data: mappedExams, pagination: res.pagination || null };
      } catch (e) {
        return { data: [], pagination: null };
      }
    },
    getExam: async (id: string) => {
      try {
        let res;
        try {
          res = await fetchAPI<any>(`/exams/${id}`);
        } catch {
          res = await fetchAPI<any>(`/exams/public/${id}`, {}, API_BASE_URL);
        }
        const exam = res.data || res.exam || res;
        if (exam) {
          const questionCount = Number(exam.total_questions_count || exam.question_count || exam.questions_count || 0);
          return {
            data: {
              id: Number(exam.id) || 0,
              name: String(exam.exam_title || exam.name || `Exam #${exam.id}`),
              duration: Number(exam.total_time || exam.duration) || 60,
              totalQuestions: questionCount,
              category: typeof exam.category === 'object' ? exam.category.name : exam.category,
              isPremium: Boolean(exam.is_premium),
              passMark: Number(exam.pass_mark) || null,
              hasGamingMode: true
            } as any
          };
        }
        return { data: null, error: "Not found" };
      } catch (e: any) {
        return { data: null, error: e.message, require_premium: e.require_premium };
      }
    },
    checkPracticeAnswer: async (
      questionId: string | number,
      selectedAnswer: string,
      opts: { signal?: AbortSignal } = {},
    ): Promise<unknown> =>
      fetchAPI(`/questions/${questionId}/submit-answer`, {
        method: 'POST',
        body: JSON.stringify({ selectedAnswer: String(selectedAnswer).slice(0, 500) }),
        ...(opts.signal ? { signal: opts.signal } : {}),
      }),
    getExamQuestions: async (id: string) => {
      try {
        const res = await fetchAPI<any>(`/exams/${id}/questions`);
        const rawQuestions = res?.data?.questions || res?.questions || res?.data || [];
        if (Array.isArray(rawQuestions) && rawQuestions.length > 0) {
          const mappedQuestions = rawQuestions.map((qItem: any, index: number) => {
            const q = qItem.question || qItem;
            const rawOptions = q.options || qItem.options || [];
            // SECURITY: Student-facing endpoint NEVER returns answer keys.
            // The backend strips is_correct, answer, and explanation for non-admin users.
            // We ONLY expose question text, options (text only), and metadata.
              return {
                id: Number(q.id || qItem.question_id || qItem.id || index),
                examId: String(id),
                type: q.question_type || 'multiple-choice',
                question: q.question_text || q.question || q.stem_text || 'No question text provided',
                stem_text: q.question_text || q.question || q.stem_text || 'No question text provided',
                instructions: Array.isArray(q.instructions) ? q.instructions : [],
                passage: q.passage ?? null,
                options: Array.isArray(rawOptions) ? rawOptions.map((opt: any) => opt.option_text || opt.text || opt) : [],
                optionIds: Array.isArray(rawOptions) ? rawOptions.map((opt: any) => opt?.id ? Number(opt.id) : undefined) : [],
                courseName: q.course?.name || q.course_name || q.course?.course_name || q.course_title || (q.course_id ? `Course ${q.course_id}` : undefined),
                topicName: q.topic?.topic_name || q.topic_name || undefined,
                difficulty: q.difficulty_level || q.difficulty || q.difficulty_name || undefined,
                bloomLevel: q.bloom_level?.name || q.bloom_level_name || q.bloom_level || q.cognitive_level || undefined,
                points: Number(qItem.points || q.points) || 1,
              };
          });
          return { data: mappedQuestions };
        }
        return { data: [] };
      } catch (e: any) {
        // Preserve the backend's access code/status so Study Mode can show the
        // real reason (department, entitlement, or temporary server failure)
        // instead of silently treating a denied request as an empty exam.
        return {
          data: [],
          error: e?.message || 'Could not load exam questions.',
          status: e?.status,
          code: e?.code || e?.data?.error_code || e?.data?.code,
          details: e?.data,
        };
      }
    },
    updateProfile: async (data: UpdateProfileData) => {
      try {
        const res = await fetchAPI<any>('/profile', { method: 'PUT', body: JSON.stringify(data) });
        const userData = res.user || res.data?.user || res;
        Object.assign(currentUser, userData);
        return { data: userData };
      } catch (error) {
        throw error;
      }
    },
    getProfile: async () => {
      try {
        const res = await fetchAPI<any>('/profile');
        const userData = res.user || res.data?.user || res;
        return { data: userData };
      } catch {
        return { data: currentUser };
      }
    },
    submitFeedback: async (feedback: FeedbackData) => {
      try {
        const res = await fetchAPI('/feedback', { method: 'POST', body: JSON.stringify(feedback) });
        return { data: res, success: true };
      } catch (e: any) {
        return { success: false, error: e.message };
      }
    },
    getUserFeedback: async (userId: string | number) => {
      try {
        const res = await fetchAPI(`/feedback/user/${userId}`);
        return { data: res };
      } catch {
        return { data: [] };
      }
    },
    getExamAttempts: async () => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      if (!token) return { data: [] };
      try {
        const res = await fetchAPI<any>('/student/exam-attempts');
        return { data: res.data || res || [] };
      } catch (err: any) {
        if (err?.status === 403 || err?.status === 404) {
          try {
            const fallback = await fetchAPI<any>('/exam-attempts');
            return { data: fallback.data || fallback || [] };
          } catch {
            return { data: [] };
          }
        }
        return { data: [] };
      }
    },
    submitAnswers: async (attemptId: string | number, answers: unknown) => {
      try {
        const res = await fetchAPI('/student/answers/submit', {
          method: 'POST',
          body: JSON.stringify({ attempt_id: attemptId, answers })
        });
        return { data: res, success: true };
      } catch (e) {
        return { success: false, error: e };
      }
    },
    // `mode` may be a plain mode name ('gaming') or a full body object
    // ({ exam_id, mode }) — callers of both shapes exist; normalize here so
    // the endpoint always receives the fields its validator requires.
    startExamAttempt: async (id: string | number, mode: string | Record<string, unknown> = 'practice') => {
      try {
        // POST /exams/{id}/start does not exist (405) — the student start
        // endpoint is /student/exams/{id}/start, which also carries the
        // department + entitlement middleware, so a rejected start returns the
        // exact error_code instead of a dead generic error page.
        const body = typeof mode === 'string'
          ? { exam_id: Number(id), mode }
          : { exam_id: Number(id), mode: 'practice', ...mode };
        const res = await fetchAPI<any>(`/student/exams/${id}/start`, {
          method: 'POST',
          body: JSON.stringify(body),
        });
        // Callers read `.attempt` — normalize the resource / wrapper shapes.
        const nested = res?.data ?? res;
        const attempt = res?.attempt ?? nested?.attempt ?? (nested?.id ? nested : null);
        return { success: true, attempt, data: attempt ?? nested, raw: res } as any;
      } catch (e: any) {
        // Keep the failure reason (code/status/message) so screens can show
        // "another department" / upgrade instead of "Failed to start exam".
        return { success: false, error: e, code: e?.code, status: e?.status, message: e?.message };
      }
    },
    finishExamAttempt: async (attemptId: string | number) => {
      try {
        const res = await fetchAPI<any>(`/exams/attempt/${attemptId}/submit`, { method: 'POST' });
        return { data: res.data || res, success: true };
      } catch (e) {
        return { success: false, error: e };
      }
    },
    getActivities: async () => {
      try {
        const res = await fetchAPI<any>('/student/activities');
        return { data: res.data || res || [] };
      } catch {
        return { data: [] };
      }
    },
    getExamPreferences: async () => {
      try {
        const res = await fetchAPI<any>('/student/exam-preferences');
        return { data: res.data || res || [] };
      } catch {
        return { data: [] };
      }
    },
    getScholarshipPreferences: async () => {
      try {
        const res = await fetchAPI<any>('/student/scholarship-preferences');
        return { data: res.data || res || [] };
      } catch {
        return { data: [] };
      }
    },
    getCategoryStats: async (categories: string[]) => {
      return { data: { exams: 0, gamingQuestions: 0 } };
    },
    getExamModes: async (id: string) => {
      try {
        const res = await fetchAPI<any>(`/exams/${id}/modes`);
        return { data: res.data || res.modes || ['study', 'test', 'gaming'] };
      } catch {
        return { data: ['study', 'test', 'gaming'] };
      }
    },
  }
};
// ============================================================================
// INDEX PAGE API - Comprehensive Data Fetching
// ============================================================================
interface IndexAPI {
  getIndexData: () => Promise<{
    categories: unknown[];
    exams: unknown[];
    posts: unknown[];
    scholarships: unknown[];
    testimonials: unknown[];
    departments: unknown[];
  }>;
  getPublicExams: (page?: number, category?: string | null) => Promise<{ data: unknown[], pagination?: any }>;
  getFeaturedPosts: (limit?: number) => Promise<{ data: unknown[] }>;
  getScholarships: (limit?: number) => Promise<{ data: unknown[] }>;
  getTestimonials: (limit?: number) => Promise<{ data: unknown[] }>;
  getDepartments: (params?: {
    page?: number;
    per_page?: number;
    q?: string;
    exam_category_id?: number | string | null;
    has_materials?: boolean;
    has_exams?: boolean;
  }) => Promise<{ data: unknown[]; pagination?: any }>;
  getDepartmentExams: (id: number | string) => Promise<{ department: any; exams: any[] }>;
  getDepartment: (id: number | string) => Promise<{ data: any }>;
  getDashboardStats: () => Promise<{ data: Record<string, unknown> }>;
}
export const indexAPI: IndexAPI = {
  getIndexData: async () => {
    try {
      const res = await fetch("/api/homepage", { cache: "no-store" });
      if (res.ok) {
        const bundle = await res.json();
        return {
          categories: bundle.categories ?? [],
          exams: bundle.exams ?? [],
          posts: bundle.posts ?? [],
          scholarships: bundle.scholarships ?? [],
          testimonials: bundle.testimonials ?? [],
          departments: bundle.departments ?? [],
          stats: bundle.stats,
        };
      }
    } catch {
      /* fall through to direct API */
    }
    try {
      const [categoriesRes, examsRes, postsRes, scholarshipsRes, testimonialsRes, departmentsRes] =
        await Promise.allSettled([
          fetchAPI<any>("/exam-categories/statistics").catch(() => fetchAPI<any>("/exam-categories")),
          fetchAPI("/exams/public", {}, API_BASE_URL),
          fetchAPI("/posts?featured=true&per_page=6"),
          fetchAPI("/scholarships?status=active&per_page=6"),
          fetchAPI("/v1/testimonials/published?per_page=3"),
          fetchAPI<any>("/dept-list").then((r) => {
            const d = (r as { data?: unknown }).data ?? r;
            return { data: Array.isArray(d) ? d : [] };
          }),
        ]);
      const { buildIndexData } = await import("./indexData");
      return buildIndexData({
        categories:
          categoriesRes.status === "fulfilled" ? (categoriesRes.value as { data?: unknown[] }).data : [],
        exams:
          examsRes.status === "fulfilled"
            ? (examsRes.value as { data?: unknown[]; exams?: unknown[] }).data ??
            (examsRes.value as { exams?: unknown[] }).exams
            : [],
        posts: postsRes.status === "fulfilled" ? (postsRes.value as { data?: unknown[] }).data : [],
        scholarships:
          scholarshipsRes.status === "fulfilled"
            ? (scholarshipsRes.value as { data?: unknown[] }).data
            : [],
        testimonials:
          testimonialsRes.status === "fulfilled"
            ? (testimonialsRes.value as { data?: unknown[] }).data
            : [],
        departments:
          departmentsRes.status === "fulfilled"
            ? (departmentsRes.value as { data?: unknown[] }).data
            : [],
      });
    } catch {
      const { EMPTY_INDEX } = await import("./indexData");
      return EMPTY_INDEX;
    }
  },
  getPublicExams: async (page = 1, category: string | number | null = null) => {
    try {
      let endpoint = '/exams/public';
      if (category) {
        endpoint = `/exams/public/category/${category}`;
      }
      if (page > 1) {
        endpoint += `?page=${page}`;
      }
      const res = await fetchAPI<any>(endpoint, {}, API_BASE_URL);
      // Try multiple possible data structures
      let dataRaw = res.data || res.exams || res;
      // If dataRaw is an object with pagination, extract the array
      if (dataRaw && typeof dataRaw === 'object' && !Array.isArray(dataRaw)) {
        if (dataRaw.data) dataRaw = dataRaw.data;
        else if (dataRaw.exams) dataRaw = dataRaw.exams;
        else if (dataRaw.items) dataRaw = dataRaw.items;
      }
      const data = (Array.isArray(dataRaw) ? dataRaw : []).map((e: any) => {
        const count = Number(e.total_questions_count || e.questions_count || e.question_count || e.total_questions || (Array.isArray(e.questions) ? e.questions.length : 0) || 0);
        return {
          ...e,
          totalQuestions: count,
          name: e.name || e.exam_title || e.title,
          duration: e.duration || e.time_limit || 60
        };
      });
      return { data, pagination: res.pagination || null };
    } catch (error) {
      return { data: [], pagination: null };
    }
  },
  getFeaturedPosts: async (limit = 6) => {
    try {
      const res = await fetchAPI<any>(`/posts?featured=true&per_page=${limit}`);
      return { data: res.data || [] };
    } catch {
      return { data: [] };
    }
  },
  getScholarships: async (limit = 6) => {
    try {
      const res = await fetchAPI<any>(`/scholarships?status=active&per_page=${limit}`);
      return { data: res.data || [] };
    } catch {
      return { data: [] };
    }
  },
  getTestimonials: async (limit = 3) => {
    try {
      const res = await fetchAPI<any>(`/v1/testimonials/published?per_page=${limit}`);
      return { data: Array.isArray(res) ? res : (res.data || []) };
    } catch {
      return { data: [] };
    }
  },
  getDepartments: async (params?: {
    page?: number;
    per_page?: number;
    q?: string;
    exam_category_id?: number | string | null;
    has_materials?: boolean;
    has_exams?: boolean;
  }) => {
    try {
      // Use local proxy (no auth required) — falls back to direct backend call.
      // The proxy slices server-side: only one page of departments reaches the browser.
      const qs = new URLSearchParams();
      if (params?.page && params.page > 1) qs.set('page', String(params.page));
      if (params?.per_page) qs.set('per_page', String(params.per_page));
      if (params?.q) qs.set('q', params.q);
      if (params?.exam_category_id != null) qs.set('exam_category_id', String(params.exam_category_id));
      if (params?.has_materials) qs.set('has_materials', '1');
      if (params?.has_exams) qs.set('has_exams', '1');
      const query = qs.toString();

      const res = await fetch(`/api/departments${query ? `?${query}` : ''}`);
      if (res.ok) {
        const json = await res.json();
        return { data: json.data || [], pagination: json.pagination || null };
      }
      const res2 = await fetchAPI<any>('/departments');
      return { data: res2.data || [], pagination: null };
    } catch {
      return { data: [], pagination: null };
    }
  },
  getDepartment: async (id: number | string) => {
    try {
      const res = await fetch(`/api/departments?id=${id}`);
      if (res.ok) {
        const json = await res.json();
        return { data: json.data || null };
      }
      const res2 = await fetchAPI<any>(`/departments/${id}`);
      return { data: res2.data || res2 || null };
    } catch {
      return { data: null };
    }
  },
  getDepartmentExams: async (id: number | string) => {
    try {
      let dept: any = null;
      const res = await fetch(`/api/departments?id=${id}`);
      if (res.ok) {
        const json = await res.json();
        dept = json.data || json;
      } else {
        try {
          const res2 = await fetchAPI<any>(`/departments/${id}`);
          dept = res2.data || res2;
        } catch { /* auth endpoint may fail for guests */ }
      }
      let exams = dept?.exams || [];
      // If proxy returned no exams, try authenticated endpoint (may include exams)
      if (!exams.length && dept) {
        try {
          const authRes = await fetchAPI<any>(`/departments/${id}`);
          const authDept = authRes.data || authRes;
          if (authDept?.exams?.length) {
            exams = authDept.exams;
            dept = authDept;
          }
        } catch { /* auth endpoint may fail for guests */ }
      }
      // Fallback: some categories attach exams at the CATEGORY level only (e.g.
      // freshman course exams seeded without a department_id), so departments in
      // that category legitimately have an empty `exams` relation. When this
      // department has no direct exams but does belong to an exam category,
      // serve that category's public exam pool — filtered to this department —
      // instead of an empty page. The dept_id param keeps the server response
      // scoped, and the client-side filter guards against backends that ignore
      // it (without it, other departments' exams leak onto this page and
      // pollute the year tabs with foreign labels).
      if (!exams.length && dept) {
        const categoryId = dept.exam_category_id ?? dept.exam_category?.id ?? dept.category_id;
        if (categoryId != null) {
          try {
            const catRes = await fetchAPI<any>(`/exams/public/category/${categoryId}?per_page=100&dept_id=${encodeURIComponent(String(id))}`, {}, API_BASE_URL);
            const catExams = (Array.isArray(catRes?.data) ? catRes.data : []).filter((e: any) => {
              const examDeptId = e.department?.id ?? e.department_id;
              return String(examDeptId ?? '') === String(id);
            });
            if (catExams.length) {
              exams = catExams;
            }
          } catch { /* category endpoint unavailable; fall through to allexams scan */ }
        }
      }
      // Fallback: fetch from the public allexams endpoint (paginated, 50/page) and filter by
      // department id. This also reconstructs dept metadata when dept itself is null
      // (e.g. department not present in dept-list but has exams in allexams).
      if (!exams.length) {
        try {
          // Fetch first 4 pages in parallel (covers 200 exams which is most of the catalog)
          const pageResults = await Promise.all(
            [1, 2, 3, 4].map((page) =>
              fetchAPI<any>(`/allexams?page=${page}`).catch(() => null)
            )
          );
          const allExams: any[] = [];
          for (const pageRes of pageResults) {
            if (!pageRes) continue;
            const pageData = pageRes?.data ?? (Array.isArray(pageRes) ? pageRes : []);
            if (Array.isArray(pageData)) allExams.push(...pageData);
          }
          const filtered = allExams.filter((e: any) => {
            const examDeptId = e.department?.id ?? e.department_id;
            return String(examDeptId) === String(id);
          });
          if (filtered.length) {
            exams = filtered;
            // Reconstruct dept from exam data when the proxy couldn't find it
            if (!dept) {
              const embeddedDept = filtered[0]?.department;
              dept = embeddedDept
                ? { id: embeddedDept.id, name: embeddedDept.name, ...embeddedDept }
                : { id: Number(id), name: `Department ${id}` };
            }
          }
        } catch { /* ignore fallback failure */ }
      }
      return {
        department: dept || null,
        exams: (exams || []).map((e: any) => ({
          ...e,
          totalQuestions: Number(e.questions_count || e.question_count || e.total_questions || 0),
        }))
      };
    } catch {
      return { department: null, exams: [] };
    }
  },
  getDashboardStats: async () => {
    try {
      const res = await fetchAPI<any>('/general/info');
      return { data: res.data || {} };
    } catch {
      return { data: {} };
    }
  }
};
// ============================================================================
// LEADERBOARD API
// ============================================================================
export const leaderboardAPI = {
  getTop: async () => {
    try {
      const res = await fetchAPI<any>('/leaderboard/all-time');
      const list = Array.isArray(res) ? res : (res.data || res.leaderboard || []);
      const mappedData = list.map((item: any, index: number) => ({
        id: item.id ? String(item.id) : `user-${index}`,
        rank: Number(item.rank || (index + 1)),
        name: String(item.user?.name || item.name || item.student?.name || 'Unknown User'),
        points: Number(item.score || item.points || item.total_score || 0),
        badge: index === 0 ? '🏆' : index === 1 ? '🥈' : index === 2 ? '🥉' : '⭐'
      }));
      return { data: mappedData };
    } catch {
      return { data: [] };
    }
  },
  getAllTime: async (): Promise<{ data: LeaderboardEntry[] }> => fetchAPI('/leaderboard/all-time'),
  getDaily: async (): Promise<{ data: LeaderboardEntry[] }> => fetchAPI('/leaderboard/daily'),
  getWeekly: async (): Promise<{ data: LeaderboardEntry[] }> => fetchAPI('/leaderboard/weekly'),
  getMonthly: async (): Promise<{ data: LeaderboardEntry[] }> => fetchAPI('/leaderboard/monthly'),
  getOverall: async () => fetchAPI('/leaderboard'),
  getUserPositions: (userId: number | string) => fetchAPI(`/leaderboard/user/${userId}`),
};
// ============================================================================
// EXAM API (Public)
// ============================================================================
/**
 * Per-tab session cache for successful question payloads.
 *
 * The backend throttles question endpoints aggressively (exam-content:
 * 10/min per user on v1, 10/min per IP on the public mirror), so rapid
 * study/test/back navigation tripped "Too Many Attempts." within a minute
 * of perfectly normal use. Only NON-EMPTY successful payloads are cached —
 * failures and empty responses must stay retryable.
 */
const QUESTION_CACHE_TTL_MS = 30 * 60 * 1000;
const questionCacheKey = (id: number | string, mode?: string) => `ofijan:examq:${id}:${mode || ''}`;

/** True when any question in the payload carries a study answer key. */
function payloadHasAnswerKey(payload: unknown): boolean {
  const questions = extractQuestionsArray(payload);
  if (!Array.isArray(questions)) return false;
  return questions.some((item: any) => {
    const q = item?.question && typeof item.question === 'object' ? item.question : item;
    if (typeof q?.explanation === 'string' && q.explanation.trim()) return true;
    if (q?.answer !== undefined && q?.answer !== null && String(q.answer).trim() !== '') return true;
    const opts = q?.options ?? item?.options;
    return Array.isArray(opts) && opts.some((opt: any) =>
      opt && typeof opt === 'object' &&
      (opt.is_correct === true || opt.is_correct === 1 || opt.is_correct === '1' || String(opt.is_correct).toLowerCase() === 'true')
    );
  });
}

function readCachedQuestions(id: number | string, mode?: string): unknown | null {
  if (typeof window === 'undefined') return null;
  const key = questionCacheKey(id, mode);
  try {
    const raw = sessionStorage.getItem(key);
    if (!raw) return null;
    const entry = JSON.parse(raw);
    if (!entry?.t || Date.now() - entry.t > QUESTION_CACHE_TTL_MS) {
      sessionStorage.removeItem(key);
      return null;
    }
    // A keyless study payload (cached before a study attempt existed) must
    // not hide the answer key once the student opens study mode.
    if (mode === 'study' && !payloadHasAnswerKey(entry.p)) {
      sessionStorage.removeItem(key);
      return null;
    }
    return entry.p ?? null;
  } catch {
    return null;
  }
}

function writeCachedQuestions(id: number | string, mode: string | undefined, payload: unknown): void {
  if (typeof window === 'undefined') return;
  const questions = extractQuestionsArray(payload);
  if (!Array.isArray(questions) || questions.length === 0) return;
  try {
    sessionStorage.setItem(questionCacheKey(id, mode), JSON.stringify({ t: Date.now(), p: payload }));
  } catch {
    // Quota/serialization issues — the cache is strictly best-effort.
  }
}

export const examAPI = {
  listPublic: async (page = 1): Promise<PaginatedResponse<Exam>> => fetchAPI(`/exams/public?page=${page}`, {}, API_BASE_URL),
  getByCategory: async (categoryId: number | string, page = 1): Promise<PaginatedResponse<Exam>> => {
    try {
      return await fetchAPI(`/exams/public/category/${categoryId}?page=${page}`, {}, API_BASE_URL);
    } catch (e: any) {
      if (e.message?.toLowerCase().includes('not found') || e.status === 404) {
        return { data: [], pagination: null } as unknown as PaginatedResponse<Exam>;
      }
      throw e;
    }
  },
  getById: async (id: number | string): Promise<{ exam: Exam }> => {
    const res = await fetchAPI<any>(`/exams/public/${id}`, {}, API_BASE_URL);
    const exam = res.data || res.exam || res;
    return { exam: exam as Exam };
  },
  getQuestions: async (id: number | string, mode?: string): Promise<ExamWithQuestions> => {
    // Session cache — the backend rate-limits question fetches hard
    // (exam-content: 10/min per user, public mirror: 10/min per IP), and
    // revisiting an exam (study ↔ test, back-navigation, retries) used to
    // re-fetch from scratch until "Too Many Attempts." appeared. Successful
    // payloads are reused for the session so repeat opens cost zero requests.
    const cached = readCachedQuestions(id, mode);
    if (cached) return cached as ExamWithQuestions;

    // Priority 1 — v1 authenticated endpoint (answer keys stripped server-side).
    // 403 must PROPAGATE (premium/entitlement gate); everything else falls through.
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (token) {
      try {
        const payload = await fetchAPI<any>(`/exams/${id}/questions`);
        writeCachedQuestions(id, mode, payload);
        return payload;
      } catch (e: any) {
        if (e?.status === 403) throw e;
        // 401 / 404 / 429 / network → keep trying the fallbacks below.
      }
    }

    // Priority 2 — unversioned /api/exams/{id}/questions.
    // This endpoint is accessible without auth and returns the full question list
    // without rate-limiting. It does NOT carry limit_info so guests still get
    // the full set, but it always succeeds even when the public mirror is rate-limited.
    try {
      const res = await fetchAPI<any>(`/exams/${id}/questions`, {}, API_BASE_URL);
      // The unversioned endpoint returns { id, exam_title, ..., questions: [...] }.
      // Normalise into the same envelope as the public mirror so callers can
      // use the same extraction logic.
      if (res && (Array.isArray(res.questions) || Array.isArray(res.data?.questions))) {
        writeCachedQuestions(id, mode, res);
        return res;
      }
    } catch {
      // Fall through to the public mirror.
    }

    // Priority 3 — public mirror (carries limit_info for guest preview limits).
    // Rate-limited to ~3 req/min per IP, so retry once after a short delay on 429.
    const publicUrl = mode ? `/exams/public/${id}/questions?mode=${mode}` : `/exams/public/${id}/questions`;
    try {
      const res = await fetchAPI<any>(publicUrl, {}, API_BASE_URL);
      const payload = res.data || res;
      writeCachedQuestions(id, mode, payload);
      return payload;
    } catch (e: any) {
      if (e?.status === 429) {
        // Back off for 1 second then retry once.
        await new Promise<void>((resolve) => setTimeout(resolve, 1000));
        const res = await fetchAPI<any>(publicUrl, {}, API_BASE_URL);
        const payload = res.data || res;
        writeCachedQuestions(id, mode, payload);
        return payload;
      }
      throw e;
    }
  },
};
// ============================================================================
// EXAM ATTEMPT API (Authenticated)
// ============================================================================
interface AttemptAPI {
  start: (examId: number | string, data?: StartAttemptRequest) => Promise<StartAttemptResponse>;
  getAttempt: (attemptId: number | string) => Promise<ExamAttempt>;
  submitAnswer: (data: SubmitAnswerRequest) => Promise<SubmitAnswerResponse>;
  submitExam: (attemptId: number | string, data: SubmitExamRequest) => Promise<SubmitExamResponse>;
  getMyAttempts: () => Promise<{ data: ExamAttempt[] }>;
}

export const attemptAPI: AttemptAPI = {
  start: async (examId: number | string, data?: StartAttemptRequest): Promise<StartAttemptResponse> => fetchAPI(`/exams/public/${examId}/start`, { method: 'POST', body: JSON.stringify(data || {}) }),
  getAttempt: async (attemptId: number | string): Promise<ExamAttempt> => {
    // GET /exam-attempts/{id} is the registered backend route (roles:admin,student,teacher)
    // and returns { data, recommended_short_notes } for completed attempts.
    // (The old /student/exams/attempts/{id} path has no backend route — it returned
    // the SPA HTML fallback, silently killing short-note recommendations.)
    return fetchAPI(`/exam-attempts/${attemptId}`);
  },
  submitAnswer: async (data: SubmitAnswerRequest): Promise<SubmitAnswerResponse> => fetchAPI(`/student/exams/attempts/${data.attempt_id}/answer`, { method: 'POST', body: JSON.stringify(data) }),
  submitExam: async (attemptId: number | string, data: SubmitExamRequest): Promise<SubmitExamResponse> => fetchAPI(`/exams/public/attempt/${attemptId}/submit`, { method: 'POST', body: JSON.stringify(data) }),
  getMyAttempts: async (): Promise<{ data: ExamAttempt[] }> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    if (!token) return { data: [] };
    try {
      return await fetchAPI('/student/exam-attempts');
    } catch (err: any) {
      if (err?.status === 401 || err?.status === 403 || err?.status === 404) {
        try {
          return await fetchAPI('/exam-attempts');
        } catch {
          return { data: [] };
        }
      }
      return { data: [] };
    }
  }
};
// ============================================================================
// STUDENT DASHBOARD API
// ============================================================================
export const studentAPI = {
  getDashboard: async (): Promise<{ stats: DashboardStats; recent_attempts?: ExamAttempt[] }> => fetchAPI('/student/dashboard'),
  getFullDashboard: async (): Promise<any> => {
    try {
      const res = await fetchAPI<any>('/student/dashboard');
      return {
        user: res.user || { id: 1, name: 'Demo Student', email: 'student@ofijan.com', role: 'student' },
        stats: {
          total_exams_taken: res.total_exams_taken || 0,
          average_score: res.average_score || 0,
          total_time_spent_minutes: res.total_time_spent_minutes || 0,
          current_rank: res.current_rank || 0,
          correct_answers_count: res.correct_answers_count || 0,
          wrong_answers_count: res.wrong_answers_count || 0,
          skipped_answers_count: res.skipped_answers_count || 0,
          accuracy_rate: res.accuracy_rate || 0
        },
        recent_attempts: res.recent_attempts || [],
        recommended_exams: res.recommended_exams || [],
        topic_performance: res.topic_performance || [],
        question_type_analysis: res.question_type_analysis || [],
        activity_summary: res.activity_summary || { last_activity_at: new Date().toISOString() },
        unread_notifications_count: res.unread_notifications_count || 0,
        daily_quiz_available: res.daily_quiz_available || false,
        challenge_questions: res.challenge_questions || [],
        subscription_status: res.subscription_status || { is_active: false, plan_name: 'Free' }
      };
    } catch {
      return {} as any;
    }
  },
  updateExamPreferences: async (data: any): Promise<any> => fetchAPI('/student/exam-preferences', { method: 'POST', body: JSON.stringify(data) }),
  getScholarshipPreferences: async (): Promise<any> => fetchAPI('/student/scholarship-preferences'),
  getActivities: async (): Promise<any> => fetchAPI('/student/activities'),
  getActivitySummary: async (): Promise<any> => fetchAPI('/student/activities/summary'),
  getMyPerformance: async (): Promise<any> => fetchAPI('/student/performance'),
  getTopicPerformance: async (): Promise<any> => fetchAPI('/student/topic-performance'),
  getQuestionTypeAnalysis: async (): Promise<any> => fetchAPI('/student/question-type-analysis'),
  getChallengeQuestions: async (): Promise<any> => fetchAPI('/student/challenge-questions'),
  getCommunityStats: async (): Promise<{ same_department: number; same_university_department: number; other_university_department: number }> => {
    try {
      const res = await fetchAPI<any>('/student/community-stats');
      return res.data || res;
    } catch {
      return { same_department: 0, same_university_department: 0, other_university_department: 0 };
    }
  },
  // Question feedback
  submitQuestionFeedback: async (data: { question_id: number; exam_attempt_id?: number; feedback_type: string; comment?: string }): Promise<any> =>
    fetchAPI('/student/questions/feedback', { method: 'POST', body: JSON.stringify(data) }),
  // Testimonial
  submitTestimonial: async (data: { testimonial: string; rating: number; course_or_exam?: string }): Promise<any> =>
    fetchAPI('/student/testimonials', { method: 'POST', body: JSON.stringify(data) }),
};
// ============================================================================
// TUTORIAL PACKAGE API — department-focused subscription plan.
// Purchase reuses the existing payment flow (initiate → proof → approval).
// ============================================================================
export interface TutorialPackageInfo {
  plan: {
    id: number;
    name: string;
    price: string;
    currency: string;
    duration_days: number;
    description: string | null;
    is_active: boolean;
  };
  eligibility: { has_phone: boolean; has_department: boolean; eligible: boolean; missing: string[] };
  department: { id: number; name: string } | null;
  state: 'active' | 'pending' | 'not_purchased';
  subscription: { id: number; status: string; start_date: string | null; end_date: string | null } | null;
  pending_payment: { id: number; status: string; amount: string } | null;
}

export const tutorialAPI = {
  getPackage: async (): Promise<TutorialPackageInfo> => {
    const res = await fetchAPI<any>('/tutorial-package');
    return ((res as any)?.data ?? res) as TutorialPackageInfo;
  },
  purchase: async (): Promise<{ message?: string; payment?: { id: number; status: string; amount: string }; plan?: { id: number; name: string; price: string } }> => {
    const res = await fetchAPI<any>('/tutorial-package/purchase', { method: 'POST', body: JSON.stringify({}) });
    return ((res as any)?.data ?? res) as any;
  },
  getDepartmentExams: async (page = 1, perPage = 12): Promise<{ department: { id: number; name: string } | null; exams: any[]; total: number; lastPage: number }> => {
    const res = await fetchAPI<any>(`/tutorial-package/department-exams?page=${page}&per_page=${perPage}`);
    const data = (res as any)?.data ?? res ?? {};
    return {
      department: data.department ?? null,
      exams: Array.isArray(data.data) ? data.data : [],
      total: Number(data?.meta?.total ?? data?.total ?? 0),
      lastPage: Number(data?.meta?.last_page ?? 1),
    };
  },
};

// ============================================================================
// PAYMENT & SUBSCRIPTION API
// ============================================================================
export const paymentAPI = {
  getPlans: async (): Promise<{ plans: Plan[] }> => {
    // v1 wraps the list under `data` — normalize to the `{ plans }` shape consumers expect.
    const res = await fetchAPI<any>('/plans');
    const raw = Array.isArray(res)
      ? res
      : (res as any)?.data ?? (res as any)?.plans ?? [];
    return { plans: Array.isArray(raw) ? raw : [] };
  },
  initialize: async (data: PaymentInitiateRequest): Promise<any> => {
    try {
      const res = await fetchAPI<any>('/payments/initialize', { method: 'POST', body: JSON.stringify(data) });
      return { success: true, data: { payment_url: res.authorization_url, reference: res.reference } };
    } catch {
      return { success: false };
    }
  },
  initiate: async (data: PaymentInitiateRequest): Promise<any> => {
    try {
      const res = await fetchAPI<any>('/payments/initiate', { method: 'POST', body: JSON.stringify(data) });
      return { success: true, message: res.message, data: res };
    } catch {
      return { success: false, message: 'Failed to initiate' };
    }
  },
  initiateChapa: async (planId: number): Promise<any> => {
    try {
      const res = await fetchAPI<any>('/payments/chapa/initiate', { method: 'POST', body: JSON.stringify({ plan_id: planId }) });
      return { success: true, data: res.data ?? res };
    } catch (err: any) {
      return {
        success: false,
        status: err?.status,
        message: err?.message || 'Failed to initiate Chapa payment',
        error_code: err?.code,
        // Laravel envelopes failures as { success, message, data }; surface the
        // inner data so callers can read tx_ref / requires_verification.
        data: err?.data?.data ?? err?.data,
      };
    }
  },
  /**
   * Backend route: POST /v1/payments/chapa/verify with the reference in the
   * body (`tx_ref`). The server re-checks the transaction with Chapa and
   * returns `{ status: 'success' | 'pending' | 'failed' | 'refunded' | 'reversed' }`.
   * Verification is what unlocks Premium, so always trust its answer.
   */
  verifyChapa: async (txRef: string): Promise<any> => {
    try {
      const res = await fetchAPI<any>('/payments/chapa/verify', {
        method: 'POST',
        body: JSON.stringify({ tx_ref: txRef }),
      });
      return { success: true, message: res?.message, data: res?.data ?? res };
    } catch (err: any) {
      return {
        success: false,
        status: err?.status,
        message: err?.message || 'Failed to verify Chapa payment',
        error_code: err?.code,
        data: err?.data?.data ?? err?.data,
      };
    }
  },
  verify: async (reference: string): Promise<any> => fetchAPI(`/payments/verify/${reference}`),
  getMySubscription: async (): Promise<any> => fetchAPI('/subscriptions/my'),
  getMyPayments: async (): Promise<any> => {
    // v1 wraps lists under `data` — normalize to the `{ payments: Payment[] }`
    // shape consumers expect (premium/status reads response.payments.find(...)).
    const res = await fetchAPI<any>('/payments/my');
    const payments = (res as any)?.payments ?? (res as any)?.data ?? res;
    const list = Array.isArray(payments)
      ? payments
      : Array.isArray((payments as any)?.data)
        ? (payments as any).data
        : (payments as any)?.payments?.data ?? [];
    return { payments: list };
  },
  getPaymentAccounts: async (): Promise<any> => {
    // v1 wraps lists under `data` — normalize to the `{ accounts }` shape consumers expect.
    const res = await fetchAPI<any>('/payment-accounts');
    const list = Array.isArray(res)
      ? res
      : (res as any)?.data ?? (res as any)?.accounts ?? [];
    return { accounts: Array.isArray(list) ? list : [] };
  },
  submitProof: async (formData: FormData): Promise<any> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = {
      'Accept': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    const response = await fetch(`${BASE_URL}/payment-proofs`, {
      method: 'POST',
      headers,
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Failed to submit payment proof');
    }

    return response.json();
  }
};
// ============================================================================
// SCHOLARSHIP API
// ============================================================================
export const scholarshipAPI = {
  list: async (params?: any): Promise<PaginatedResponse<Scholarship>> => {
    const query = new URLSearchParams(params).toString();
    return fetchAPI(`/scholarships?${query}`);
  }
};
export const scholarshipTypeAPI = {
  list: async (): Promise<{ data: ScholarshipType[] }> => fetchAPI('/scholarship-types')
};
export const scholarshipPreferenceAPI = {
  getMyPreferences: async (): Promise<any> => fetchAPI('/student/scholarship-preferences'),
  getMySummary: async (): Promise<any> => fetchAPI('/student/scholarship-preferences/summary'),
  savePreferences: async (data: any): Promise<any> => fetchAPI('/student/scholarship-preferences', { method: 'POST', body: JSON.stringify(data) })
};
// ============================================================================
// BLOG/POSTS API
// ============================================================================
export const blogAPI = {
  list: async (page = 1, categorySlug?: string): Promise<PaginatedResponse<Post>> => {
    const url = categorySlug ? `/posts?page=${page}&category=${encodeURIComponent(categorySlug)}` : `/posts?page=${page}`;
    const res = await fetchAPI<any>(url);
    return res.data;
  },
  getCategories: async (): Promise<any[]> => {
    try {
      const res = await fetchAPI<any>('/categories?per_page=100');
      return res?.data?.data || res?.data || [];
    } catch {
      return [];
    }
  },
  getFeatured: async (): Promise<Post[]> => {
    const res = await fetchAPI<any>('/posts/featured');
    return res.data || [];
  },
  getBySlug: async (slug: string): Promise<Post | null> => {
    const res = await fetchAPI<any>(`/posts/${slug}`);
    return res.data || null;
  },
  toggleLike: async (postId: number | string): Promise<any> => fetchAPI(`/posts/${postId}/like`, { method: 'POST' }),
  checkLike: async (postId: number | string): Promise<any> => fetchAPI(`/posts/${postId}/like/check`),
  getComments: async (postId: number | string): Promise<any[]> => {
    const res = await fetchAPI<any>(`/posts/${postId}/comments`);
    return res.data?.data || res.data || [];
  },
  addComment: async (postId: number | string, comment: string, parentId?: number): Promise<any> => fetchAPI(`/posts/${postId}/comments`, { method: 'POST', body: JSON.stringify({ comment, parent_id: parentId }) })
};
// ============================================================================
// NOTIFICATIONS API
// ============================================================================
export const notificationAPI = {
  list: async (): Promise<any> => fetchAPI('/notifications'),
  getUnreadCount: async (): Promise<{ count: number }> => fetchAPI('/notifications/unread-count'),
  markAsRead: async (id: number | string): Promise<void> => fetchAPI(`/notifications/${id}/mark-as-read`, { method: 'PUT' }),
  markAllAsRead: async (): Promise<void> => fetchAPI('/notifications/mark-all-as-read', { method: 'PUT' }),
  delete: async (id: number | string): Promise<void> => fetchAPI(`/notifications/${id}`, { method: 'DELETE' })
};
// ============================================================================
// READING SESSION API
// ============================================================================
export const readingSessionAPI = {
  start: async (studyMaterialId: number | string): Promise<any> => {
    const body = JSON.stringify({ study_material_id: Number(studyMaterialId) || studyMaterialId });
    // Try versioned endpoint first (v1)
    try {
      return await fetchAPI('/reading-session/start', { method: 'POST', body });
    } catch (err: any) {
      console.warn('[readingSessionAPI] /reading-session/start (v1) failed:', err?.message || err);
    }
    // Try unversioned endpoint
    try {
      return await fetchAPI('/reading-session/start', { method: 'POST', body }, API_BASE_URL);
    } catch (err: any) {
      console.warn('[readingSessionAPI] /reading-session/start (unversioned) failed:', err?.message || err);
    }
    // Fallback: legacy /study-sessions/start (unversioned)
    try {
      return await fetchAPI(
        '/study-sessions/start',
        {
          method: 'POST',
          body: JSON.stringify({
            session_type: 'note_viewed',
            study_material_id: Number(studyMaterialId) || studyMaterialId,
          }),
        },
        API_BASE_URL
      );
    } catch (err: any) {
      console.error('[readingSessionAPI] all reading-session start endpoints failed:', err?.message || err);
      return null;
    }
  },
  heartbeat: async (sessionId: number | string, elapsedSeconds: number): Promise<any> => {
    try {
      return await fetchAPI(`/reading-session/${sessionId}/heartbeat`, {
        method: 'POST',
        body: JSON.stringify({ elapsed_seconds: elapsedSeconds }),
      });
    } catch (err: any) {
      console.warn('[readingSessionAPI] heartbeat failed:', err?.message || err);
      // Try unversioned
      try {
        return await fetchAPI(`/reading-session/${sessionId}/heartbeat`, {
          method: 'POST',
          body: JSON.stringify({ elapsed_seconds: elapsedSeconds }),
        }, API_BASE_URL);
      } catch {
        return null;
      }
    }
  },
  end: async (sessionId: number | string, progressPercent: number): Promise<any> => {
    try {
      return await fetchAPI(`/reading-session/${sessionId}/end`, {
        method: 'POST',
        body: JSON.stringify({ progress_percent: progressPercent }),
      });
    } catch (err: any) {
      console.warn('[readingSessionAPI] end failed:', err?.message || err);
      // Try unversioned
      try {
        return await fetchAPI(`/reading-session/${sessionId}/end`, {
          method: 'POST',
          body: JSON.stringify({ progress_percent: progressPercent }),
        }, API_BASE_URL);
      } catch {
        return null;
      }
    }
  },
};

// ============================================================================
// ADS API
// ============================================================================
function adViewerHeaders(): Record<string, string> {
  if (typeof window === 'undefined') return {};
  let storage: Storage | null = null;
  try { storage = window.localStorage; } catch { storage = null; }
  return { 'X-Ad-Viewer': getAdViewerId(storage) };
}

export interface ActiveAdsResult {
  data: AdItem[];
  /** Resolved placement key the backend answered for. */
  placement: string | null;
  /** True when the backend decided this viewer sees no ads (e.g. Premium). */
  adFree: boolean;
}

async function sendAdEvent<T>(item: Pick<AdItem, 'id' | 'tracking_token'>, type: AdEventType, placementKey: string, keepalive = false): Promise<T | null> {
  try {
    const res = await fetchAPI<{ data?: T }>(buildTrackPath(item, type), {
      method: 'POST',
      headers: adViewerHeaders(),
      body: JSON.stringify(buildTrackBody(item, placementKey, randomId())),
      keepalive,
    });
    return (res?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

/**
 * Exclusive title sponsor events. Fire and forget: tracking must never block
 * or break the page, and the link opens on its own.
 */
export const titleSponsorAPI = {
  track: async (
    type: 'impression' | 'click',
    body: { tracking_token: string; page_key: string; idempotency_key: string },
  ): Promise<void> => {
    try {
      await fetchAPI(`/title-sponsor/${type}`, {
        method: 'POST',
        headers: adViewerHeaders(),
        body: JSON.stringify(body),
        keepalive: true,
      });
    } catch {
      /* not counted */
    }
  },
};

export const adsAPI = {
  /**
   * Sponsored items for one placement (contract v1). Sends the anonymous
   * viewer id and the sign-in token; never throws (errors read as no ads).
   */
  getActiveAds: async (placementKey: string = 'site_footer_banner', ctx: AdRequestContext = {}): Promise<ActiveAdsResult> => {
    try {
      const res = await fetchAPI<{ data?: unknown; meta?: { placement?: string; ad_free?: boolean } }>(
        buildActiveAdsPath(placementKey, { channel: 'website', ...ctx }),
        { headers: adViewerHeaders() },
      );
      return { data: itemsFromResponse(res), placement: res?.meta?.placement ?? null, adFree: Boolean(res?.meta?.ad_free) };
    } catch {
      return { data: [], placement: null, adFree: false };
    }
  },
  getAll: async (page = 1): Promise<any> => {
    try {
      return await fetchAPI<any>(`/ads?page=${page}`);
    } catch {
      return { data: [], current_page: 1, last_page: 1, total: 0 };
    }
  },
  getById: async (id: number | string): Promise<any> => {
    return await fetchAPI<any>(`/ads/${id}`);
  },
  /** Call only once the item has been >=50% visible for >=1s, once per served item. */
  trackImpression: async (item: Pick<AdItem, 'id' | 'tracking_token'>, placementKey: string): Promise<void> => {
    await sendAdEvent(item, 'impression', placementKey, true);
  },
  /** Records a click; resolves to the backend's destination (or null). */
  trackClick: async (item: Pick<AdItem, 'id' | 'tracking_token'>, placementKey: string): Promise<{ answered: boolean; destination: string | null }> => {
    const data = await sendAdEvent<{ click_recorded?: boolean; destination?: string | null }>(item, 'click', placementKey, true);
    return { answered: data !== null, destination: data?.destination ?? null };
  },
  trackDismiss: async (item: Pick<AdItem, 'id' | 'tracking_token'>, placementKey: string): Promise<void> => {
    await sendAdEvent(item, 'dismiss', placementKey, true);
  },
  getAnalytics: async (params?: { start_date?: string; end_date?: string }): Promise<any> => {
    try {
      const query = params ? '?' + new URLSearchParams(params as any).toString() : '';
      return await fetchAPI<any>(`/ads/analytics${query}`);
    } catch {
      return { data: {} };
    }
  }
};
// ============================================================================
// ADMIN API
// ============================================================================
export const adminAPI = {
  getDashboardStats: async () => fetchAPI('/admin/dashboard')
};
// ============================================================================
// OTHER APIS
// ============================================================================
export const studyMaterialAPI = {
  /**
   * List study materials. Accepts either a page number (legacy) or a filter object:
   * { page?, department_id?, type?, course_id? }. The backend supports these filters.
   */
  list: async (params: number | { page?: number; department_id?: number | string; type?: string; course_id?: number | string } = 1): Promise<any> => {
    const q = new URLSearchParams();
    if (typeof params === 'number') {
      q.set('page', String(params));
    } else {
      if (params.page) q.set('page', String(params.page));
      if (params.department_id != null) q.set('department_id', String(params.department_id));
      if (params.type) q.set('type', params.type);
      if (params.course_id != null) q.set('course_id', String(params.course_id));
    }
    const query = q.toString();
    return fetchAPI(`/study-materials${query ? `?${query}` : ''}`);
  },
  download: async (id: number | string): Promise<Blob> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = { Accept: 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`${BASE_URL}/study-materials/${id}/download`, { headers });
    return res.blob();
  }
};

// ============================================================================
// PROTECTED SHORT NOTE VIEWER API
// ============================================================================
export interface ShortNoteProtectionFlags {
  watermark_enabled: boolean;
  watermark_text: string;
  blur_on_focus_loss: boolean;
  copy_protection: boolean;
  print_disabled: boolean;
  download_disabled: boolean;
  escalation_warn_at: number;
  escalation_lock_at: number;
  viewer_label: string;
}

export interface ShortNoteDetail {
  id: number;
  title: string;
  description?: string | null;
  content?: string | null;
  material_type?: string | null;
  material_url?: string | null;
  file_path?: string | null;
  audience?: string | null;
  course?: { id: number; name: string; code?: string } | null;
  chapter?: { id: number; name: string } | null;
  topic?: { id: number; name: string } | null;
  department_id?: number | string | null;
  department?: { id: number; name: string } | null;
  protection: ShortNoteProtectionFlags | null;
  reading?: { view_count: number; rating: string | number };
}

/** Protected short-note viewer endpoints. Content is auth-gated server-side. */
export const shortNoteAPI = {
  /** Lean list (no content) for discovery/navigation. */
  list: async (params: { page?: number; course_id?: number | string; chapter_id?: number | string; search?: string; per_page?: number } = {}): Promise<{ data: ShortNoteDetail[]; meta?: any }> => {
    const q = new URLSearchParams();
    if (params.page) q.set('page', String(params.page));
    if (params.course_id != null) q.set('course_id', String(params.course_id));
    if (params.chapter_id != null) q.set('chapter_id', String(params.chapter_id));
    if (params.search) q.set('search', params.search);
    if (params.per_page) q.set('per_page', String(params.per_page));
    const query = q.toString();
    const res = await fetchAPI<any>(`/short-notes${query ? `?${query}` : ''}`);
    return { data: res.data || [], meta: res.meta };
  },

  /** Protected detail — auth required; returns sanitized content + protection flags. */
  get: async (id: number | string): Promise<ShortNoteDetail> => {
    try {
      const res = await fetchAPI<any>(`/short-notes/${id}`);
      return (res.data || res) as ShortNoteDetail;
    } catch (err: any) {
      if (err?.status === 404 || err?.status === 500) {
        try {
          const fallback = await fetchAPI<any>(`/study-materials/${id}`);
          return (fallback.data || fallback) as ShortNoteDetail;
        } catch {
          throw err;
        }
      }
      throw err;
    }
  },

  /** Auth-gated PDF stream URL for inline embedding. */
  streamUrl: (id: number | string): string => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return `${BASE_URL}/short-notes/${id}/stream${token ? `?token=${token}` : ''}`;
  },

  /**
   * Fetch protected document blob for inline viewing, with fallback to study-materials download.
   */
  fetchDocumentBlob: async (id: number | string): Promise<{ blob?: Blob; status?: number; error?: string }> => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const headers: Record<string, string> = { Accept: 'application/pdf, application/octet-stream, */*' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // 1. Primary endpoint: /v1/short-notes/{id}/stream
    let firstStatus = 500;
    let firstError = '';
    try {
      const res = await fetch(`${API_BASE_URL}/v1/short-notes/${id}/stream`, { headers });
      firstStatus = res.status;
      if (res.ok) {
        const ct = res.headers.get('content-type') || '';
        if (!ct.includes('text/html')) {
          const blob = await res.blob();
          return { blob, status: 200 };
        }
      }
      try {
        const json = await res.json();
        firstError = json?.message || json?.error || '';
      } catch {
        /* empty */
      }
    } catch (e: any) {
      firstError = e?.message || '';
    }

    // 2. Fallback endpoint: /v1/study-materials/{id}/download
    try {
      const dlRes = await fetch(`${API_BASE_URL}/v1/study-materials/${id}/download`, { headers });
      if (dlRes.ok) {
        const ct = dlRes.headers.get('content-type') || '';
        if (!ct.includes('text/html')) {
          const blob = await dlRes.blob();
          return { blob, status: 200 };
        }
      }
      try {
        const json = await dlRes.json();
        const msg = json?.message || json?.error || '';
        if (msg) firstError = msg;
      } catch {
        /* empty */
      }
      return { status: dlRes.status || firstStatus, error: firstError };
    } catch {
      return { status: firstStatus, error: firstError };
    }
  },

  /** Related questions for "test your understanding" after reading a note. */
  relatedQuestions: async (id: number | string, limit = 10): Promise<any> => {
    const res = await fetchAPI<any>(`/short-notes/${id}/related-questions?limit=${limit}`);
    return res;
  },

  /**
   * Report a client-side protection event (copy attempt, screenshot key,
   * print attempt, escape blur) for the server-side audit trail.
   * Fire-and-forget: failures are swallowed so protection UX never degrades.
   */
  reportProtectionEvent: async (id: number | string, event: string): Promise<void> => {
    try {
      await fetchAPI(`/short-notes/${id}/protection-events`, {
        method: 'POST',
        body: JSON.stringify({ event }),
      });
    } catch {
      /* non-fatal by design */
    }
  },


  /**
   * Re-authenticate a locked note viewer: the student confirms their own
   * account password after repeated protection violations. Server-verified.
   * Returns true when the note was unlocked.
   */
  reauthorize: async (id: number | string, password: string): Promise<boolean> => {
    try {
      await fetchAPI(`/short-notes/${id}/reauthorize`, {
        method: 'POST',
        body: JSON.stringify({ password }),
      });
      return true;
    } catch {
      return false;
    }
  },
};

export const dailyQuizAPI = {
  list: async (): Promise<any> => { return { data: [] }; }
};
export const templateAPI = {
  list: async (page: number = 1): Promise<any> => fetchAPI(`/templates?page=${page}`, {}, API_BASE_URL),
  download: async (id: number | string): Promise<any> => fetchAPI(`/templates/${id}/download`, { method: 'POST' })
};
export const feedbackAPI = {
  submit: async (data: FeedbackData): Promise<any> => fetchAPI('/feedback', { method: 'POST', body: JSON.stringify(data) })
};
// ============================================================================
// DEPARTMENT BLUEPRINT API (Curriculum Roadmap)
// Auth required (student/admin/encoder). V1 endpoints at /api/v1/blueprints/*.
// ============================================================================
import type {
  Blueprint,
} from './apiTypes.ts';

async function fetchWithTimeout<T>(endpoint: string, options: RequestInit = {}, timeoutMs = 10000): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetchAPI<T>(endpoint, { ...options, signal: controller.signal });
    return res;
  } finally {
    clearTimeout(timeoutId);
  }
}

export const blueprintAPI = {
  /** Full roadmap for a department: blueprint → themes → courses → outcomes → chapter/topic/subtopic. */
  getDepartmentTree: async (departmentId: number | string): Promise<{ data: Blueprint[] }> =>
    fetchWithTimeout(`/blueprints/tree/${departmentId}`, {}, 15000),

  /** List all blueprints for a department (id, academic year, themes count). */
  getDepartmentBlueprints: async (departmentId: number | string): Promise<{ data: Blueprint[] }> =>
    fetchWithTimeout(`/blueprints/department/${departmentId}`, {}, 10000),

  /** Get a single blueprint by ID. */
  getBlueprint: async (blueprintId: number | string): Promise<{ data: Blueprint }> =>
    fetchWithTimeout(`/blueprints/${blueprintId}`, {}, 10000),
};

// ============================================================================
// STUDY PLAN API (Multi-stage study plan engine)
// Auth required. Mirrors routes/api/v1/study-plan.php + legacy routes.
// ============================================================================
import type {
  StudyPlan,
  StudyPlanTask,
  StudyPlanDashboard,
  StudyAnalyticsOverview,
  StudyMasteryEntry,
} from './apiTypes.ts';

/** Day-of-week index (Carbon: 0=Sunday … 6=Saturday) → day name. */
const DAY_BY_INDEX = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** Normalize a raw plan object (snake_case/camelCase tolerant). */
function normalizePlan(raw: any): StudyPlan | null {
  if (!raw || typeof raw !== "object") return null;
  const planId = raw.id ?? raw.plan_id;
  if (!planId) return null;

  const rawAvailabilities = Array.isArray(raw.availabilities)
    ? raw.availabilities
    : Array.isArray(raw.availabilities?.data)
      ? raw.availabilities.data
      : [];
  let weeklySchedule: StudyPlan["weekly_schedule"] = raw.weekly_schedule;
  if (!weeklySchedule && rawAvailabilities.length) {
    weeklySchedule = {};
    for (const availability of rawAvailabilities) {
      const dayName = DAY_BY_INDEX[Number(availability.day_of_week)];
      if (dayName) {
        weeklySchedule[dayName] = {
          enabled: true,
          start: availability.start_time || "08:00",
          end: availability.end_time || "18:00",
        };
      }
    }
  }

  const validMinutes = rawAvailabilities
    .map((availability: any) => {
      const [startHour, startMinute] = String(availability.start_time || "").split(":").map(Number);
      const [endHour, endMinute] = String(availability.end_time || "").split(":").map(Number);
      if (![startHour, startMinute, endHour, endMinute].every(Number.isFinite)) return 0;
      return Math.max(0, endHour * 60 + endMinute - (startHour * 60 + startMinute));
    })
    .filter((minutes: number) => minutes > 0);
  const calculatedDailyHours = validMinutes.length
    ? validMinutes.reduce((total: number, minutes: number) => total + minutes, 0) / validMinutes.length / 60
    : undefined;

  const rawTargets = Array.isArray(raw.targets)
    ? raw.targets
    : Array.isArray(raw.targets?.data)
      ? raw.targets.data
      : [];
  const targets = rawTargets
    // Ignore malformed relation entries rather than exposing targets without a stable identifier.
    .filter((target: any) => target && (typeof target.id === "string" || typeof target.id === "number"))
    .map((target: any) => ({
      id: target.id as number | string,
      study_plan_id: target.study_plan_id,
      target_type: target.target_type,
      course_id: target.course_id ?? null,
      chapter_id: target.chapter_id ?? null,
      topic_id: target.topic_id ?? null,
      sub_topic_id: target.sub_topic_id ?? null,
      course: target.course ?? null,
      chapter: target.chapter ?? null,
      topic: target.topic ?? null,
      subTopic: target.subTopic ?? target.sub_topic ?? null,
      created_at: target.created_at,
      updated_at: target.updated_at,
    }));

  const goalType = raw.goal_type || raw.purpose_label || raw.exam_type || undefined;
  const departmentName =
    raw.department_name ??
    (typeof raw.department === "string" ? raw.department : raw.department?.name) ??
    "";
  const selectedCourses: string[] = Array.isArray(raw.selected_courses)
    ? raw.selected_courses.filter(
        (name: unknown): name is string =>
          typeof name === "string" &&
          name.trim().length > 0 &&
          name.trim() !== departmentName + " Core Curriculum",
      )
    : [];
  return {
    id: planId,
    student_id: raw.student_id,
    student_name: raw.student_name,
    student_email: raw.student_email,
    blueprint_id: raw.blueprint_id ?? null,
    department_id: raw.department_id ?? null,
    department_name: departmentName,
    department: departmentName,
    institution: raw.institution,
    university_name: raw.university_name,
    title: raw.title || raw.name || (goalType ? `${goalType} Plan` : "My Study Plan"),
    name: raw.name || raw.title || (goalType ? `${goalType} Plan` : "My Study Plan"),
    description: raw.description,
    purpose: raw.purpose,
    purpose_label: raw.purpose_label,
    goal_type: goalType,
    exam_type: raw.exam_type,
    stream: raw.stream ?? null,
    exam_date: raw.exam_date ?? raw.target_exam_date ?? null,
    target_exam_date: raw.target_exam_date ?? raw.exam_date ?? null,
    start_date: raw.start_date ?? null,
    end_date: raw.end_date ?? null,
    daily_hours: calculatedDailyHours,
    daily_study_goal: raw.daily_study_goal == null ? undefined : Number(raw.daily_study_goal),
    daily_goal_minutes: raw.daily_goal_minutes == null ? undefined : Number(raw.daily_goal_minutes),
    duration_days: raw.exam_date ? raw.duration_days == null ? undefined : Number(raw.duration_days) : undefined,
    target_study_days: raw.exam_date ? raw.target_study_days == null ? undefined : Number(raw.target_study_days) : undefined,
    status: (raw.status || "active") as StudyPlan["status"],
    status_label: raw.status_label,
    progress_percentage: raw.progress_percentage ?? raw.overall_progress ?? raw.progress ?? raw.completion_rate ?? 0,
    overall_progress: raw.overall_progress,
    progress: raw.progress,
    total_tasks: Number(raw.total_tasks ?? raw.tasks_count ?? (Array.isArray(raw.tasks) ? raw.tasks.length : 0) ?? 0),
    completed_tasks: Number(raw.completed_tasks ?? raw.completed_tasks_count ?? 0),
    skipped_tasks: Number(raw.skipped_tasks ?? raw.skipped_tasks_count ?? 0),
    pending_tasks: Number(raw.pending_tasks ?? raw.pending_tasks_count ?? 0),
    missed_tasks: Number(raw.missed_tasks ?? raw.missed_tasks_count ?? 0),
    unscheduled_tasks: Number(raw.unscheduled_tasks ?? raw.unscheduled_tasks_count ?? 0),
    remaining_tasks: raw.remaining_tasks == null ? undefined : Number(raw.remaining_tasks),
    selected_courses: selectedCourses,
    selected_courses_text: raw.selected_courses_text,
    est_completion: raw.exam_date ? raw.est_completion ?? raw.exam_date : null,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    targets,
    availabilities: rawAvailabilities,
    weekly_schedule: weeklySchedule || undefined,
  };
}

/** Normalize a raw task object. */
function normalizeTask(raw: any): StudyPlanTask | null {
  if (!raw || typeof raw !== "object" || !raw.id) return null;
  const startTime = raw.start_time ?? raw.scheduled_time ?? raw.time ?? null;
  const endTime = raw.end_time ?? null;
  const duration = raw.duration_minutes ?? raw.planned_minutes ?? raw.duration ?? null;
  return {
    id: raw.id,
    study_plan_id: raw.study_plan_id ?? raw.studyPlanId ?? null,
    study_plan_target_id: raw.study_plan_target_id ?? null,
    topic_id: raw.topic_id ?? null,
    title: raw.title || raw.name || "Untitled task",
    description: raw.description,
    due_date: raw.due_date ?? raw.scheduled_date ?? null,
    status: (String(raw.status || "pending").toLowerCase() || "pending") as StudyPlanTask["status"],
    scheduled_date: raw.scheduled_date ?? raw.due_date ?? null,
    scheduled_time: startTime && endTime ? `${String(startTime).slice(0, 5)} – ${String(endTime).slice(0, 5)}` : startTime,
    start_time: startTime,
    end_time: endTime,
    time: startTime,
    day: raw.day ?? null,
    category: raw.category ?? raw.task_type ?? null,
    task_type: raw.task_type ?? raw.category ?? null,
    duration_minutes: duration == null ? null : Number(duration),
    planned_minutes: duration == null ? null : Number(duration),
    blueprint_weight: raw.blueprint_weight == null ? null : Number(raw.blueprint_weight),
    exam_id: raw.exam_id ?? null,
    material_id: raw.material_id ?? null,
    order: raw.order ?? raw.order_index ?? raw.sort_order ?? null,
    sort_order: raw.sort_order ?? raw.order ?? null,
    completed_at: raw.completed_at ?? null,
    created_at: raw.created_at,
    updated_at: raw.updated_at,
    target: raw.target ?? null,
    materials: raw.materials,
  };
}

export const studyPlanAPI = {
  /** Student dashboard: backend aggregate (active plans, today/upcoming tasks, notifications). */
  getDashboard: async (): Promise<{ data: StudyPlanDashboard }> => {
    const res = await fetchAPI<any>('/study-plans/dashboard');
    const raw = res.data || res;
    const upcoming = Array.isArray(raw.upcoming_tasks)
      ? raw.upcoming_tasks.map(normalizeTask).filter(Boolean) as StudyPlanTask[]
      : undefined;
    return {
      data: {
        active_study_plans: Number(raw.active_study_plans ?? 0),
        today_tasks: Number(raw.today_tasks ?? 0),
        unscheduled_tasks: Number(raw.unscheduled_tasks ?? 0),
        upcoming_tasks: upcoming,
        unread_notifications: Number(raw.unread_notifications ?? 0),
        plan: normalizePlan(raw.plan || raw.active_plan || raw.study_plan || null),
        active_plan: normalizePlan(raw.active_plan || raw.plan || raw.study_plan || null),
        tasks: upcoming,
        stats: raw.stats || {},
      },
    };
  },
  /** List the current student's plans (GET /study-plans → StudyPlanResource[]). */
  list: async (): Promise<{ data: StudyPlan[] }> => {
    const res = await fetchAPI<any>('/study-plans');
    const list = Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : [];
    return { data: list.map(normalizePlan).filter(Boolean) as StudyPlan[] };
  },
  /** Load one plan with its curriculum target relations and availabilities. */
  get: async (planId: number | string): Promise<{ data: StudyPlan | null }> => {
    const res = await fetchAPI<any>(`/study-plans/${planId}`);
    return { data: normalizePlan(res.data || res.plan || res) };
  },

  /** Create a new study plan (optionally from a study material document). */
  create: async (data?: {
    title?: string;
    /** Backend contract: purpose enum (exit_exam | entrance_exam | final_exam | mid_exam | other). */
    purpose?: string;
    /** Backend contract: exam_date (Y-m-d). */
    exam_date?: string | null;
    /** Backend contract: weekly availability slots (day_of_week 0=Sun … 6=Sat, H:i times). */
    availabilities?: { day_of_week: number; start_time: string; end_time: string }[];
    /** Backend contract: required for entrance_exam (natural | social …). */
    stream?: string;
    target_exam_date?: string;
    department_id?: number | string;
    daily_hours?: number;
    goal_type?: string;
    exam_type?: string;
    blueprint_id?: number | string;
    chapter_name?: string;
    topic_name?: string;
    weekly_schedule?: Record<string, { enabled: boolean; start: string; end: string }>;
  }): Promise<{ data: StudyPlan | null }> => {
    const res = await fetchAPI<any>('/study-plans', {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
    return { data: normalizePlan(res.data || res.plan || res) };
  },
  /** Create a plan generated from an existing study material document. */
  createFromDocument: async (materialId: number | string, data?: Record<string, unknown>): Promise<{ data: StudyPlan | null }> => {
    const res = await fetchAPI<any>(`/study-plans/from-document/${materialId}`, {
      method: 'POST',
      body: JSON.stringify(data || {}),
    });
    return { data: normalizePlan(res.data || res.plan || res) };
  },
  /** (Re)generate the plan's task list. */
  generateTasks: async (planId: number | string): Promise<{ data: StudyPlanTask[] }> => {
    const res = await fetchAPI<any>(`/study-plans/${planId}/generate-tasks`, { method: 'POST' });
    const tasks = res.data?.tasks || res.tasks || (Array.isArray(res.data) ? res.data : Array.isArray(res) ? res : []);
    return { data: tasks.map(normalizeTask).filter(Boolean) as StudyPlanTask[] };
  },
  /** All tasks for a plan, ordered by schedule. */
  /** Fetch every page of the student's tasks. The Laravel resource response
   * may wrap paginator data one or two levels deep depending on serialization. */
  getTasks: async (planId: number | string): Promise<{ data: StudyPlanTask[] }> => {
    const all: StudyPlanTask[] = [];
    let page = 1;
    let lastPage = 1;
    do {
      const res = await fetchAPI<any>(`/study-plans/${planId}/tasks?page=${page}`);
      const root = res?.data;
      const list = Array.isArray(root)
        ? root
        : Array.isArray(root?.data)
          ? root.data
          : Array.isArray(res?.tasks)
            ? res.tasks
            : [];
      all.push(...list.map(normalizeTask).filter(Boolean) as StudyPlanTask[]);
      const meta = root?.meta ?? res?.meta ?? root?.data?.meta ?? {};
      const reportedLastPage = Number(meta.last_page ?? meta.lastPage ?? 1);
      lastPage = Number.isFinite(reportedLastPage) && reportedLastPage > 0 ? reportedLastPage : page;
      page += 1;
    } while (page <= lastPage && page <= 50);
    return { data: all };
  },
  /** Mark a single task complete. */
  completeTask: async (taskId: number | string): Promise<{ data: StudyPlanTask | null }> => {
    const res = await fetchAPI<any>(`/study-plan-tasks/${taskId}/complete`, { method: 'POST' });
    return { data: normalizeTask(res.data || res.task || res) };
  },
  /** Skip a single task. */
  skipTask: async (taskId: number | string): Promise<{ data: StudyPlanTask | null }> => {
    const res = await fetchAPI<any>(`/study-plan-tasks/${taskId}/skip`, { method: 'POST' });
    return { data: normalizeTask(res.data || res.task || res) };
  },
  /** Study materials and usable practice availability for one task. */
  getTaskMaterials: async (taskId: number | string): Promise<{
    data: unknown[];
    content_availability?: {
      usable_materials_count: number;
      approved_practice_questions_count: number;
      learn_available: boolean;
      practice_available: boolean;
    };
  }> => {
    const res = await fetchAPI<any>(`/study-plan-tasks/${taskId}/materials`);
    const list = res.data?.materials || res.materials || (Array.isArray(res.data) ? res.data : []);
    return {
      data: Array.isArray(list) ? list : [],
      content_availability: res.content_availability || res.data?.content_availability,
    };
  },
  /** Generate a topic-scoped quiz for one scheduled study task. */
  generateQuiz: async (taskId: number | string, size: 5 | 10 | 20 = 5): Promise<{
    quiz: { id: number | string; size: number; status: string; task_id: number | string };
    selection?: { bloom_focus?: string | null; bloom_focus_accuracy?: number | null; bloom_focus_questions?: number; note?: string };
    questions: { id: number; question_text: string; question_image?: string | null; question_type?: string; options: { id: number; option_text: string }[] }[];
  }> => {
    const res = await fetchAPI<any>(`/study-plan-tasks/${taskId}/generate-quiz`, {
      method: 'POST',
      body: JSON.stringify({ size }),
    });
    const payload = res.data || res;
    return { quiz: payload.quiz, selection: payload.selection, questions: Array.isArray(payload.questions) ? payload.questions : [] };
  },
  /** Submit exactly one answer for each question delivered in the quiz. */
  submitQuiz: async (quizId: number | string, answers: { question_id: number; selected_option_id: number | null }[]): Promise<{
    score: number;
    total: number;
    percentage: number;
  }> => {
    const res = await fetchAPI<any>(`/study-quizzes/${quizId}/submit`, {
      method: 'POST',
      body: JSON.stringify({ answers }),
    });
    return res.data || res;
  },
  /** Load the reviewed answers and explanations after a completed quiz. */
  getQuizResult: async (quizId: number | string): Promise<any> => {
    const res = await fetchAPI<any>(`/study-quizzes/${quizId}/result`);
    return res.data || res;
  },
  /** Measured topic mastery and blueprint coverage for one plan. */
  getAdaptiveSummary: async (planId: number | string): Promise<any> => {
    const res = await fetchAPI<any>(`/study-plans/${planId}/adaptive-summary`);
    return res.data || res;
  },
  /** Rebuild unfinished sessions using availability and measured weak topics. */
  replan: async (planId: number | string): Promise<any> => {
    const res = await fetchAPI<any>(`/study-plans/${planId}/replan`, { method: 'POST' });
    return res.data || res;
  },
  /** Pause / resume an active plan. */
  setPaused: async (planId: number | string, paused: boolean): Promise<{ data: StudyPlan | null }> => {
    const res = await fetchAPI<any>(`/study-plans/${planId}/${paused ? 'pause' : 'resume'}`, { method: 'POST' });
    return { data: normalizePlan(res.data || res.plan || res) };
  },
  // ── Analytics & gamification ────────────────────────────────────────────
  getAnalyticsOverview: async (): Promise<{ data: StudyAnalyticsOverview }> => {
    // Backend route: GET /study-analytics (StudentAnalyticsController@overview)
    const res = await fetchAPI<any>('/study-analytics');
    return { data: (res.data || res) as StudyAnalyticsOverview };
  },
  getWeeklyActivity: async (): Promise<{ data: StudyAnalyticsOverview['weekly_activity'] }> => {
    // Backend route: GET /study-analytics/weekly (weeklyActivity)
    const res = await fetchAPI<any>('/study-analytics/weekly');
    const list = res.data?.weekly_activity || res.weekly_activity || (Array.isArray(res.data) ? res.data : []);
    return { data: Array.isArray(list) ? list : [] };
  },
  getImprovementTrend: async (): Promise<{ data: StudyAnalyticsOverview['improvement_trend'] }> => {
    // Backend route: GET /study-analytics/trend (improvementTrend)
    const res = await fetchAPI<any>('/study-analytics/trend');
    const list = res.data?.improvement_trend || res.improvement_trend || (Array.isArray(res.data) ? res.data : []);
    return { data: Array.isArray(list) ? list : [] };
  },
  // ── Mastery tracking ────────────────────────────────────────────────────
  getMasteryByCourse: async (): Promise<{ data: StudyMasteryEntry[] }> => {
    const res = await fetchAPI<any>('/study-mastery/by-course');
    const list = res.data?.mastery || res.mastery || (Array.isArray(res.data) ? res.data : []);
    return { data: Array.isArray(list) ? list : [] };
  },
  getMasteryByTopic: async (): Promise<{ data: StudyMasteryEntry[] }> => {
    const res = await fetchAPI<any>('/study-mastery/by-topic');
    const list = res.data?.mastery || res.mastery || (Array.isArray(res.data) ? res.data : []);
    return { data: Array.isArray(list) ? list : [] };
  },
  // ── Adaptive learning ────────────────────────────────────────────────────
  processQuiz: async (quizId: number | string): Promise<{ data: unknown }> => {
    const res = await fetchAPI<any>(`/study-adaptive/process-quiz/${quizId}`, { method: 'POST' });
    return { data: res.data || res };
  },
  startAdaptive: async (questionId: number | string): Promise<{ data: unknown }> => {
    const res = await fetchAPI<any>(`/study-adaptive/start/${questionId}`, { method: 'POST' });
    return { data: res.data || res };
  },
};

// ============================================================================
// LEGACY API CLIENT (Backward Compatibility)
// ============================================================================
export const apiClient = {
  auth: authAPI,
  index: indexAPI,
  student: {
    ...studentAPI,
    ...authAPI.student,
    getExams: async (page?: number) => {
      const res = await examAPI.listPublic(page);
      return { data: res.data || [] };
    },

    getExamQuestions: async (id: string | number) => {
      try {
        const [res, byExamRes] = await Promise.all([
          examAPI.getQuestions(id),
          fetchAPI<any>(`/exams/question/by-exam/${id}`, {}, API_BASE_URL).catch(() => null),
        ]);
        const byExamList = Array.isArray(byExamRes) ? byExamRes : (byExamRes?.data || byExamRes?.questions || []);
        const byExamMap = new Map<number, any>();
        if (Array.isArray(byExamList)) {
          for (const bq of byExamList) {
            if (bq?.id) byExamMap.set(Number(bq.id), bq);
          }
        };
        // The endpoint wraps each item as { id, order_number, points,
        // question: { question_text, question_type, options: [{id,
        // option_text, is_correct?}], answer, explanation } }. Consumers
        // expect a flat shape — unwrap here so pages never have to.
        const rawItems = (res as any).questions || (res as any).data || (Array.isArray(res) ? res : []);
        const questions = (Array.isArray(rawItems) ? rawItems : []).map((item: any, index: number) => {
          const q = item?.question ?? item ?? {};
          const qId = Number(q.id ?? item?.id ?? index);
          const bq = byExamMap.get(qId);
          const rawOptions: any[] = (bq && Array.isArray(bq.options) && bq.options.length > 0)
            ? bq.options
            : (Array.isArray(q.options) ? q.options : []);
          const optionTexts = rawOptions.map((opt: any) =>
            typeof opt === 'object' ? String(opt.option_text ?? opt.text ?? '') : String(opt)
          );
          // Real option ids aligned by index — submission payloads use these
          // instead of array indexes.
          const optionIds = rawOptions.every((opt: any) => opt && typeof opt === 'object' && Number.isFinite(Number(opt.id)))
            ? rawOptions.map((opt: any) => Number(opt.id))
            : undefined;

          // Correct answer as option TEXT (study pages compare against the
          // selected text). Prefer the is_correct flag, then resolve the
          // backend's answer string ("D. Ordinary; Havoc" / "D") to an option.
          let correctAnswer: string | undefined;
          const flagged = rawOptions.find((opt: any) =>
            opt && typeof opt === 'object' &&
            (opt.is_correct === true || opt.is_correct === 1 || opt.is_correct === '1' || String(opt.is_correct).toLowerCase() === 'true')
          );
          if (flagged) {
            correctAnswer = String((flagged as any).option_text ?? (flagged as any).text ?? '');
          } else if (typeof q.answer === 'string' && q.answer) {
            const ans = q.answer.trim();
            const byText = optionTexts.find((t) => t === ans);
            // Require a separator between the label and trailing text (aligned
            // with the shared parseCorrectAnswerIndex): free text like "A cat"
            // must not silently resolve to option A.
            const labelMatch = ans.match(/^\(?([A-Ja-j])\)?(\s*[.):\-]\s*|\s+)(.*)$/);
            const sep = labelMatch ? labelMatch[2] : '';
            const trailing = labelMatch ? (labelMatch[3] || '').trim() : '';
            const byLabel = labelMatch ? optionTexts[Number('abcdefghij'.indexOf(labelMatch[1].toLowerCase()))] : undefined;
            const byTrailingText = trailing ? optionTexts.find((t) => t === trailing) : undefined;
            // Trust a bare or punctuation-separated label ("A", "D. …"); for
            // whitespace-only separation the trailing text must have matched an
            // option, otherwise the string is free text and stays unresolved.
            const explicitLabel = Boolean(labelMatch) && (!trailing || /[.):\-]/.test(sep));
            correctAnswer = byText ?? byTrailingText ?? (explicitLabel ? byLabel : undefined) ?? ans;
          }

          return {
            id: Number(q.id ?? item?.id ?? index),
            question: typeof q.question_text === 'string' ? q.question_text : (typeof q.question === 'string' ? q.question : ''),
            // Legacy rows use `question_type = 'mcq'`; every page renders
            // choice UI for `multiple_choice` only, so normalize here once
            // instead of on each consumer.
            type: (q.question_type === 'mcq' ? 'multiple_choice' : (q.question_type ?? 'multiple_choice')) as string,
            options: optionTexts,
            optionIds,
            correct_answer: correctAnswer,
            explanation: typeof q.explanation === 'string' && q.explanation.trim() ? q.explanation : (typeof bq?.explanation === 'string' && bq.explanation.trim() ? bq.explanation : undefined),
            // Universal instructions + passage context (student-visible
            // content only — the backend strips answer keys by mode).
            instructions: Array.isArray(q.instructions)
              ? q.instructions.map((i: any) => ({
                  id: Number(i.id),
                  content: String(i.content ?? ''),
                  type: i.type ?? 'general',
                  order_index: Number(i.order_index ?? 0),
                }))
              : [],
            passage: q.passage && typeof q.passage === 'object'
              ? {
                  id: Number(q.passage.id),
                  title: q.passage.title ?? null,
                  content: String(q.passage.content ?? ''),
                  instructions: Array.isArray(q.passage.instructions)
                    ? q.passage.instructions.map((i: any) => ({
                        id: Number(i.id),
                        content: String(i.content ?? ''),
                        type: i.type ?? 'general',
                        order_index: Number(i.order_index ?? 0),
                      }))
                    : [],
                }
              : null,
            points: Number(q.points ?? item?.points ?? 1),
            order: Number(item?.order_number ?? index + 1),
          };
        });
        // Surface the guest limit metadata so pages can show the REAL total
        // (limit_info.total_questions, e.g. 51) while keeping questions 11+ locked.
        const limit_info =
          (res as any)?.limit_info ||
          (res as any)?.data?.limit_info ||
          null;
        return { data: questions, error: undefined, limit_info };
      } catch (e) {
        return { data: [], error: e instanceof Error ? e.message : String(e), limit_info: null };
      }
    },
    getExamAttempts: attemptAPI.getMyAttempts,
    /** Per-answer submission (returns study-mode verdict + AI explanation). */
    submitAnswer: attemptAPI.submitAnswer,
    startExamAttempt: async (examId: string | number, data?: any): Promise<any> => {
      try {
        // Try student-specific endpoint first
        const res = await fetchAPI(`/student/exams/${examId}/start`, { method: 'POST', body: JSON.stringify(data || {}) });
        // Normalize response to match expected structure
        const resAny = res as any;
        if (resAny.attempt) {
          return { attempt: resAny.attempt, success: true };
        }
        if (resAny.data && resAny.data.attempt) {
          return { attempt: resAny.data.attempt, success: true };
        }
        return res;
      } catch (e) {
        const err = e as any;
        // 422 "You already have an ongoing attempt for this exam" — the body
        // carries THE attempt row. Use it: falling back to the public start
        // endpoint in that case burned daily-attempt quota and, once
        // exhausted, surfaced as a misleading premium gate instead of the
        // exam the student was already in the middle of.
        if (/ongoing attempt/i.test(String(err?.message || ''))) {
          const ongoing = err?.data?.attempt ?? err?.data?.data?.attempt ?? null;
          if (ongoing) return { attempt: ongoing, success: true, ongoing: true };
        }
        // The student has no department yet, or the content belongs to
        // another one. The public start has the same department gate, so
        // falling back only replaced this code with a generic error.
        const deptCode = String(err?.code || err?.data?.error_code || '');
        if (['DEPARTMENT_REQUIRED', 'DEPARTMENT_MISMATCH', 'WRONG_DEPARTMENT'].includes(deptCode)) {
          return {
            attempt: null,
            success: false,
            error: err,
            message: String(err?.message || 'Select your department first.'),
            code: deptCode === 'WRONG_DEPARTMENT' ? 'DEPARTMENT_MISMATCH' : deptCode,
            status: err?.status,
          };
        }
        // The student endpoint REJECTED this mode for this exam (per-exam
        // allowed-modes config). The public start endpoint does not enforce
        // that config — falling back would start a mode the exam forbids,
        // so surface the rejection instead.
        if (/not allowed for this exam|allowed modes:/i.test(String(err?.message || ''))) {
          return {
            attempt: null,
            success: false,
            error: err,
            message: String(err?.message || 'This mode is not allowed for this exam.'),
            code: String(err?.code || ''),
            status: err?.status,
          };
        }
        // Fallback to public endpoint
        const res = await attemptAPI.start(examId, data);
        // Normalize response
        const resAny = res as any;
        if (resAny.attempt) {
          return { attempt: resAny.attempt, success: true };
        }
        return res;
      }
    },
    finishExamAttempt: async (attemptId: string | number, data?: any) => {
      try {
        // Try student-specific endpoint first
        return await fetchAPI(`/student/exams/attempts/${attemptId}/submit`, { method: 'POST', body: JSON.stringify(data || {}) });
      } catch (e) {
        // Fallback to public endpoint
        return await attemptAPI.submitExam(attemptId, data);
      }
    },
    /**
     * Save in-progress answers while the student works (versioned upsert).
     * POST /student/exams/attempts/{attemptId}/answers/batch — body
     * `{ answers: [{ question_id, selected_option_id?, answer_text?, version? }] }`
     * (max 200). Throws on HTTP errors; 423 = attempt closed or time up.
     * `keepalive` lets a save started on pagehide outlive the page (the
     * browser caps keepalive bodies at 64 KB, so larger ones go without it).
     */
    saveAnswersBatch: async (
      attemptId: string | number,
      payload: { answers: Array<{ question_id: number; selected_option_id?: number; answer_text?: string; version?: number }> },
      opts: { keepalive?: boolean } = {},
    ): Promise<unknown> => {
      const body = JSON.stringify(payload);
      const keepalive = !!opts.keepalive && new TextEncoder().encode(body).length < 60_000;
      return fetchAPI(`/student/exams/attempts/${attemptId}/answers/batch`, {
        method: 'POST',
        body,
        ...(keepalive ? { keepalive: true } : {}),
      });
    },
    /**
     * Practice check for one question (student-only, 20/min). POST
     * /questions/{id}/submit-answer `{ selectedAnswer }` → `{ success, data:
     * { question_id, correct_answer, explanation, source } }`. It returns the
     * key, not a verdict — compare it with gradeAgainstServerKey(). Blocked
     * (403) while the student has an active test/real-exam attempt on an exam
     * containing the question.
     */
    checkPracticeAnswer: async (
      questionId: string | number,
      selectedAnswer: string,
      opts: { signal?: AbortSignal } = {},
    ): Promise<unknown> =>
      fetchAPI(`/questions/${questionId}/submit-answer`, {
        method: 'POST',
        body: JSON.stringify({ selectedAnswer: String(selectedAnswer).slice(0, 500) }),
        ...(opts.signal ? { signal: opts.signal } : {}),
      }),
    /**
     * Game Mode answer check bound to the attempt (student-only, 60/min).
     * POST /student/exams/attempts/{attemptId}/check-answer
     * `{ question_id, selected_option_id? , answer_text? }` → `{ success, data:
     * { verdict, already_answered, selected_option_id, selected_answer,
     * reveals_answer, correct_answer, explanation } }`. The first answer to a
     * question is final. During a quiz only the verdict comes back; the key
     * stays on the server until the quiz is submitted. Read it with
     * parseGamingAnswerCheck().
     */
    checkGamingAnswer: async (
      attemptId: string | number,
      payload: { question_id: number; selected_option_id?: number; answer_text?: string },
      opts: { signal?: AbortSignal } = {},
    ): Promise<unknown> =>
      fetchAPI(`/student/exams/attempts/${attemptId}/check-answer`, {
        method: 'POST',
        body: JSON.stringify(payload),
        ...(opts.signal ? { signal: opts.signal } : {}),
      }),
    submitAnswers: async (attemptId: string | number, answers: any) => {
      try {
        // Submit each answer individually
        const results = await Promise.allSettled(
          answers.map((answer: any) => attemptAPI.submitAnswer(answer))
        );
        const failed = results.filter(r => r.status === 'rejected');
        return { success: true, submitted: results.length - failed.length, failed: failed.length };
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    /**
     * Get detailed attempt result with question review.
     * Returns student's answers, correct answers, and explanations after submission.
     */
    getAttemptResult: async (attemptId: string | number): Promise<any> => {
      try {
        const res = await fetchAPI(`/student/exams/attempts/${attemptId}/result`);
        return res;
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    /**
     * Get comprehensive student performance overview.
     * Aggregates performance across all attempts by course, topic, bloom level, etc.
     * Optional category scope (slug) — e.g. 'quiz' counts only quiz attempts
     * (includes legacy time-limited quiz slugs, mirroring the backend).
     */
    recordAttemptQuestionTime: async (attemptId: string | number, questionId: string | number, active: boolean, keepalive = false): Promise<any> => {
      return fetchAPI(`/insights/attempts/${attemptId}/questions/${questionId}/time`, {
        method: 'POST',
        body: JSON.stringify({ active }),
        keepalive,
      });
    },

    generateWeeklyRecommendationQuiz: async (recommendationId: number): Promise<any> => {
      const response = await fetchAPI<any>(`/weekly-recommendations/${recommendationId}/generate-quiz`, { method: 'POST' });
      return response?.data ?? response;
    },

    submitWeeklyRecommendationQuiz: async (quizId: number, answers: { question_id: number; selected_option_id: number | null }[]): Promise<any> => {
      const response = await fetchAPI<any>(`/study-quizzes/${quizId}/submit`, {
        method: 'POST',
        body: JSON.stringify({ answers }),
      });
      return response?.data ?? response;
    },

    getWeeklyRecommendations: async (): Promise<any> => {
      try {
        return await fetchAPI('/insights/weekly-recommendations');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    updateWeeklyRecommendationStatus: async (id: number, status: 'opened' | 'completed'): Promise<any> => {
      return fetchAPI(`/insights/weekly-recommendations/${id}/status`, {
        method: 'POST',
        body: JSON.stringify({ status }),
      });
    },

    getWeeklyReports: async (): Promise<any> => {
      try {
        return await fetchAPI('/insights/weekly-reports');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    getWeeklyReport: async (id: number | string): Promise<any> => {
      try {
        return await fetchAPI(`/insights/weekly-reports/${id}`);
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    downloadWeeklyReportPdf: async (id: number | string): Promise<{ ready: boolean }> => {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const response = await fetch(`${BASE_URL}/insights/weekly-reports/${id}/pdf`, {
        headers: { Accept: 'application/pdf, application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      });
      if (response.status === 202) return { ready: false };
      if (!response.ok) throw new Error(`Could not download report PDF (HTTP ${response.status})`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Ofijan-Weekly-Report-${id}.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      return { ready: true };
    },

    getDepartmentQuestionBank: async (): Promise<any> => {
      try {
        return await fetchAPI('/student/performance/question-bank');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    // Student insights use blueprint/curriculum-aware backend calculations.
    getStudentReadiness: async (): Promise<any> => {
      try {
        return await fetchAPI('/insights/readiness');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    getStudentRecommendations: async (): Promise<any> => {
      try {
        return await fetchAPI('/insights/recommendations');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    getStudentPracticeCoverage: async (): Promise<any> => {
      try {
        return await fetchAPI('/insights/coverage');
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    getPerformanceOverview: async (category?: string): Promise<any> => {
      try {
        const res = await fetchAPI(
          category
            ? `/student/performance/overview?category=${encodeURIComponent(category)}`
            : '/student/performance/overview',
        );
        return res;
      } catch (e) {
        return {
          success: false,
          error: e instanceof Error ? e.message : String(e),
          status: typeof e === 'object' && e !== null && 'status' in e
            ? Number((e as { status?: unknown }).status) || undefined
            : undefined,
        };
      }
    },

    /**
     * Get historical performance trends.
     * Returns month-by-month performance data showing improvement or decline.
     */
    getPerformanceTrends: async (): Promise<any> => {
      try {
        const res = await fetchAPI('/student/performance/trends');
        return res;
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    getStudyAnalytics: async (period: string = '30d'): Promise<any> => {
      try {
        const res = await fetchAPI(`/performance/study-analytics?period=${period}`);
        return res;
      } catch (e) {
        return { success: false, error: e instanceof Error ? e.message : String(e) };
      }
    },

    submitFeedback: feedbackAPI.submit,
    getDashboardStats: indexAPI.getDashboardStats,

    // Question statistics
    getQuestionStats: async (questionId: number | string) => {
      try {
        const res = await fetchAPI<any>(`/student/questions/${questionId}/stats`);
        return res?.data || res;
      } catch {
        return null;
      }
    },
    trackHint: async (questionId: number | string, examId: number | string) => {
      try {
        await fetchAPI(`/student/questions/${questionId}/hint`, { method: 'POST', body: JSON.stringify({ exam_id: examId }) });
      } catch {}
    },
    trackAiExplanation: async (questionId: number | string, examId: number | string) => {
      try {
        await fetchAPI(`/student/questions/${questionId}/ai-explanation`, { method: 'POST', body: JSON.stringify({ exam_id: examId }) });
      } catch {}
    },
    trackBookmark: async (questionId: number | string, examId: number | string) => {
      try {
        await fetchAPI(`/student/questions/${questionId}/bookmark`, { method: 'POST', body: JSON.stringify({ exam_id: examId }) });
      } catch {}
    },
    trackReport: async (questionId: number | string, examId: number | string) => {
      try {
        await fetchAPI(`/student/questions/${questionId}/report`, { method: 'POST', body: JSON.stringify({ exam_id: examId }) });
      } catch {}
    },
  },
  leaderboard: {
    getTop: leaderboardAPI.getTop,
    getAllTime: leaderboardAPI.getAllTime,
  },
  payment: paymentAPI,
  blog: blogAPI,
  notification: notificationAPI,
  studyMaterials: studyMaterialAPI,
  dailyQuiz: dailyQuizAPI,
  templates: templateAPI,
  exam: examAPI,
  attempt: attemptAPI,
  scholarship: scholarshipAPI,
  scholarshipType: scholarshipTypeAPI,
  feedback: feedbackAPI,
  admin: adminAPI,
  ads: adsAPI,
  blueprint: blueprintAPI,
  studyPlan: studyPlanAPI,
  get performance() {
    return performanceAPI;
  },
  get realExam() {
    return realExamApi;
  },
  get realExamPerformance() {
    return realExamPerformanceAPI;
  },
};
export default apiClient;
// ============================================================================
// AI API — reuses existing /ai/explain-question backend route (GeminiService)
// ============================================================================
export interface AIExplainRequest {
  question_id: number;
  student_answer: string;
  prompt_template?: string;
}
export const searchAPI = {
  search: async (query: string, page = 1): Promise<{ exams: any[]; departments: any[]; topics: any[] }> => {
    const q = query.trim().toLowerCase();
    let departments: any[] = [];
    try {
      const deptRes = await fetch('/api/departments');
      if (deptRes.ok) {
        const json = await deptRes.json();
        departments = (json.data || []).filter((d: any) =>
          String(d.name || '').toLowerCase().includes(q)
        );
      }
    } catch { /* ignore */ }
    const [examsRes, topicsRes] = await Promise.allSettled([
      fetchAPI<any>(`/exams/public?search=${encodeURIComponent(query)}&page=${page}`, {}, API_BASE_URL),
      fetchAPI<any>('/topics')
    ]);
    let exams = examsRes.status === 'fulfilled'
      ? (examsRes.value?.data || examsRes.value?.exams || [])
      : [];
    exams = exams.filter((e: any) => {
      const title = String(e.exam_title || e.name || '').toLowerCase();
      const catName = e.category?.category_name || e.category?.name || e.category_name || '';
      const topic = String(e.topic || '').toLowerCase();
      return title.includes(q) || String(catName).toLowerCase().includes(q) || topic.includes(q);
    });
    const topics = topicsRes.status === 'fulfilled'
      ? (topicsRes.value?.data || topicsRes.value?.topics || []).filter((t: any) =>
        String(t.topic_name || t.name || '').toLowerCase().includes(q)
      )
      : [];
    return { exams, departments, topics };
  }
};
export interface AIExplainResponse {
  success: boolean;
  ai_explanation?: string;
  message?: string;
}
export const aiAPI = {
  explainQuestion: async (params: AIExplainRequest): Promise<AIExplainResponse> => {
    try {
      const res = await fetchAPI<AIExplainResponse>('/ai/explain-question', {
        method: 'POST',
        body: JSON.stringify(params),
      });
      return res;
    } catch (err: any) {
      return { success: false, message: err?.message || 'Failed to fetch explanation.' };
    }
  },
};

// ============================================================================
// UTILITIES (migrated from api.ts — single source of truth)
// ============================================================================

const MAX_VALIDATION_LINES = 3;

/**
 * Flatten a Laravel validation-errors payload into readable lines.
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
  const shown = lines.slice(0, MAX_VALIDATION_LINES);
  const suffix = lines.length > MAX_VALIDATION_LINES ? `… (${lines.length - MAX_VALIDATION_LINES} more)` : "";
  return shown.join(", ") + suffix;
}

/**
 * Parse a non-OK response body — handles both JSON and HTML error pages.
 */
async function buildApiError(res: Response, fallbackPrefix: string): Promise<Error> {
  const status = res.status;
  const raw = await res.text().catch(() => "");
  let data: Record<string, unknown> = {};
  try { data = raw ? JSON.parse(raw) : {}; } catch { /* HTML / empty */ }
  const flattened = flattenValidationErrors(data?.errors);
  const message = flattened || (data?.message as string) || (data?.error as string)
    || (status >= 500 ? `${fallbackPrefix}: ${status}` : (raw.replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim().slice(0, 240)) || `${fallbackPrefix}: ${status}`);
  const error = new Error(message) as Error & { status?: number; errors?: unknown };
  error.status = status;
  if (data?.errors) error.errors = data?.errors;
  return error;
}

/**
 * Map an API error to a user-facing payment message.
 */
export function paymentErrorMessage(err: unknown, fallback: string): string {
  const status = (err as { status?: number } | undefined)?.status;
  if (typeof status === "number" && status >= 500) {
    return 'Our payment system hit a temporary issue. Please try again in a few minutes.';
  }
  return (err as Error | undefined)?.message || fallback;
}

/**
 * Normalize API list responses into a plain array.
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
 * Normalize the /payments/my-pending response into a single payment object.
 */
export function normalizePendingPayment(payload: unknown): unknown {
  const list = unwrapList(payload);
  if (list.length > 0) return list[0];
  const rec = (payload as Record<string, unknown>) || {};
  const direct = rec.payment ?? null;
  if (direct) return direct;
  const inner = rec.data as Record<string, unknown> | undefined;
  if (!inner || typeof inner !== "object") return null;
  if (Array.isArray(inner.payments)) {
    return inner.payments.length > 0 ? inner.payments[0] : null;
  }
  return inner.payment ?? (Object.keys(inner).length > 0 ? inner : null);
}

// ============================================================================
// PAYMENT API (migrated from api.ts — uses v1 endpoints)
// ============================================================================

export const paymentApi = {
  initiateChapa: (planId: number) => paymentAPI.initiateChapa(planId),
  verifyChapa: (txRef: string) => paymentAPI.verifyChapa(txRef),
  /**
   * Personalized Premium value summary for the student dashboard.
   * Backend derives the department from the authenticated user and returns
   * counts, the free-preview maths and the configured price — never question
   * content. Shape: { department, exams_count, total_questions,
   * preview_questions, additional_questions, price, payment, … }.
   */
  getPremiumOpportunity: async (): Promise<any> => {
    const res: any = await fetchAPI('/premium/opportunity');
    return res?.data ?? res;
  },
  getPublicKey: () => fetchAPI('/payments/public-key'),
  initialize: (data: any) => fetchAPI('/payments/initialize', { method: 'POST', body: JSON.stringify(data) }),
  verify: (reference: string) => fetchAPI(`/payments/verify/${reference}`),
  getHistory: () => fetchAPI('/user/payments'),
  getPlans: async () => ({ plans: unwrapList(await fetchAPI('/plans')) }),
  /**
   * Department Premium eligibility — dynamic (DB count vs configured
   * threshold). Response: { data: { department_id, available_questions,
   * min_questions, eligible, message } }. The server message is the
   * authoritative wording of the "not available yet" notice.
   */
  getPremiumEligibility: (departmentId: number | string): Promise<any> =>
    fetchAPI(`/departments/${departmentId}/premium-eligibility`),
  getPaymentAccounts: async () => ({ accounts: unwrapList(await fetchAPI('/payment-accounts')) }),
  getPaymentAccount: async (id: number) => {
    const res = await fetchAPI(`/payment-accounts/${id}`);
    const account = (res as Record<string, unknown>)?.account ?? (res as any)?.data ?? res;
    return { account };
  },
  submitPaymentProof: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch(`${API_BASE_URL_WITH_VERSION}/payments/submit-proof`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      body: formData,
    }).then(async res => { if (!res.ok) throw await buildApiError(res, "Failed to submit payment proof"); return res.json(); });
  },

  getMyPayments: async () => {
    const res = await fetchAPI('/payments/my');
    const payments = unwrapList(res);
    return { payments: { data: payments, current_page: 1, per_page: payments.length, total: payments.length } };
  },
  getPlanPaymentInstructions: async (planId: number | string) => fetchAPI(`/plans/${planId}/payment-instructions`),
  getMyPendingPayment: async () => normalizePendingPayment(await fetchAPI('/payments/my-pending')),
  reUploadPaymentProof: (paymentId: number | string, formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch(`${API_BASE_URL_WITH_VERSION}/payments/${paymentId}/re-upload`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      body: formData,
    }).then(async res => { if (!res.ok) throw await buildApiError(res, "Failed to re-upload payment proof"); return res.json(); });
  },
  getMySubscription: async () => {
    const normalize = (res: any) => {
      const p = res?.data && typeof res.data === 'object' && 'subscription' in res.data ? res.data : res ?? {};
      const hasSubscriptionShape = 'subscription' in p || 'is_premium' in p || 'premium_expires_at' in p;
      const subscription = p?.subscription ?? res?.subscription ?? (hasSubscriptionShape ? null : (p ?? null));
      return { subscription, is_premium: Boolean(p?.is_premium ?? res?.is_premium ?? false), premium_expires_at: p?.premium_expires_at ?? res?.premium_expires_at ?? null };
    };
    try { return normalize(await fetchAPI('/subscriptions/my')); }
    catch { return normalize(await fetchAPI('/subscriptions/my')); }
  },
  initiatePayment: (data: { plan_id: number }) => fetchAPI('/payments/initiate', { method: 'POST', body: JSON.stringify(data) }),
};

export const adminPaymentApi = {
  getAll: (params?: { status?: string; page?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchAPI(`/admin/payments${query ? `?${query}` : ''}`);
  },
  getPending: () => fetchAPI('/admin/payments/pending'),
  getDetails: (id: number | string) => fetchAPI(`/admin/payments/${id}/details`),
  getAuditLog: (id: number | string) => fetchAPI(`/admin/payments/${id}/audit-log`),
  approve: (id: number | string) => fetchAPI(`/admin/payments/${id}/approve`, { method: 'POST' }),
  reject: (id: number | string, data: { admin_note: string; rejection_reason?: string }) =>
    fetchAPI(`/admin/payments/${id}/reject`, { method: 'POST', body: JSON.stringify(data) }),
  requestReUpload: (id: number | string, data: { admin_note: string }) =>
    fetchAPI(`/admin/payments/${id}/request-re-upload`, { method: 'POST', body: JSON.stringify(data) }),
  getReports: () => fetchAPI('/admin/reports'),
  getPaymentAccounts: () => fetchAPI('/admin/payment-accounts'),
  createPaymentAccount: (data: Record<string, unknown>) => fetchAPI('/admin/payment-accounts', { method: 'POST', body: JSON.stringify(data) }),
  updatePaymentAccount: (id: number | string, data: Record<string, unknown>) => fetchAPI(`/admin/payment-accounts/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  deletePaymentAccount: (id: number | string) => fetchAPI(`/admin/payment-accounts/${id}`, { method: 'DELETE' }),
};

// ============================================================================
// QUIZ GAMIFICATION + LIVE SHOW API (leagues, XP, streaks; quizzes are standalone)
// ============================================================================

/**
 * Live quiz show (TikTok Live). The state is public and cached for a second
 * on the server; join/answer/me need a signed-in student.
 */
export const liveShowApi = {
  state: (code: string) => fetchAPI<{ data: LiveShowState }>(`/live-quiz/${encodeURIComponent(code)}/state`),
  me: (code: string) => fetchAPI<{ data: LiveShowMe }>(`/live-quiz/${encodeURIComponent(code)}/me`),
  join: (code: string) =>
    fetchAPI<{ data: LiveShowMe }>(`/live-quiz/${encodeURIComponent(code)}/join`, { method: 'POST' }),
  answer: (code: string, questionId: number, optionId: number) =>
    fetchAPI<{ success: boolean; reason: string | null; data: LiveShowMe }>(
      `/live-quiz/${encodeURIComponent(code)}/answer`,
      { method: 'POST', body: JSON.stringify({ question_id: questionId, option_id: optionId }) },
    ),
};

export const quizEngineApi = {
  /**
   * Leagues page data. The backend splits this across three endpoints
   * (GET /leagues, /leagues/me, /quizzes/my/profile); the pages expect one
   * QuizEngineLeaguesResponse, so compose it here. Guests get the list only.
   */
  leagues: async () => {
    const list: any = await fetchAPI('/leagues');
    const rows: any[] = Array.isArray(list?.data) ? list.data : Array.isArray(list) ? list : (list?.data?.leagues ?? list?.leagues ?? []);
    const leagues = rows.map((l: any, i: number) => ({
      ...l,
      tier_order: Number(l?.tier_order ?? i),
      min_xp: Number(l?.min_xp ?? 0),
    }));
    const [mine, profile] = await Promise.all([
      fetchAPI('/leagues/me').catch(() => null),
      fetchAPI('/quizzes/my/profile').catch(() => null),
    ]);
    const mineRows: any[] = Array.isArray(mine) ? mine : Array.isArray((mine as any)?.data) ? (mine as any).data : [];
    const prof: any = (profile as any)?.data ?? profile ?? {};
    const byId = (x: any) => (x?.id != null ? leagues.find((l) => Number(l.id) === Number(x.id)) ?? x : null);
    return {
      leagues,
      my_memberships: mineRows.map((m: any) => Number(m?.league?.id ?? m?.league_id)).filter((n) => Number.isFinite(n)),
      lifetime_xp: Number(prof?.lifetime_xp ?? 0),
      my_league: byId(prof?.my_league),
      next_league: byId(prof?.next_league),
      xp_to_next_league: prof?.xp_to_next_league ?? null,
    };
  },
  /** Student joins a league (backend: LeagueController::join). */
  joinLeague: (leagueId: number | string) => fetchAPI(`/leagues/${leagueId}/join`, { method: 'POST' }),
  /** Student leaves a league (backend: LeagueController::leave, membership kept inactive). */
  leaveLeague: (leagueId: number | string) => fetchAPI(`/leagues/${leagueId}/leave`, { method: 'POST' }),
  leaderboard: (params?: { league_id?: number | string; period?: string; page?: number; per_page?: number }) => {
    // One league's own board (GET /leagues/{id}/leaderboard): rows carry
    // previous_rank / movement; `me` is the signed-in student's row.
    if (params?.league_id != null && params.league_id !== '' && Number(params.league_id) > 0) {
      const { league_id, ...rest } = params;
      const q = new URLSearchParams(Object.entries(rest).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString();
      return fetchAPI(`/leagues/${league_id}/leaderboard${q ? `?${q}` : ''}`).then((res: any) => {
        const data = res?.data ?? res;
        if (data?.me && data.me.rank_delta === undefined) {
          data.me = { ...data.me, rank_delta: data.me.movement ?? null };
        }
        return { data };
      });
    }
    const query = new URLSearchParams(Object.entries(params ?? {}).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString();
    return fetchAPI(`/quizzes/leaderboard/xp${query ? `?${query}` : ''}`).then((res: any) => {
      // Backend returns { data: [{ rank, user_id, total_xp, awards, name }] } —
      // a BARE RANKED ARRAY (no league nesting). Normalize into the nested
      // shape LeaderboardPage renders so it never falls back to the legacy
      // (always-empty) endpoint.
      const raw = res?.data ?? res;
      if (Array.isArray(raw)) {
        return {
          data: {
            league_id: Number(params?.league_id ?? 0),
            period: params?.period ?? 'all_time',
            period_start: '',
            period_end: '',
            leaderboard: {
              data: raw.map((e: any) => ({
                rank: e.rank,
                user_id: e.user_id,
                name: e.name ?? 'Student',
                league_id: 0,
                total_xp: Number(e.total_xp ?? 0),
                quizzes_completed: Number(e.awards ?? 0),
                is_current_user: false,
              })),
              current_page: 1,
              per_page: raw.length,
              total: raw.length,
              total_pages: 1,
            },
            me: null as any,
          },
        };
      }
      return res;
    });
  },
  /**
   * Overall XP board for a period (GET /quizzes/leaderboard/xp): every
   * student, every quiz. The body carries `data` (rows), `me` (the viewer's
   * own standing, even below the rows) and `players`. Needs a signed-in student.
   */
  overallBoard: (period: string, perPage = 50, page = 1) =>
    fetchAPI(`/quizzes/leaderboard/xp?period=${encodeURIComponent(period)}&page=${page}&per_page=${perPage}`),
  /**
   * Live league board for streaming (GET /leagues/{id}/live). Public, short
   * names only; poll every `refresh_seconds`.
   */
  leagueLive: (leagueId: number | string, period: string = 'weekly') =>
    fetchAPI(`/leagues/${leagueId}/live?period=${encodeURIComponent(period)}`),
  /** One-call gamification aggregate: XP, ranks, streak and league (backend myProfile). */
  me: () => fetchAPI('/quizzes/my/profile'),
  xpHistory: (limit = 30) => fetchAPI(`/quizzes/my/xp-history?limit=${limit}`),
  myStreak: () => fetchAPI('/quizzes/my/streak'),
};

// ============================================================================
// TUTOR MARKETPLACE + MESSAGES API (migrated from api.ts)
// ============================================================================

export const tutorMarketplaceApi = {
  getMarketplace: (params?: { region?: string; page?: number; lat?: number; lng?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchAPI(`/tutors/marketplace${query ? `?${query}` : ''}`);
  },
  getTutors: (params?: { grade_level?: string | number; subject?: string; page?: number }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchAPI(`/tutors${query ? `?${query}` : ''}`);
  },
  getSubjects: (gradeLevel?: string | number, region?: string | null) => {
    const params = new URLSearchParams();
    if (gradeLevel != null && gradeLevel !== '') params.set('grade_level', String(gradeLevel));
    if (region && region.trim() !== '') params.set('region', region.trim());
    const query = params.toString();
    return fetchAPI(`/tutors/subjects${query ? `?${query}` : ''}`);
  },
  requestTutor: (data: Record<string, unknown>) => fetchAPI('/tutor-requests', { method: 'POST', body: JSON.stringify(data) }),
  getTutorRequest: (id: number | string) => fetchAPI(`/tutor-requests/${id}`),
  selectPreferredTutors: (id: number | string, tutorProfileIds: (number | string)[]) =>
    fetchAPI(`/tutor-requests/${id}/preferred-tutors`, { method: 'POST', body: JSON.stringify({ tutor_profile_ids: tutorProfileIds }) }),
  apply: (data: Record<string, unknown>) => fetchAPI('/tutor-applications', { method: 'POST', body: JSON.stringify(data) }),
  getApplicationStatus: () => fetchAPI('/tutor-applications/status'),
  getMyApplication: () => fetchAPI('/tutor-applications/mine'),
  uploadApplicationDocument: (applicationId: number | string, documentType: string, file: File) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    const formData = new FormData();
    formData.append('document_type', documentType);
    formData.append('document', file);
    return fetch(`${API_BASE_URL_WITH_VERSION}/tutor-applications/${applicationId}/documents`, {
      method: 'POST',
      headers: { 'Authorization': `Bearer ${token}`, 'Accept': 'application/json' },
      body: formData,
    }).then(async res => { if (!res.ok) throw await buildApiError(res, "Failed to upload document"); return res.json(); });
  },
};

export const tutorMessageApi = {
  getMyMessages: (page = 1) => fetchAPI(`/messages${page > 1 ? `?page=${page}` : ''}`),
  getConversations: (params?: { with?: number | string; page?: number; since?: string; search?: string }) => {
    const query = params ? new URLSearchParams(Object.entries(params).filter(([, v]) => v != null && v !== '').map(([k, v]) => [k, String(v)])).toString() : '';
    return fetchAPI(`/messages/conversations${query ? `?${query}` : ''}`);
  },
  send: (data: { receiver_id: number | string; message: string }) => fetchAPI('/messages/send', { method: 'POST', body: JSON.stringify(data) }),
  markAsRead: (id: number | string) => fetchAPI(`/messages/${id}/read`, { method: 'PUT' }),
};

// ============================================================================
// PUBLIC EXAMS API (migrated from api.ts)
// ============================================================================

export const publicExamsApi = {
  getAll: () => fetchAPI('/exams/public'),
  getCategories: () => fetchAPI('/exam-categories'),
  getByCategory: (categoryId: string | number) => fetchAPI(`/exams/public/category/${categoryId}`),
  getDetails: (id: string | number) => fetchAPI(`/exams/public/${id}`),
  getQuestions: (id: string | number) => fetchAPI(`/exams/public/${id}/questions`),
  startAttempt: (id: string | number, mode: string = 'test') => fetchAPI(`/exams/public/${id}/start`, { method: 'POST', body: JSON.stringify({ mode }) }),
  submitAttempt: (attemptId: string | number, data: any) => fetchAPI(`/exams/public/attempt/${attemptId}/submit`, { method: 'POST', body: JSON.stringify(data) }),
};

// ============================================================================
// REAL EXAM API — server-authoritative exam lifecycle
// ============================================================================

export const realExamApi = {
  verifyPassword: (examId: number | string, password: string) =>
    fetchAPI<any>(`/real-exams/${examId}/verify-password`, {
      method: 'POST', body: JSON.stringify({ password }),
    }),
  start: (examId: number | string, password: string) =>
    fetchAPI<any>(`/real-exams/${examId}/start`, {
      method: 'POST', body: JSON.stringify({ password }),
    }),
  getAttempt: (attemptId: number | string) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}`),
  getQuestions: (attemptId: number | string) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/questions`),
  saveAnswer: (attemptId: number | string, questionId: number, optionId: number | null, answerText?: string, timeTakenSeconds?: number) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/answers`, {
      method: 'POST', body: JSON.stringify({ question_id: questionId, option_id: optionId, answer_text: answerText, time_taken_seconds: timeTakenSeconds }),
    }),
  heartbeat: (attemptId: number | string) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/heartbeat`, { method: 'POST' }),
  reportEvent: (attemptId: number | string, eventType: string, metadata?: Record<string, any>) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/events`, {
      method: 'POST', body: JSON.stringify({ event_type: eventType, metadata }),
    }),
  reauthorize: (attemptId: number | string, password: string) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/reauthorize`, {
      method: 'POST', body: JSON.stringify({ password }),
    }),
  submit: (attemptId: number | string) =>
    fetchAPI<any>(`/real-exam-attempts/${attemptId}/submit`, { method: 'POST' }),
};

// ============================================================================
// REAL EXAM PERFORMANCE & DETAILED RESULTS REPORT API
// ============================================================================

export const realExamPerformanceAPI = {
  getOverview: (params?: { search?: string; status?: string; department?: string; page?: number; per_page?: number }) => {
    const query = new URLSearchParams(
      Object.entries(params ?? {})
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return fetchAPI<any>(`/student/performance/real-exams${query ? `?${query}` : ''}`, {}, API_BASE_URL);
  },
  getAttemptReport: (attemptId: number | string) =>
    fetchAPI<any>(`/student/performance/real-exams/${attemptId}`, {}, API_BASE_URL),
};

// ============================================================================
// UNIFIED PERFORMANCE API (all attempt types: Real Exams + practice + quizzes)
// ============================================================================

export interface PerformanceHistoryParams {
  search?: string;
  status?: string;
  type?: string;
  category?: string;
  department?: string;
  page?: number;
  per_page?: number;
  start_date?: string;
  end_date?: string;
}

export interface PerformanceHistoryResponse {
  success: boolean;
  data: {
    overview: any;
    history: any[];
    pagination: {
      current_page: number;
      per_page: number;
      total: number;
      total_pages: number;
    };
  };
}

export interface PerformanceDetailResponse {
  success: boolean;
  data: any;
}

/**
 * Unified performance API — covers ALL attempt types (Real Exams, practice
 * exams, and quizzes) via the same-origin proxy routes.
 */
export const performanceAPI = {
  /**
   * Fetch the student's complete attempt history across all exam types.
   * Supports filtering by search, status, attempt type, category, department,
   * and date range, plus pagination.
   */
  getCompleteHistory: (params?: PerformanceHistoryParams): Promise<PerformanceHistoryResponse> => {
    const query = new URLSearchParams(
      Object.entries(params ?? {})
        .filter(([, v]) => v != null && v !== '')
        .map(([k, v]) => [k, String(v)])
    ).toString();
    return fetchAPI<PerformanceHistoryResponse>(
      `/student/performance/attempts${query ? `?${query}` : ''}`,
      {},
      API_BASE_URL
    );
  },

  /**
   * Fetch the detailed report for a single attempt (any type).
   */
  getAttemptDetail: (attemptId: number | string): Promise<PerformanceDetailResponse> =>
    fetchAPI<PerformanceDetailResponse>(`/student/performance/attempts/${attemptId}`, {}, API_BASE_URL),

  /**
   * Trigger a PDF report download for an attempt. Returns the report so the
   * caller can also generate the PDF client-side via the pdfReportGenerator.
   */
  downloadReport: async (attemptId: number | string): Promise<PerformanceDetailResponse> => {
    const res = await performanceAPI.getAttemptDetail(attemptId);
    if (res.success && res.data) {
      if (typeof window !== 'undefined') {
        const { downloadAttemptReportPdf } = await import('./pdfReportGenerator');
        downloadAttemptReportPdf(res.data as any);
      }
    }
    return res;
  },
};

// ============================================================================
// PLATFORM API (stub — backend endpoint not available)
// ============================================================================

export const platformApi = {
  getStats: () => Promise.resolve({ data: null }),
};


// ============================================================================
// STUDENT REFERRAL PROGRAM
// ============================================================================

export interface MyReferralStats {
  total_referrals: number;
  active_referrals: number;
  points_from_referrals: number;
  referral_code: string;
  referral_link: string;
}

export const referralsAPI = {
  getMyStats: () => fetchAPI<{ success: boolean; data: MyReferralStats }>('/referrals/me', { cache: 'no-store' }),
};
