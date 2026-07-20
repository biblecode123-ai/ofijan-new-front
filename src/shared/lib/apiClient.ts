/**



 * API Client for Ofijan Backend



 * Base URL: https://ofijan.barakaagroplc.com/api



 */







import type {



   LoginCredentials,



   RegisterUserData,



   AuthResponse,



   User,



   UpdateProfileData,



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



   DailyQuiz,



   DailyQuizAnswer,



   ChallengeQuestion,



   StudentPerformanceStats,



   TopicPerformance,



   QuestionTypeAnalysis,



   StudentDashboardData,



   StudentActivitySummary,



   TutorProfile,



   TemplateDownload,



   StudentExamPreference,



   StudyMaterial,



   MessageData,



   TutorMessage,



   Scholarship,



   Subscription,



   Plan,



   ApiError,



   ApiResponse,



   PaginatedResponse,



   ActivityLog,



 } from './apiTypes';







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







import { currentUser, mockQuestions, mockExams, type Student } from '../../app/data/mockData';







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







const BASE_URL = 'http://localhost:8000/api';







// Extended Error type with API error properties



type ApiErrorWithProps = Error & Partial<ApiError> & { status?: number };











/**



 * Core fetch function with authentication and error handling



 */



export async function fetchAPI<T = unknown>(endpoint: string, options: RequestInit = {}): Promise<T> {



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



     const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });



     const data = (await res.json()) as T;







     if (!res.ok) {



       const errorData = data as unknown as ApiError;



       const message = errorData?.message || errorData?.error || `HTTP ${res.status} ${res.statusText}`;



       const error = new Error(message) as ApiErrorWithProps;



       



       // Attach API error properties



       error.code = errorData?.code;



       error.require_login = errorData?.require_login;



       error.require_premium = errorData?.require_premium;



       error.limit = errorData?.limit;



       error.remaining_attempts = errorData?.remaining_attempts;



       error.status = res.status;



       



       throw error;



     }







     return data as T;



   } catch (err) {



     // Suppress console warnings for expected errors (401 auth, 404 not found, 500 server errors)



     // These are handled gracefully by the UI with fallbacks



     const error = err as ApiErrorWithProps;



     const isExpectedError = error?.status === 401 || error?.status === 404 || error?.status === 500;



     



     if (!isExpectedError) {



       console.warn(`API Error - ${endpoint}:`, err instanceof Error ? err.message : 'Unknown error');



     }



     throw err;



   }



 }







// ============================================================================



// AUTHENTICATION API



// ============================================================================







interface AuthAPI {



  login: (credentials: LoginCredentials) => Promise<AuthResponse>;



  register: (userData: RegisterUserData) => Promise<AuthResponse>;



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



    getCategories: () => Promise<any>;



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



    getDailyQuizzes: () => Promise<any>;



    getDailyQuizAnswers: () => Promise<any>;



    submitDailyQuizAnswer: (dailyQuizId: string | number, answerData: unknown) => Promise<any>;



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



      console.warn('Logout endpoint failed, proceeding with local logout');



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



      console.warn('Logout-all endpoint failed');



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



        console.warn("Failed to fetch dashboard stats", e);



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



        console.warn("Failed to fetch exams", e);



