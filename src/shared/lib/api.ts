//export const API_BASE_URL = "https://ofijan.barakaagroplc.com/api";
export const API_BASE_URL = "http://localhost:8000/api";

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
  getPublicKey: () => fetchApi('/payments/public-key', { method: 'GET' }),
  initialize: (data: any) => fetchApi('/payments/initialize', { method: 'POST', body: JSON.stringify(data) }),
  verify: (reference: string) => fetchApi(`/payments/verify/${reference}`, { method: 'GET' }),
  getHistory: () => fetchApi('/user/payments', { method: 'GET' }),
  // New payment proof submission endpoints
  getPlans: () => fetchApi('/plans', { method: 'GET' }),
  getPaymentAccounts: () => fetchApi('/payment-accounts', { method: 'GET' }),
  getPaymentAccount: (id: number) => fetchApi(`/payment-accounts/${id}`, { method: 'GET' }),
  submitPaymentProof: (formData: FormData) => {
    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
    return fetch(`${API_BASE_URL}/payments/submit-proof`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: formData,
    }).then(async res => {
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        // Handle validation errors format
        if (errorData.errors) {
          const errorMessages = Object.values(errorData.errors).flat();
          const error = new Error(errorMessages.join(', '));
          (error as any).errors = errorData.errors;
          throw error;
        }
        throw new Error(errorData.message || `Failed to submit payment proof: ${res.status}`);
      }
      return res.json();
    });
  },
  getMyPayments: () => fetchApi('/payments/my', { method: 'GET' }),
  initiatePayment: (data: { plan_id: number }) => fetchApi('/payments/initiate', { method: 'POST', body: JSON.stringify(data) }),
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

