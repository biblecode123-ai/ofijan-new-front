import { apiClient, fetchAPI } from "@shared/lib/apiClient";
import type { StudyPlan, StudyPlanDashboard, StudyPlanAdaptiveSummary, StudyPlanFeasibility, StudyPlanNotificationPreferences, StudyPlanTask } from "@shared/lib/apiTypes";
import { mapProgressMetrics, type StudentProgressMetrics } from "./progressMetrics";

export type { StudentProgressMetrics } from "./progressMetrics";

export interface StudyPlanCreatePayload {
  title?: string;
  goal_type: "Exit Exam" | "Entrance Exam" | "Final Exam" | "Mid Exam" | "Personal Study" | string;
  department_id: number | string;
  department_name: string;
  exam_type?: string;
  blueprint_id?: number | string;
  chapter_name?: string;
  topic_name?: string;
  exam_date: string | null;
  daily_hours: number;
  /** Optional stream (natural/social) — required by the backend for entrance exams. */
  stream?: string;
  weekly_schedule?: Record<string, { enabled: boolean; start: string; end: string }>;
}

/** Map the wizard's human-readable goal to the backend's `purpose` enum. */
/** Day name → backend day_of_week (Carbon: 0=Sunday … 6=Saturday). */
const DAY_TO_INDEX: Record<string, number> = {
  Sunday: 0,
  Monday: 1,
  Tuesday: 2,
  Wednesday: 3,
  Thursday: 4,
  Friday: 5,
  Saturday: 6,
};

/** Convert the wizard's weekly_schedule into the backend's availabilities[] contract. */
function weeklyScheduleToAvailabilities(
  weeklySchedule?: Record<string, { enabled: boolean; start: string; end: string }>,
): { day_of_week: number; start_time: string; end_time: string }[] {
  if (!weeklySchedule) return [];
  return Object.entries(weeklySchedule)
    .filter(([, slot]) => slot?.enabled && slot.start && slot.end)
    .map(([day, slot]) => ({
      day_of_week: DAY_TO_INDEX[day] ?? 0,
      start_time: slot.start,
      end_time: slot.end,
    }));
}

export interface AdaptiveRevisionItem {
  id: string;
  topic_name: string;
  accuracy: number;
  reason: string;
  recommended_questions: number;
}



export interface StudentLearningInsights {
  available?: boolean;
  reason?: string;
  data_quality?: { graded_answer_events?: number; distinct_questions_attempted?: number; published_questions_available?: number; curriculum_tag_coverage_percentage?: number | null; scope?: string; suppressed_metrics?: Record<string, string> };
  mastery?: {
    by_course?: Array<{ id: number; name: string; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string }>;
    by_chapter?: Array<{ id: number; name: string; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string }>;
    by_topic?: Array<{ id: number; name: string; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string; sample_status?: string }>;
    by_subtopic?: Array<{ id: number; name: string; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string }>;
    weakest_topics?: Array<{ id: number; name: string; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string; sample_status?: string }>;
    hidden_weak_subtopics?: Array<{ id: number; name: string; topic_id: number | null; attempted_questions: number; accuracy_percentage: number | null; mastery_status: string }>;
  };
  bloom?: {
    by_level?: Array<{ level: string; attempted_questions: number; correct: number; accuracy_percentage: number | null; sample_status: string }>;
    by_course?: Array<{
      course_id: number;
      course_name: string;
      levels: Array<{ level: string; attempted_questions: number; correct: number; accuracy_percentage: number | null; sample_status: string }>;
    }>;
    unclassified_questions?: number;
    weakest_level?: { level: string; accuracy_percentage: number | null; attempted_questions: number } | null;
    strongest_level?: { level: string; accuracy_percentage: number | null; attempted_questions: number } | null;
    next_level_to_practice?: string | null;
  };
  learning_gaps?: {
    status?: string; gap_count?: number; found_count?: number; practising_count?: number; fixed_count?: number;
    gaps?: Array<{ objective_type: string; objective_id: number; objective_name: string; status: string; evidence?: { detection_questions?: number; detection_accuracy_percentage?: number }; practice?: { new_questions_answered?: number; questions_required?: number; qualification_accuracy_percentage?: number | null } }>;
  };
  readiness?: {
    status?: string;
    label?: string;
    score?: number | null;
    readiness_percentage?: number | null;
    measured_portion_mastery?: number | null;
    assessed_blueprint_weight_percentage?: number;
    evidence_sufficient?: boolean;
    minimum_questions_per_course?: number;
    unassessed_courses?: string[];
    coverage_percentage?: number | null;
    questions_attempted?: number;
    assessed_courses?: number;
    total_courses?: number;
    assessed_topics?: number;
    total_topics?: number;
    minimum_questions_required?: number;
    minimum_assessed_topics_required?: number;
    coverage?: { coverage_percentage?: number | null };
    course_breakdown?: Array<{
      course_id: number;
      course_name: string;
      weight_percentage: number;
      mastery_percentage: number | null;
      coverage_percentage: number | null;
      attempted_questions: number;
      available_questions: number;
      sample_status: string;
      evidence_status: string;
    }>;
    reason?: string;
  };
  next_actions?: Array<{ course_id?: number; course_name?: string; topic_id?: number; topic_name?: string; mastery_percentage?: number | null; coverage_percentage?: number | null; weight_percentage?: number | null; potential_gain_points?: number | null; reason?: string }>;
}

