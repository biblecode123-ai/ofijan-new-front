// Student insights API client.
import { API_BASE_URL_WITH_VERSION } from './config';

const base = () => `${API_BASE_URL_WITH_VERSION}/insights`;

async function studentReq(path: string, options?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(`${API_BASE_URL_WITH_VERSION}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

async function req(path: string, options?: RequestInit) {
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const res = await fetch(`${base()}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`Request failed: ${res.status}`);
  return res.json();
}

// Keep this object formatted as normal TypeScript source (not escaped newline text).
export const insightsApi = {
  learningInsights: () => studentReq('/student/learning-insights'),
  overview: () => req('/overview'),
  mastery: (params?: Record<string, any>) => req(`/mastery?${new URLSearchParams(params as any).toString()}`),
  coverage: (params?: Record<string, any>) => req(`/coverage?${new URLSearchParams(params as any).toString()}`),
  bloom: () => req('/bloom'),
  bloomPractice: (level: string, questionIds: number[]) => req('/bloom/practice-questions', { method: 'POST', body: JSON.stringify({ level, question_ids: questionIds }) }),
  difficulty: () => req('/difficulty'),
  mistakes: () => req('/mistakes'),
  readiness: (params?: Record<string, any>) => req(`/readiness?${new URLSearchParams(params as any).toString()}`),
  recommendations: () => req('/recommendations'),
  weeklyReports: (page = 1) => req(`/weekly-reports?page=${page}`),
  weeklyReport: (id: number) => req(`/weekly-reports/${id}`),
  attempts: (page = 1) => req(`/attempts?page=${page}`),
  standaloneAttempts: (page = 1) => req(`/standalone-attempts?page=${page}`),
  peerComparison: () => req('/peer-comparison'),
  courseInventory: (courseId?: number) => req(`/course-inventory${courseId ? `?course_id=${courseId}` : ''}`),
  startNewCoursePractice: (courseId: number) => studentReq(`/practice/course/${courseId}/new/start`, { method: 'POST', body: JSON.stringify({}) }),
  studyPlanProgress: (planId?: number) => req(`/study-plan/progress${planId ? `?plan_id=${planId}` : ''}`),
  studyPlanReorder: (planId?: number) => req(`/study-plan/reorder${planId ? `?plan_id=${planId}` : ''}`),
  studyPlanExamDate: (planId?: number) => req(`/study-plan/exam-date${planId ? `?plan_id=${planId}` : ''}`),
  goalProgress: (planId?: number) => req(`/goals/progress${planId ? `?plan_id=${planId}` : ''}`),
  forgottenTopics: () => req('/engagement/forgotten-topics'),
  processReminders: () => req('/engagement/reminders/process', { method: 'POST' }),
  departmentAverage: () => req('/department-average'),
  universityComparison: () => req('/university-comparison'),
  examResults: () => req('/exam-results'),
  submitExamResult: (data: any) => req('/exam-results', { method: 'POST', body: JSON.stringify(data) }),
};
