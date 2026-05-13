/**
 * React hooks for Ofijan API
 * Provides easy-to-use hooks for common API operations
 */

import { useState, useEffect, useCallback } from 'react';
import {
  authAPI,
  examAPI,
  attemptAPI,
  studentAPI,
  scholarshipAPI,
  blogAPI,
  leaderboardAPI,
  notificationAPI,
  paymentAPI,
  quizAPI,
  apiClient,
  studyMaterialAPI,
  dailyQuizAPI,
  templateAPI,
  tutorAPI,
  feedbackAPI,
} from '../lib/apiClient';
import type {
  Exam,
  ExamCategory,
  ExamAttempt,
  ExamWithQuestions,
  Post,
  Scholarship,
  LeaderboardEntry,
  Notification,
  Plan,
  User,
  DashboardStats,
  SubmitAnswerResponse,
  SubmitExamResponse,
  StartAttemptResponse,
} from '../lib/apiTypes';

// ============================================================================
// AUTH HOOKS
// ============================================================================

export function useAuth() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<Error | null>(null);

  useEffect(() => {
    const loadUser = async () => {
      const token = localStorage.getItem('token');
      if (!token) {
        setLoading(false);
        return;
      }

      try {
        const { user } = await authAPI.getProfile();
        setUser(user);
      } catch (err) {
        setError(err as Error);
        localStorage.removeItem('token');
      } finally {
        setLoading(false);
      }
    };

    loadUser();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authAPI.login({ email, password });
      setUser(response.user);
      return response;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const register = useCallback(async (name: string, email: string, password: string) => {
    setLoading(true);
    setError(null);
    try {
      const response = await authAPI.register({ name, email, password });
      setUser(response.user);
      return response;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const logout = useCallback(async () => {
    await authAPI.logout();
    setUser(null);
  }, []);

  const isAuthenticated = !!user;
  // Premium status is determined by active subscription, not role
  // Role can be: 'student' | 'teacher' | 'encoder' | 'admin'
  const isPremium = false; // Will be set based on subscription API response

  return {
    user,
    loading,
    error,
    login,
    register,
    logout,
    isAuthenticated,
    isPremium,
  };
}

// ============================================================================
// EXAM HOOKS
// ============================================================================

export function useExams() {
  const [exams, setExams] = useState<Exam[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
  });

  const fetchExams = useCallback(async (page = 1) => {
    setLoading(true);
    setError(null);
    try {
      const response = await examAPI.listPublic(page);
      setExams(response.data || []);
      setPagination({
        currentPage: response.current_page || 1,
        lastPage: response.last_page || 1,
        total: response.total || 0,
      });
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    exams,
    loading,
    error,
    pagination,
    fetchExams,
  };
}

export function useExamCategories() {
  const [categories, setCategories] = useState<ExamCategory[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchCategories = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await examAPI.getCategories();
      setCategories(response.categories || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  return {
    categories,
    loading,
    error,
    refetch: fetchCategories,
  };
}

export function useExam(examId: string | number | null) {
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<ExamWithQuestions | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchExam = useCallback(async () => {
    if (!examId) return;
    setLoading(true);
    setError(null);
    try {
      const [examRes, questionsRes] = await Promise.all([
        examAPI.getById(examId),
        examAPI.getQuestions(examId),
      ]);
      const examData = examRes.exam || (examRes as any).data;
       setExam(examData);
      setQuestions(questionsRes);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [examId]);

  useEffect(() => {
    fetchExam();
  }, [fetchExam]);

  return {
    exam,
    questions,
    loading,
    error,
    refetch: fetchExam,
  };
}

// ============================================================================
// EXAM ATTEMPT HOOKS
// ============================================================================

export function useExamAttempt() {
  const [attempt, setAttempt] = useState<StartAttemptResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const startAttempt = useCallback(async (
    examId: string | number,
    mode: 'study' | 'test' | 'gaming' = 'study',
    password?: string
  ) => {
    setLoading(true);
    setError(null);
    try {
      const response = await attemptAPI.start(examId, { mode, password });
      setAttempt(response);
      // Store attempt ID in session storage for recovery
      sessionStorage.setItem('currentAttemptId', String(response.attempt.id));
      return response;
    } catch (err) {
      const error = err as Error & { require_login?: boolean; require_premium?: boolean };
      setError(error);
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  const submitAnswer = useCallback(async (
    attemptId: number | string,
    questionId: number | string,
    selectedOption?: string,
    answerText?: string
  ) => {
    setLoading(true);
    try {
      const response = await attemptAPI.submitAnswer({
        attempt_id: Number(attemptId),
        question_id: Number(questionId),
        selected_option_id: selectedOption ? Number(selectedOption) : undefined,
        answer_text: answerText,
      });
      return response;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const submitExam = useCallback(async (
    attemptId: number | string,
    answers: { question_id: number; selected_option_id?: number; answer_text?: string }[],
    timeTaken?: number
  ): Promise<SubmitExamResponse> => {
    setLoading(true);
    setError(null);
    try {
      const response = await attemptAPI.submitExam(attemptId, {
        answers,
        time_taken: timeTaken,
      });
      // Clear attempt from session storage
      sessionStorage.removeItem('currentAttemptId');
      return response;
    } catch (err) {
      setError(err as Error);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  return {
    attempt,
    loading,
    error,
    startAttempt,
    submitAnswer,
    submitExam,
  };
}

export function useMyAttempts() {
  const [attempts, setAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchAttempts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await attemptAPI.getMyAttempts();
      setAttempts(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAttempts();
  }, [fetchAttempts]);

  return {
    attempts,
    loading,
    error,
    refetch: fetchAttempts,
  };
}

// ============================================================================
// STUDENT DASHBOARD HOOK
// ============================================================================

export function useStudentDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [recentAttempts, setRecentAttempts] = useState<ExamAttempt[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getDashboard();
      setStats(response.stats);
      setRecentAttempts(response.recent_attempts || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    stats,
    recentAttempts,
    loading,
    error,
    refetch: fetchDashboard,
  };
}

// ============================================================================
// SCHOLARSHIP HOOKS
// ============================================================================

export function useScholarships() {
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchScholarships = useCallback(async (params?: { include_inactive?: boolean }) => {
    setLoading(true);
    setError(null);
    try {
      const response = await scholarshipAPI.list(params);
      setScholarships(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchScholarships();
  }, [fetchScholarships]);

  return {
    scholarships,
    loading,
    error,
    refetch: fetchScholarships,
  };
}

// ============================================================================
// BLOG HOOKS
// ============================================================================

export function useBlogPosts(page = 1) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [pagination, setPagination] = useState({
    currentPage: 1,
    lastPage: 1,
    total: 0,
  });

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await blogAPI.list(page);
      setPosts(response.data || []);
      setPagination({
        currentPage: response.current_page || 1,
        lastPage: response.last_page || 1,
        total: response.total || 0,
      });
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  return {
    posts,
    loading,
    error,
    pagination,
    refetch: fetchPosts,
  };
}

export function useBlogPost(slug: string | null) {
  const [post, setPost] = useState<Post | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

   const fetchPost = useCallback(async () => {
     if (!slug) return;
     setLoading(true);
     setError(null);
     try {
       const post = await blogAPI.getBySlug(slug);
       if (post) {
         setPost(post);
       }
     } catch (err) {
       setError(err as Error);
     } finally {
       setLoading(false);
     }
   }, [slug]);

  useEffect(() => {
    fetchPost();
  }, [fetchPost]);

  return {
    post,
    loading,
    error,
    refetch: fetchPost,
  };
}

// ============================================================================
// LEADERBOARD HOOKS
// ============================================================================

export function useLeaderboard(type: 'all-time' | 'daily' | 'weekly' | 'monthly' = 'all-time') {
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchLeaderboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      let response;
      switch (type) {
        case 'daily':
          response = await leaderboardAPI.getDaily();
          break;
        case 'weekly':
          response = await leaderboardAPI.getWeekly();
          break;
        case 'monthly':
          response = await leaderboardAPI.getMonthly();
          break;
        default:
          response = await leaderboardAPI.getAllTime();
      }
      setEntries(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, [type]);

  useEffect(() => {
    fetchLeaderboard();
  }, [fetchLeaderboard]);

  return {
    entries,
    loading,
    error,
    refetch: fetchLeaderboard,
  };
}

// ============================================================================
// NOTIFICATION HOOKS
// ============================================================================

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [notifRes, countRes] = await Promise.all([
        notificationAPI.list(),
        notificationAPI.getUnreadCount(),
      ]);
      setNotifications(notifRes.notifications || []);
      setUnreadCount(countRes.count || 0);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  const markAsRead = useCallback(async (id: number | string) => {
    try {
      await notificationAPI.markAsRead(id);
      setNotifications(prev =>
        prev.map(n => (n.id === id ? { ...n, is_read: true } : n))
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Failed to mark notification as read', err);
    }
  }, []);

  const markAllAsRead = useCallback(async () => {
    try {
      await notificationAPI.markAllAsRead();
      setNotifications(prev => prev.map(n => ({ ...n, is_read: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Failed to mark all notifications as read', err);
    }
  }, []);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refetch: fetchNotifications,
    markAsRead,
    markAllAsRead,
  };
}

// ============================================================================
// PAYMENT HOOKS
// ============================================================================

export function useSubscriptionPlans() {
  const [plans, setPlans] = useState<Plan[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPlans = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await paymentAPI.getPlans();
      setPlans(response.plans || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlans();
  }, [fetchPlans]);

  return {
    plans,
    loading,
    error,
    refetch: fetchPlans,
  };
}

export function useMySubscription() {
  const [subscription, setSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSubscription = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await paymentAPI.getMySubscription();
      setSubscription(response.subscription);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  return {
    subscription,
    loading,
    error,
    refetch: fetchSubscription,
    isActive: subscription?.status === 'active',
  };
}

// ============================================================================
// STUDENT DASHBOARD HOOKS
// ============================================================================

export function useFullStudentDashboard() {
  const [dashboardData, setDashboardData] = useState<import('../lib/apiTypes').StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchDashboard = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getFullDashboard();
      setDashboardData(response);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  return {
    dashboardData,
    loading,
    error,
    refetch: fetchDashboard,
  };
}

export function useStudentPerformance() {
  const [performance, setPerformance] = useState<import('../lib/apiTypes').StudentPerformanceStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchPerformance = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getMyPerformance();
      setPerformance(response.data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPerformance();
  }, [fetchPerformance]);

  return {
    performance,
    loading,
    error,
    refetch: fetchPerformance,
  };
}

export function useTopicPerformance() {
  const [topics, setTopics] = useState<import('../lib/apiTypes').TopicPerformance[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchTopics = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getTopicPerformance();
      setTopics(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTopics();
  }, [fetchTopics]);

  return {
    topics,
    loading,
    error,
    refetch: fetchTopics,
  };
}

export function useQuestionTypeAnalysis() {
  const [analysis, setAnalysis] = useState<import('../lib/apiTypes').QuestionTypeAnalysis[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchAnalysis = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getQuestionTypeAnalysis();
      setAnalysis(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAnalysis();
  }, [fetchAnalysis]);

  return {
    analysis,
    loading,
    error,
    refetch: fetchAnalysis,
  };
}

export function useChallengeQuestions() {
  const [questions, setQuestions] = useState<import('../lib/apiTypes').ChallengeQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getChallengeQuestions();
      setQuestions(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuestions();
  }, [fetchQuestions]);

  return {
    questions,
    loading,
    error,
    refetch: fetchQuestions,
  };
}

export function useActivitySummary() {
  const [summary, setSummary] = useState<import('../lib/apiTypes').StudentActivitySummary | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.student.getActivitySummary();
      setSummary(response.data);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSummary();
  }, [fetchSummary]);

  return {
    summary,
    loading,
    error,
    refetch: fetchSummary,
  };
}

export function useStudyMaterials() {
  const [materials, setMaterials] = useState<import('../lib/apiTypes').StudyMaterial[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchMaterials = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.studyMaterials.list();
      setMaterials(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchMaterials();
  }, [fetchMaterials]);

  return {
    materials,
    loading,
    error,
    refetch: fetchMaterials,
  };
}

export function useDailyQuizzes() {
  const [quizzes, setQuizzes] = useState<import('../lib/apiTypes').DailyQuiz[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchQuizzes = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.dailyQuiz.list();
      setQuizzes(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchQuizzes();
  }, [fetchQuizzes]);

  return {
    quizzes,
    loading,
    error,
    refetch: fetchQuizzes,
  };
}

export function useTemplates() {
  const [templates, setTemplates] = useState<{ id: number; title: string; thumbnail?: string; category?: string; is_premium?: boolean }[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

  const fetchTemplates = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await apiClient.templates.list();
      setTemplates(response.data || []);
    } catch (err) {
      setError(err as Error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTemplates();
  }, [fetchTemplates]);

  return {
    templates,
    loading,
    error,
    refetch: fetchTemplates,
  };
}

// Re-export API modules for direct use
export {
  authAPI,
  examAPI,
  attemptAPI,
  studentAPI,
  scholarshipAPI,
  blogAPI,
  leaderboardAPI,
  notificationAPI,
  paymentAPI,
  quizAPI,
  apiClient,
  studyMaterialAPI,
  dailyQuizAPI,
  templateAPI,
  tutorAPI,
  feedbackAPI,
};
