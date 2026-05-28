import useSWR, { mutate } from 'swr';
import { studentAPI, leaderboardAPI, studyMaterialAPI, dailyQuizAPI, examAPI, indexAPI } from '../lib/apiClient';
import type { 
  StudentDashboardData, 
  StudentPerformanceStats, 
  TopicPerformance, 
  QuestionTypeAnalysis, 
  StudentActivitySummary,
  LeaderboardEntry,
  StudyMaterial,
  DailyQuiz
} from '../lib/apiTypes';

/**
 * Optimized hooks using SWR for caching, deduplication, and revalidation.
 */

// Global fetcher wrapper
const fetcher = <T>(fn: () => Promise<T>) => fn();

// --- Student Dashboard Hooks ---

export function useDashboardStats() {
  const { data, error, isLoading } = useSWR<StudentDashboardData>(
    'student/dashboard/full',
    () => studentAPI.getFullDashboard(),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000, // 1 minute cache
      onError: (err) => {
        console.warn('Dashboard stats error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return {
    dashboardData: data,
    loading: isLoading,
    error,
    refetch: () => mutate('student/dashboard/full')
  };
}

export function usePerformance() {
  const { data, error, isLoading } = useSWR<StudentPerformanceStats>(
    'student/performance',
    () => studentAPI.getMyPerformance().then(res => res.data),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
      onError: (err) => {
        console.warn('Performance data error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { performance: data, loading: isLoading, error };
}

export function useTopics() {
  const { data, error, isLoading } = useSWR<TopicPerformance[]>(
    'student/topics',
    () => studentAPI.getTopicPerformance().then(res => res.data || []),
    {
      revalidateOnFocus: false,
      dedupingInterval: 120000, // 2 minute cache for topics
      onError: (err) => {
        console.warn('Topics data error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { topics: data, loading: isLoading, error };
}

export function useQuestionAnalysis() {
  const { data, error, isLoading } = useSWR<QuestionTypeAnalysis[]>(
    'student/question-analysis',
    () => studentAPI.getQuestionTypeAnalysis().then(res => res.data || []),
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000, // 5 minute cache
      onError: (err) => {
        console.warn('Question analysis error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { analysis: data, loading: isLoading, error };
}

export function useActivity() {
  const { data, error, isLoading } = useSWR<StudentActivitySummary>(
    'student/activity-summary',
    () => studentAPI.getActivitySummary().then(res => res.data),
    {
      revalidateOnFocus: true,
      dedupingInterval: 30000, // 30 second cache
      onError: (err) => {
        console.warn('Activity summary error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { summary: data, loading: isLoading, error };
}

// --- Leaderboard Hooks ---

export function useTopPlayers(limit = 10) {
  const { data, error, isLoading } = useSWR<LeaderboardEntry[]>(
    `leaderboard/top/${limit}`,
    () => leaderboardAPI.getTop().then(res => res.data || []),
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000, // 5 minute cache
      onError: (err) => {
        console.warn('Leaderboard error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { topPlayers: data, loading: isLoading, error };
}

// --- Study Content Hooks ---

export function useDailyQuizzes() {
  const { data, error, isLoading } = useSWR<DailyQuiz[]>(
    'exams/daily-quizzes',
    () => dailyQuizAPI.list().then((res: any) => res.data || []),
    {
      revalidateOnFocus: false,
      dedupingInterval: 600000, // 10 minute cache
      onError: (err) => {
        console.warn('Daily quizzes error:', err);
      },
      shouldRetryOnError: false,
    }
  );

  return { quizzes: data, loading: isLoading, error };
}

export function useMaterials() {
  const { data, error, isLoading } = useSWR<StudyMaterial[]>(
    'study-materials',
    () => studyMaterialAPI.list().then((res: any) => res.data || []),
    {
      revalidateOnFocus: false,
      dedupingInterval: 3600000, // 1 hour cache
    }
  );

  return { materials: data, loading: isLoading, error };
}

// --- Exam Category Hooks ---

export function useExamsByCategory(slug: string, page = 1) {
  const { data, error, isLoading, isValidating } = useSWR(
    slug ? `exams/category/${slug}/page/${page}` : null,
    () => examAPI.getByCategory(slug, page),
    {
      revalidateOnFocus: false,
      dedupingInterval: 300000, // 5 minute cache
      keepPreviousData: true,
      onError: (err) => {
        // Suppress 404 errors for categories that don't exist on backend
        // The CategoryExamsPage has a fallback mechanism
        if (err?.message?.toLowerCase().includes('not found') || err?.status === 404) {
          return;
        }
      },
      shouldRetryOnError: false, // Don't retry on 404s
    }
  );

  return { 
    res: data, 
    loading: isLoading, 
    validating: isValidating,
    error,
    mutate: () => mutate(`exams/category/${slug}/page/${page}`)
  };
}