export const studyPlanApi = {
  /** Load the student's active plan and all scheduled tasks. */
  getCurrentStudyPlan: async (): Promise<{
    plan: StudyPlan | null;
    plans: StudyPlan[];
    tasks: StudyPlanTask[];
    dashboard?: StudyPlanDashboard;
  }> => {
    const [dashRes, listRes] = await Promise.allSettled([
      apiClient.studyPlan.getDashboard(),
      apiClient.studyPlan.list(),
    ]);
    const dashboard = dashRes.status === "fulfilled" ? dashRes.value.data : undefined;
    const plans = listRes.status === "fulfilled" ? listRes.value.data : [];
    if (dashRes.status === "rejected" && listRes.status === "rejected") throw dashRes.reason;

    const isExitExam = (p: StudyPlan | null | undefined) =>
      Boolean(p && (p.purpose === "exit_exam" || p.goal_type === "Exit Exam" || p.exam_type === "Exit Exam"));
    const exitExamPlans = plans.filter((p) => isExitExam(p));
    let plan =
      exitExamPlans.find((p) => p.status === "active") ||
      exitExamPlans[0] ||
      (isExitExam(dashboard?.active_plan) ? dashboard?.active_plan : null) ||
      (isExitExam(dashboard?.plan) ? dashboard?.plan : null) ||
      null;

    let tasks: StudyPlanTask[] = [];
    if (plan) {
      try {
        const detail = await apiClient.studyPlan.get(plan.id);
        if (detail.data) plan = detail.data;
      } catch {
        // The plan list still provides enough data to show a truthful summary.
      }
      tasks = await apiClient.studyPlan.getTasks(plan.id).then((r) => r.data);
      const planTargets = plan.targets || [];
      tasks = tasks.map((task) => {
        const linkedTarget = planTargets.find(
          (target) => String(target.id) === String(task.study_plan_target_id),
        );
        const targetId = task.target?.id ?? linkedTarget?.id;
        const mergedTarget = targetId != null
          ? {
              ...(linkedTarget || {}),
              ...(task.target || {}),
              id: targetId,
              course: task.target?.course || linkedTarget?.course || null,
              chapter: task.target?.chapter || linkedTarget?.chapter || null,
              topic: task.target?.topic || linkedTarget?.topic || null,
              subTopic: task.target?.subTopic || linkedTarget?.subTopic || null,
            }
          : null;
        return { ...task, target: mergedTarget };
      });
      plan.tasks = tasks;
      plan.total_tasks = tasks.length;
      const completedCount = tasks.filter((t) => t.status === "completed").length;
      const completionEligibleTasks = tasks.filter((t) => t.status !== "skipped" && t.status !== "unscheduled");
      plan.completed_tasks = completedCount;
      plan.progress_percentage = completionEligibleTasks.length
        ? Math.round((completedCount / completionEligibleTasks.length) * 100)
        : 0;
    }
    return { plan, plans, tasks, dashboard };
  },

  /** Create an Exit Exam plan. The backend creates tasks during plan creation;
   * calling generateTasks afterward would unnecessarily rebuild that schedule. */
  createStudyPlan: async (payload: StudyPlanCreatePayload): Promise<{ plan: StudyPlan; tasks: StudyPlanTask[] }> => {
    const availabilities = weeklyScheduleToAvailabilities(payload.weekly_schedule);
    if (availabilities.length === 0) throw new Error("Choose at least one study day before creating your plan.");

    const res = await apiClient.studyPlan.create({
      title: payload.title || `${payload.department_name} Exit Exam Study Plan`,
      purpose: "exit_exam",
      exam_date: payload.exam_date || null,
      department_id: payload.department_id,
      availabilities,
    });
    if (!res.data) throw new Error("The study plan could not be created. Please try again.");

    const plan = res.data;
    let tasks: StudyPlanTask[] = Array.isArray(plan.tasks) ? plan.tasks : [];
    try {
      tasks = await apiClient.studyPlan.getTasks(plan.id).then((r) => r.data);
    } catch {
      // Keep the tasks returned by the create endpoint; never invent a local schedule.
    }
    plan.tasks = tasks;
    plan.total_tasks = tasks.length;
    const completedCount = tasks.filter((t) => t.status === "completed").length;
    const completionEligibleTasks = tasks.filter((t) => t.status !== "skipped" && t.status !== "unscheduled");
    plan.completed_tasks = completedCount;
    plan.progress_percentage = completionEligibleTasks.length
      ? Math.round((completedCount / completionEligibleTasks.length) * 100)
      : 0;
    return { plan, tasks };
  },

  /** Return only tasks scheduled for the student's local calendar day. */
  getTodayTasks: async (tasks?: StudyPlanTask[]): Promise<StudyPlanTask[]> => {
    const now = new Date();
    const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
    const source = tasks ?? (await studyPlanApi.getCurrentStudyPlan()).tasks;
    return source.filter((task) => task.status !== "unscheduled" && task.scheduled_date === today);
  },

  /** Mark complete only after the backend confirms success. */
  completeTask: async (taskId: number | string): Promise<boolean> => {
    await apiClient.studyPlan.completeTask(taskId);
    return true;
  },

  /** Mark skipped only after the backend confirms success. */
  skipTask: async (taskId: number | string): Promise<boolean> => {
    await apiClient.studyPlan.skipTask(taskId);
    return true;
  },

  /** Create a topic-scoped practice quiz for a scheduled task. */
  generateQuiz: async (taskId: number | string, size: 5 | 10 | 20 = 5) =>
    apiClient.studyPlan.generateQuiz(taskId, size),

  /** Submit the current quiz and return its measured score. */
  submitQuiz: async (quizId: number | string, answers: { question_id: number; selected_option_id: number | null }[]) =>
    apiClient.studyPlan.submitQuiz(quizId, answers),

  /** Load reviewed answers and question explanations. */
  getQuizResult: async (quizId: number | string) =>
    apiClient.studyPlan.getQuizResult(quizId),

  getNotificationPreferences: async (): Promise<StudyPlanNotificationPreferences> => {
    const response = await fetchAPI<{ success: boolean; data: StudyPlanNotificationPreferences }>(
      "/study-plan-notification-preferences",
    );
    return response.data;
  },

  updateNotificationPreferences: async (
    preferences: Partial<StudyPlanNotificationPreferences>,
  ): Promise<StudyPlanNotificationPreferences> => {
    const response = await fetchAPI<{ success: boolean; data: StudyPlanNotificationPreferences }>(
      "/study-plan-notification-preferences",
      { method: "PUT", body: JSON.stringify(preferences) },
    );
    return response.data;
  },

  /** Recalculate workload capacity against the current plan and availability. */
  getFeasibility: async (planId: number | string): Promise<StudyPlanFeasibility> => {
    const response = await fetchAPI<{ success: boolean; data: StudyPlanFeasibility }>(
      `/study-plans/${planId}/feasibility`,
    );
    return response.data;
  },

  /** Load evidence-based topic mastery for the selected study plan. */
  getAdaptiveSummary: async (planId: number | string): Promise<StudyPlanAdaptiveSummary & { learning_evidence?: StudentLearningInsights }> =>
    apiClient.studyPlan.getAdaptiveSummary(planId) as Promise<StudyPlanAdaptiveSummary & { learning_evidence?: StudentLearningInsights }>,

  /** Reorganize unfinished sessions around availability and weak topics. */
  replanStudyPlan: async (planId: number | string) =>
    apiClient.studyPlan.replan(planId),

  /** Analytics with no fabricated fallback values. */
  getProgressMetrics: async (): Promise<StudentProgressMetrics> => {
    try {
      const analytics = await apiClient.studyPlan.getAnalyticsOverview();
      return mapProgressMetrics(analytics.data);
    } catch {
      return { completed_topics: 0, total_topics: 0, questions_solved: 0, average_accuracy: 0, strong_areas: [], weak_areas: [] };
    }
  },

  /** Return only recommendations supported by recorded mastery data. */
  getAdaptiveRecommendations: async (): Promise<AdaptiveRevisionItem[]> => {
    try {
      const [topics, courses] = await Promise.all([
        apiClient.studyPlan.getMasteryByTopic(),
        apiClient.studyPlan.getMasteryByCourse(),
      ]);
      return [...(topics.data || []), ...(courses.data || [])]
        .map((item: Record<string, unknown>, index) => {
          const accuracy = Number(item.accuracy ?? item.mastery_level);
          if (!Number.isFinite(accuracy)) return null;
          return {
            id: String(item.topic_id ?? item.course_id ?? index),
            topic_name: String(item.topic_name ?? item.course_name ?? "Learning area"),
            accuracy,
            reason: accuracy < 50 ? "Measured accuracy is below 50%." : "This area may benefit from another revision cycle.",
            recommended_questions: accuracy < 50 ? 20 : 10,
          };
        })
        .filter((item): item is AdaptiveRevisionItem => item !== null && item.accuracy < 70)
        .sort((a, b) => a.accuracy - b.accuracy);
    } catch {
      return [];
    }
  },

};