        return { data: [] };



      }



    },



    getExamsByCategory: async (slug: string, page: number = 1) => {



      try {



        const res = await fetchAPI<any>(`/exams/public/category/${encodeURIComponent(slug)}?page=${page}`);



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



        console.warn(`Failed to fetch exams for category: ${slug}`, e);



        return { data: [], pagination: null };



      }



    },



    getExam: async (id: string) => {



      try {



        let res;



        try {



          res = await fetchAPI<any>(`/exams/${id}`);



        } catch {



          res = await fetchAPI<any>(`/exams/public/${id}`);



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



                hasGamingMode: true



             } as any



           };



        }



        return { data: null, error: "Not found" };



      } catch (e: any) {



        return { data: null, error: e.message };



      }



    },



    getExamQuestions: async (id: string) => {



      try {



        const res = await fetchAPI<any>(`/exams/${id}/questions`);   



        const rawQuestions = res?.data?.questions || res?.questions || res?.data || [];



        if (Array.isArray(rawQuestions) && rawQuestions.length > 0) {



           const mappedQuestions = rawQuestions.map((qItem: any, index: number) => {



              const q = qItem.question || qItem;



              



              const rawOptions = q.options || qItem.options || [];



              let correctIndex = -1;



              if (Array.isArray(rawOptions)) {



                correctIndex = rawOptions.findIndex((opt: any) => {



                  if (!opt || typeof opt !== 'object') return false;



                  return opt.is_correct === true || 



                         opt.is_correct === 1 || 



                         opt.is_correct === '1' || 



                         String(opt.is_correct).toLowerCase() === 'true';



                });



              }







              return {



                 id: String(qItem.id || q.id || index),



                 examId: String(id),



                 type: q.question_type || 'multiple-choice',



                 question: q.question_text || 'No question text provided',



                 options: Array.isArray(rawOptions) ? rawOptions.map((opt: any) => opt.option_text || opt) : [],



                 correctAnswer: correctIndex >= 0 ? correctIndex : 0,



                 explanation: qItem.explanation || q.explanation || 'No explanation provided.',



                 points: Number(qItem.points || q.points) || 1



              };



           });



           return { data: mappedQuestions };



        }



        return { data: [] };



      } catch (e: any) {



        return { data: [], error: e.message };



      }



    },



    updateProfile: async (data: UpdateProfileData) => {



      try {



        const res = await fetchAPI<any>('/profile', { method: 'PUT', body: JSON.stringify(data) });



        const userData = res.user || res.data?.user || res;



        Object.assign(currentUser, userData);



        return { data: userData };



      } catch {



        return { data: currentUser };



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



      try {



        const res = await fetchAPI<any>('/student/exam-attempts');



        return { data: res.data || res || [] };



      } catch {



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



    startExamAttempt: async (id: string | number, mode: string = 'practice') => {



      try {



        const res = await fetchAPI<any>(`/exams/${id}/start`, { method: 'POST', body: JSON.stringify({ mode }) });



        return { data: res.data || res, success: true };



      } catch (e) {



        return { success: false, error: e };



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



    getDailyQuizzes: async () => {



      try {



        const res = await fetchAPI<any>('/exams/daily-quizzes');



        return { data: res.data || res || [] };



      } catch {



        return { data: [] };



      }



    },



    getDailyQuizAnswers: async () => {



      try {



        const res = await fetchAPI<any>('/student/daily-quiz-answers');



        return { data: res.data || res || [] };



      } catch {



        return { data: [] };



      }



    },



    getCategories: async () => {



      try {



        const res = await fetchAPI<any>('/exam-categories');



        return { categories: res.categories || res.data || res || [] };



      } catch {



        return { categories: [] };



      }



    },



    submitDailyQuizAnswer: async (dailyQuizId: string | number, answerData: unknown) => {



      try {



        const res = await fetchAPI(`/daily-quizzes/${dailyQuizId}/submit`, { method: 'POST', body: JSON.stringify(answerData) });



        return { data: res, success: true };



      } catch (e) {



        return { success: false, error: e };



      }



    },



    getExamModes: async (id: string) => {



      try {



        const res = await fetchAPI<any>(`/exams/${id}/modes`);



        return { data: res.data || res.modes || ['study', 'test', 'gaming'] };



      } catch {



        return { data: ['study', 'test', 'gaming'] };



      }



    }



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



  getCategories: () => Promise<{ data: unknown[] }>;



  getPublicExams: (page?: number, category?: string | null) => Promise<{ data: unknown[], pagination?: any }>;



  getFeaturedPosts: (limit?: number) => Promise<{ data: unknown[] }>;



  getScholarships: (limit?: number) => Promise<{ data: unknown[] }>;



  getTestimonials: (limit?: number) => Promise<{ data: unknown[] }>;



  getDepartments: () => Promise<{ data: unknown[] }>;



  getDepartmentExams: (id: number | string) => Promise<{ department: any; exams: any[] }>;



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



          fetchAPI("/exams/public"),



          fetchAPI("/posts?featured=true&per_page=6"),



          fetchAPI("/scholarships?status=active&per_page=6"),



          fetchAPI("/testimonials/published?per_page=3"),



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







  getCategories: async () => {



    try {



      const res = await fetchAPI<any>('/exam-categories/statistics');



      return { data: res.data || [] };



    } catch {



      try {



        const res = await fetchAPI<any>('/exam-categories');



        return { data: res.data || [] };



      } catch {



        return { data: [] };



      }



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



      console.log('Fetching from endpoint:', endpoint);



      const res = await fetchAPI<any>(endpoint);



      console.log('API response:', res);



      



      // Try multiple possible data structures



      let dataRaw = res.data || res.exams || res;



      console.log('Raw data:', dataRaw);



      



      // If dataRaw is an object with pagination, extract the array



      if (dataRaw && typeof dataRaw === 'object' && !Array.isArray(dataRaw)) {



        if (dataRaw.data) dataRaw = dataRaw.data;



        else if (dataRaw.exams) dataRaw = dataRaw.exams;



        else if (dataRaw.items) dataRaw = dataRaw.items;



      }



      



      const data = (Array.isArray(dataRaw) ? dataRaw : []).map((e: any) => {



        const count = Number(e.total_questions_count || e.questions_count || e.question_count || e.total_questions || 0);



        return { 



          ...e, 



          totalQuestions: count,



          name: e.name || e.exam_title || e.title,



          duration: e.duration || e.time_limit || 60



        };



      });



      console.log('Processed data:', data);



      return { data, pagination: res.pagination || null };



    } catch (error) {



      console.error('Error in getPublicExams:', error);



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



      const res = await fetchAPI<any>(`/testimonials/published?per_page=${limit}`);



      return { data: res.data || [] };



    } catch {



      return { data: [] };



    }



  },







  getDepartments: async () => {



    try {



      // Use local proxy (no auth required) — falls back to direct backend call



      const res = await fetch('/api/departments');



      if (res.ok) {



        const json = await res.json();



        return { data: json.data || [] };



      }



      const res2 = await fetchAPI<any>('/departments');



      return { data: res2.data || [] };



    } catch {



      return { data: [] };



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



        const res2 = await fetchAPI<any>(`/departments/${id}`);



        dept = res2.data || res2;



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







      // Fallback: fetch all exams (has department field) and filter by department id



      if (!exams.length && dept?.id) {



        try {



          const allRes = await fetchAPI<any>('/exams?per_page=500');



          const allExams = allRes?.data || allRes?.exams || (Array.isArray(allRes) ? allRes : []);



          exams = (Array.isArray(allExams) ? allExams : []).filter((e: any) => {



            const examDeptId = e.department?.id || e.department_id;



            return String(examDeptId) === String(dept.id);



          });



        } catch { /* ignore fallback failure */ }



      }







      return {



        department: dept || null,



        exams: (exams || []).map((e: any) => ({



          ...e,



          totalQuestions: Number(e.questions_count || e.question_count || e.total_questions || 0) || 10,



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



  getByExam: async (examId: number | string): Promise<{ data: LeaderboardEntry[] }> => fetchAPI(`/leaderboard/exam/${examId}`),



  getUserPositions: async (userId: number | string): Promise<{ data: unknown }> => fetchAPI(`/leaderboard/user/${userId}`)



};







// ============================================================================



// EXAM API (Public)



// ============================================================================







export const examAPI = {



  listPublic: async (page = 1): Promise<PaginatedResponse<Exam>> => fetchAPI(`/exams/public?page=${page}`),



  getCategories: async (): Promise<{ categories: ExamCategory[] }> => fetchAPI('/exam-categories'),



  getCategoriesWithExams: async (): Promise<{ data: unknown[] }> => fetchAPI('/exam-categories/available-exams'),



  getByCategory: async (categoryId: number | string, page = 1): Promise<PaginatedResponse<Exam>> => {



    try {



      return await fetchAPI(`/exams/public/category/${categoryId}?page=${page}`);



    } catch (e: any) {



      if (e.message?.toLowerCase().includes('not found') || e.status === 404) {



        return { data: [], pagination: null } as unknown as PaginatedResponse<Exam>;



      }



      throw e;



    }



  },



  getById: async (id: number | string): Promise<{ exam: Exam }> => {



    const res = await fetchAPI<any>(`/exams/public/${id}`);



    const exam = res.data || res.exam || res;



    return { exam: exam as Exam };



  },



  getQuestions: async (id: number | string, mode?: string): Promise<ExamWithQuestions> => {



    const url = mode ? `/exams/public/${id}/questions?mode=${mode}` : `/exams/public/${id}/questions`;



    const res = await fetchAPI<any>(url);



    return res.data || res;



  },



  getDailyQuizzes: async (): Promise<{ exams: Exam[] }> => fetchAPI('/exams/daily-quizzes')



};







// ============================================================================



// EXAM ATTEMPT API (Authenticated)



// ============================================================================







export const attemptAPI = {



  start: async (examId: number | string, data?: StartAttemptRequest): Promise<StartAttemptResponse> => fetchAPI(`/exams/public/${examId}/start`, { method: 'POST', body: JSON.stringify(data || {}) }),



  submitAnswer: async (data: SubmitAnswerRequest): Promise<SubmitAnswerResponse> => fetchAPI('/student/answers/submit', { method: 'POST', body: JSON.stringify(data) }),



  submitExam: async (attemptId: number | string, data: SubmitExamRequest): Promise<SubmitExamResponse> => fetchAPI(`/exams/public/attempt/${attemptId}/submit`, { method: 'POST', body: JSON.stringify(data) }),



  getMyAttempts: async (): Promise<{ data: ExamAttempt[] }> => fetchAPI('/student/exam-attempts'),



  getMyAnswers: async (): Promise<{ data: unknown[] }> => fetchAPI('/student/answers'),



  getAnswerDetails: async (id: number | string): Promise<{ data: unknown }> => fetchAPI(`/student-answers/${id}`)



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







  // Question feedback



  submitQuestionFeedback: async (data: { question_id: number; exam_attempt_id?: number; feedback_type: string; comment?: string }): Promise<any> =>



    fetchAPI('/student/questions/feedback', { method: 'POST', body: JSON.stringify(data) }),







  // Testimonial



  submitTestimonial: async (data: { testimonial: string; rating: number; course_or_exam?: string }): Promise<any> =>



    fetchAPI('/student/testimonials', { method: 'POST', body: JSON.stringify(data) }),



};







// ============================================================================



// PAYMENT & SUBSCRIPTION API



// ============================================================================







export const paymentAPI = {



  getPlans: async (): Promise<{ plans: Plan[] }> => fetchAPI('/plans'),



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



  submitPaymentProof: async (data: any): Promise<any> => {



    let body: FormData;



    if (data instanceof FormData) {



      body = data;



    } else {



      body = new FormData();



      Object.keys(data).forEach(key => body.append(key, data[key]));



    }



    return fetchAPI('/payments/submit-proof', { method: 'POST', body });



  },



  submitProof: async (data: any): Promise<any> => {



    return paymentAPI.submitPaymentProof(data);



  },



  verify: async (reference: string): Promise<any> => fetchAPI(`/payments/verify/${reference}`),



  getMySubscription: async (): Promise<any> => fetchAPI('/subscriptions/my'),



  getMyPayments: async (): Promise<any> => fetchAPI('/payments/my'),



  getPaymentAccounts: async (): Promise<any> => fetchAPI('/payment-accounts')



};







// ============================================================================



// SCHOLARSHIP API



// ============================================================================







export const scholarshipAPI = {



  list: async (params?: any): Promise<PaginatedResponse<Scholarship>> => {



    const query = new URLSearchParams(params).toString();



    return fetchAPI(`/scholarships?${query}`);



  },



  getById: async (id: number | string): Promise<{ scholarship: Scholarship }> => fetchAPI(`/scholarships/${id}`)



};







export const scholarshipTypeAPI = {



  list: async (): Promise<{ data: ScholarshipType[] }> => fetchAPI('/scholarship-types'),



  getById: async (id: number | string): Promise<{ data: ScholarshipType }> => fetchAPI(`/scholarship-types/${id}`),



  getActive: async (): Promise<{ data: ScholarshipType[] }> => fetchAPI('/scholarship-types/active'),



  getWithScholarships: async (): Promise<{ data: ScholarshipType[] }> => fetchAPI('/scholarship-types/with-scholarships')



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



// MESSAGING API



// ============================================================================







export const messagingAPI = {



  getMessages: async (): Promise<{ messages: TutorMessage[] }> => fetchAPI('/messages'),



  sendMessage: async (data: MessageData): Promise<{ message: TutorMessage }> => fetchAPI('/messages/send', { method: 'POST', body: JSON.stringify(data) }),



  markAsRead: async (id: number | string): Promise<void> => fetchAPI(`/messages/${id}/read`, { method: 'PUT' })



};







// ============================================================================



// ADS API



// ============================================================================







export const adsAPI = {



  getActiveAds: async (placement: string = 'sidebar'): Promise<{ data: any[] }> => {



    try {



      const res = await fetchAPI<any>(`/ads/active/${placement}`);



      return { data: res.data || [] };



    } catch {



      return { data: [] };



    }



  }



};







// ============================================================================



// ADMIN API



// ============================================================================







export const adminAPI = {



  getDashboardStats: async () => fetchAPI('/admin/dashboard'),



  getUserStats: async () => fetchAPI('/admin/stats')



};







// ============================================================================



// OTHER APIS



// ============================================================================







export const studyMaterialAPI = {



  list: async (page = 1): Promise<any> => fetchAPI(`/study-materials?page=${page}`),



  getById: async (id: number | string): Promise<any> => fetchAPI(`/study-materials/${id}`),



  download: async (id: number | string): Promise<Blob> => {



    const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;



    const headers: Record<string, string> = { Accept: 'application/json' };



    if (token) headers['Authorization'] = `Bearer ${token}`;



    const res = await fetch(`${BASE_URL}/study-materials/${id}/download`, { headers });



    return res.blob();



  }



};







export const dailyQuizAPI = {



  list: async (): Promise<any> => fetchAPI('/exams/daily-quizzes'),



  getMyAnswers: async (): Promise<any> => fetchAPI('/student/daily-quiz-answers'),



  submitAnswer: async (dailyQuizId: number | string, data: any): Promise<any> => fetchAPI('/student/daily-quiz-answers', { method: 'POST', body: JSON.stringify({ daily_quiz_id: dailyQuizId, ...data }) })



};







export const templateAPI = {



  list: async (page: number = 1): Promise<any> => fetchAPI(`/templates?page=${page}`),



  getById: async (id: number | string): Promise<any> => fetchAPI(`/templates/${id}`),



  download: async (id: number | string): Promise<any> => fetchAPI(`/templates/${id}/download`, { method: 'POST' }),



  getMyDownloads: async (): Promise<any> => fetchAPI('/my-template-downloads')



};







export const tutorAPI = {



  getMarketplace: async (): Promise<any> => fetchAPI('/tutors/marketplace'),



  list: async (page = 1): Promise<any> => fetchAPI(`/tutors?page=${page}`)



};







export const feedbackAPI = {



  submit: async (data: FeedbackData): Promise<any> => fetchAPI('/feedback', { method: 'POST', body: JSON.stringify(data) })



};







export const questionAPI = {



  getRelated: async (questionId: number | string): Promise<any> => fetchAPI(`/questions/${questionId}/related`),



  explain: async (data: any): Promise<any> => fetchAPI('/ai/explain-question', { method: 'POST', body: JSON.stringify(data) })



};







export const topicAPI = {



  list: async (): Promise<any> => fetchAPI('/topics'),



  getById: async (id: number | string): Promise<any> => fetchAPI(`/topics/${id}`),



  getGrouped: async (): Promise<any> => fetchAPI('/topics/grouped'),



  getByCategory: async (categoryId: number | string): Promise<any> => fetchAPI(`/topics/category/${categoryId}`)



};







export const academicAPI = {



  getColleges: async (): Promise<any> => fetchAPI('/colleges'),



  getDepartments: async (): Promise<any> => fetchAPI('/departments'),



  getCollegeDepartments: async (collegeId: number | string): Promise<any> => fetchAPI(`/colleges/${collegeId}/departments`)



};







export const syncAPI = {



  syncExams: async (): Promise<any> => fetchAPI('/exams/sync', { method: 'POST' }),



  getStatus: async (): Promise<any> => fetchAPI('/sync/status')



};







export const quizAPI = {



  start: async (examId: number | string): Promise<any> => fetchAPI(`/quiz/exams/${examId}/start`, { method: 'POST' }),



  submit: async (examId: number | string, data: any): Promise<any> => fetchAPI(`/quiz/exams/${examId}/submit`, { method: 'POST', body: JSON.stringify(data) }),



  getHistory: async (): Promise<any> => fetchAPI('/quiz/history'),



  getLeaderboard: async (): Promise<any> => fetchAPI('/quiz/leaderboard')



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



    getCategories: async () => {



      const res = await examAPI.getCategories();



      return { data: res.categories || [] };



    },



    getExamQuestions: async (id: string | number) => {



      try {



        const res = await examAPI.getQuestions(id);



        // ExamWithQuestions has 'questions' property, but we unwrap safely



        const questions = (res as any).questions || (res as any).data || (Array.isArray(res) ? res : []);



        return { data: questions, error: undefined };



      } catch (e) {



        return { data: [], error: e instanceof Error ? e.message : String(e) };



      }



    },



    getExamAttempts: attemptAPI.getMyAttempts,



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



    submitAnswers: async (attemptId: string | number, answers: any) => {



      try {



        // Submit each answer individually



        const results = await Promise.allSettled(



          answers.map((answer: any) => attemptAPI.submitAnswer(answer))



        );



        const failed = results.filter(r => r.status === 'rejected');



        if (failed.length > 0) {



          console.warn('Some answers failed to submit:', failed);



        }



        return { success: true, submitted: results.length - failed.length, failed: failed.length };



      } catch (e) {



        console.error('Failed to submit answers:', e);



        return { success: false, error: e instanceof Error ? e.message : String(e) };



      }



    },



    submitFeedback: feedbackAPI.submit,



    getDashboardStats: indexAPI.getDashboardStats,



  },



  leaderboard: {



    getTop: leaderboardAPI.getTop,



    getAllTime: leaderboardAPI.getAllTime,



  },



  messaging: messagingAPI,



  payment: paymentAPI,



  blog: blogAPI,



  notification: notificationAPI,



  studyMaterials: studyMaterialAPI,



  dailyQuiz: dailyQuizAPI,



  templates: templateAPI,



  exam: examAPI,



  attempt: attemptAPI,



  quiz: quizAPI,



  tutor: tutorAPI,



  scholarship: scholarshipAPI,



  scholarshipType: scholarshipTypeAPI,



  feedback: feedbackAPI,



  question: questionAPI,



  topic: topicAPI,



  academic: academicAPI,



  sync: syncAPI,



  admin: adminAPI,



  ads: adsAPI,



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



      fetchAPI<any>(`/exams/public?search=${encodeURIComponent(query)}&page=${page}`),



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



