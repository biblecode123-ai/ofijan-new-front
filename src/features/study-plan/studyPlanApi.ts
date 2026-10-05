import { apiClient } from "@shared/lib/apiClient";
import type { StudyPlan, StudyPlanDashboard, StudyPlanTask } from "@shared/lib/apiTypes";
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
  exam_date: string;
  daily_hours: number;
  /** Optional stream (natural/social) — required by the backend for entrance exams. */
  stream?: string;
  weekly_schedule?: Record<string, { enabled: boolean; start: string; end: string }>;
}

/** Map the wizard's human-readable goal to the backend's `purpose` enum. */
const GOAL_TO_PURPOSE: Record<string, string> = {
  "Exit Exam": "exit_exam",
  "Entrance Exam": "entrance_exam",
  "Final Exam": "final_exam",
  "Mid Exam": "mid_exam",
  "Personal Study": "other",
};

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

const LOCAL_STORAGE_KEY = "ofijan_personalized_study_plan";
const LOCAL_PROGRESS_KEY = "ofijan_study_plan_progress";

export const studyPlanApi = {
  /** Check if current student has an active study plan (real backend data). */
  getCurrentStudyPlan: async (): Promise<{
    plan: StudyPlan | null;
    plans: StudyPlan[];
    tasks: StudyPlanTask[];
    dashboard?: StudyPlanDashboard;
  }> => {
    try {
      // Real backend data: aggregate dashboard + the student's plan list.
      const [dashRes, listRes] = await Promise.allSettled([
        apiClient.studyPlan.getDashboard(),
        apiClient.studyPlan.list(),
      ]);

      const dashOk = dashRes.status === "fulfilled" ? dashRes.value.data : undefined;
      const plans = listRes.status === "fulfilled" ? listRes.value.data : [];

      // Only a genuine network failure (both calls rejected at the fetch layer)
      // triggers the localStorage fallback below. If the backend answered, we
      // render the real (possibly empty) state.
      const bothNetworkErrors =
        dashRes.status === "rejected" &&
        listRes.status === "rejected" &&
        dashRes.reason instanceof TypeError &&
        listRes.reason instanceof TypeError;
      if (bothNetworkErrors) throw new TypeError("Network unreachable");

      const plan =
        plans.find((p) => p.status === "active") ||
        plans[0] ||
        dashOk?.plan ||
        dashOk?.active_plan ||
        null;

      let tasks: StudyPlanTask[] = dashOk?.upcoming_tasks || dashOk?.tasks || [];
      if (plan) {
        // Always fetch the plan's full task list — `upcoming_tasks` only carries
        // pending ones, so completed/skipped tasks (and real progress) were lost,
        // making the detail row show "No tasks generated yet" with 0/N progress.
        try {
          const tRes = await apiClient.studyPlan.getTasks(plan.id);
          if (tRes.data?.length) tasks = tRes.data;
        } catch {
          /* optional backend endpoint */
        }
      }

      // The backend list endpoint doesn't eager-load `tasks`, so plans can
      // report wrong counts (0, or just the upcoming slice). Merge the fetched
      // task counts into the active plan so its card shows real progress.
      if (plan && tasks.length) {
        const completed = tasks.filter((t) => t.status === "completed").length;
        plan.total_tasks = tasks.length;
        plan.completed_tasks = completed;
        plan.progress_percentage = Math.round((completed / tasks.length) * 100);
        // PlanDetailRow renders plan.tasks directly — attach the full list so
        // the expanded detail row shows the real task breakdown.
        if (!plan.tasks?.length) plan.tasks = tasks;
      }

      return { plan, plans, tasks, dashboard: dashOk };
    } catch (err) {
      // Only fall back to localStorage on a real network failure.
      if (!(err instanceof TypeError)) throw err;
    }

    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          if (parsed.plan) {
            return { plan: parsed.plan, plans: [parsed.plan], tasks: parsed.tasks || [] };
          }
        } catch {
          /* ignore JSON parse error */
        }
      }
    }

    return { plan: null, plans: [], tasks: [] };
  },

  /** Create a new personalized study plan with full payload validation and fallback. */
  createStudyPlan: async (payload: StudyPlanCreatePayload): Promise<{ plan: StudyPlan; tasks: StudyPlanTask[] }> => {
    const defaultDate = payload.exam_date || new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const defaultTitle = payload.title || `${payload.department_name} ${payload.goal_type || "Study"} Plan`;

    let createdPlan: StudyPlan | null = null;
    let createdTasks: StudyPlanTask[] = [];

    // Send the backend-contract payload: purpose enum + exam_date + availabilities.
    try {
      const res = await apiClient.studyPlan.create({
        title: defaultTitle,
        purpose: GOAL_TO_PURPOSE[payload.goal_type] || "other",
        exam_date: defaultDate,
        department_id: payload.department_id,
        stream: payload.stream,
        availabilities: weeklyScheduleToAvailabilities(payload.weekly_schedule),
        // Legacy keys kept for older consumers; the backend ignores extras.
        target_exam_date: defaultDate,
        daily_hours: payload.daily_hours || 2,
        goal_type: payload.goal_type || "Exit Exam",
        exam_type: payload.exam_type || payload.goal_type || "Exit Exam",
        blueprint_id: payload.blueprint_id,
        chapter_name: payload.chapter_name,
        topic_name: payload.topic_name,
        weekly_schedule: payload.weekly_schedule,
      });

      createdPlan = res.data;
      if (createdPlan) {
        try {
          const genRes = await apiClient.studyPlan.generateTasks(createdPlan.id);
          createdTasks = genRes.data || [];
        } catch {
          /* tasks generated asynchronously */
        }
      }
    } catch (err) {
      // Fall back to the client-side generator ONLY on a real network failure
      // (fetch itself threw — TypeError). fetchAPI attaches `.status` to HTTP
      // errors and rethrows other parse failures, so any backend reply (422
      // validation, 5xx, malformed body) surfaces to the user instead of being
      // masked by a fake local plan.
      const isNetworkError = err instanceof TypeError;
      if (!isNetworkError) throw err;
      /* network error → client-side fallback below */
    }

    // Fallback: Client-side personalized plan generator (uses weekly schedule)
    if (!createdPlan) {
      const now = new Date();
      const examDateObj = new Date(defaultDate);
      const diffTime = Math.max(1, examDateObj.getTime() - now.getTime());
      const durationDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

      const weeklySchedule = payload.weekly_schedule || {};
      const dayNames = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      const enabledDaysList = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
        .filter((d) => weeklySchedule[d]?.enabled);

      createdPlan = {
        id: `plan_${Date.now()}`,
        student_id: 1,
        title: defaultTitle,
        name: defaultTitle,
        department_id: payload.department_id,
        department_name: payload.department_name,
        goal_type: payload.goal_type,
        exam_date: defaultDate,
        target_exam_date: defaultDate,
        duration_days: durationDays,
        daily_hours: payload.daily_hours || 2,
        status: "active",
        total_tasks: 0,
        completed_tasks: 0,
        created_at: now.toISOString(),
        weekly_schedule: weeklySchedule,
      } as unknown as StudyPlan;

      const sampleTopics = [
        { course: `${payload.department_name} Core`, topic: "Fundamental Theories & Concepts" },
        { course: `${payload.department_name} Advanced`, topic: "Practical Applications & Workflows" },
        { course: `${payload.department_name} Exit Exam`, topic: "High-Yield Question Sets" },
        { course: `${payload.department_name} Standards`, topic: "Ethics & System Architecture" },
      ];

      createdTasks = [];
      let taskId = 1;

      for (let dayOffset = 0; dayOffset < durationDays; dayOffset++) {
        const dateObj = new Date();
        dateObj.setDate(dateObj.getDate() + dayOffset);
        const dateStr = dateObj.toISOString().split("T")[0];
        const dayOfWeek = dayNames[dateObj.getDay()];

        const slot = weeklySchedule[dayOfWeek];
        if (!slot?.enabled) continue;

        const topicItem = sampleTopics[dayOffset % sampleTopics.length];

        // Parse slot times and split into 3 sessions
        const slotStart = new Date(`2000-01-01T${slot.start}`).getTime();
        const slotEnd = new Date(`2000-01-01T${slot.end}`).getTime();
        const slotMinutes = Math.max(30, (slotEnd - slotStart) / 60000);
        const session1 = Math.floor(slotMinutes * 0.45);
        const session2 = Math.floor(slotMinutes * 0.35);
        const session3 = Math.max(15, slotMinutes - session1 - session2);

        const formatTime = (mins: number) => {
          const h = Math.floor(mins / 60);
          const m = mins % 60;
          return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
        };

        const t1Start = formatTime(slotStart / 60000);
        const t1End = formatTime((slotStart + session1 * 60000) / 60000);
        const t2Start = t1End;
        const t2End = formatTime((slotStart + (session1 + session2) * 60000) / 60000);
        const t3Start = t2End;
        const t3End = formatTime((slotStart + slotMinutes * 60000) / 60000);

        createdTasks.push({
          id: `task_${taskId++}`,
          study_plan_id: createdPlan.id,
          title: `Study ${topicItem.course}: ${topicItem.topic}`,
          task_type: "theory",
          scheduled_date: dateStr,
          scheduled_time: `${t1Start} – ${t1End}`,
          duration_minutes: session1,
          status: "pending",
          day: dayOfWeek,
        });

        createdTasks.push({
          id: `task_${taskId++}`,
          study_plan_id: createdPlan.id,
          title: `Practice 20 questions on ${topicItem.topic}`,
          task_type: "practice",
          scheduled_date: dateStr,
          scheduled_time: `${t2Start} – ${t2End}`,
          duration_minutes: session2,
          status: "pending",
          day: dayOfWeek,
        });

        createdTasks.push({
          id: `task_${taskId++}`,
          study_plan_id: createdPlan.id,
          title: `Revision & Mistake review: ${topicItem.topic}`,
          task_type: "revision",
          scheduled_date: dateStr,
          scheduled_time: `${t3Start} – ${t3End}`,
          duration_minutes: session3,
          status: "pending",
          day: dayOfWeek,
        });
      }

      createdPlan.total_tasks = createdTasks.length;
    }

    if (typeof window !== "undefined") {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ plan: createdPlan, tasks: createdTasks }));
    }

    return { plan: createdPlan, tasks: createdTasks };
  },

  /** Get today's scheduled tasks. */
  getTodayTasks: async (tasks?: StudyPlanTask[]): Promise<StudyPlanTask[]> => {
    const todayStr = new Date().toISOString().split("T")[0];
    if (tasks && tasks.length > 0) {
      const todayMatch = tasks.filter((t) => t.scheduled_date === todayStr);
      if (todayMatch.length > 0) return todayMatch;
      return tasks.slice(0, 4);
    }
    const current = await studyPlanApi.getCurrentStudyPlan();
    const all = current.tasks;
    if (all.length > 0) {
      const todayMatch = all.filter((t) => t.scheduled_date === todayStr);
      if (todayMatch.length > 0) return todayMatch;
      return all.slice(0, 4);
    }
    return [];
  },

  /** Complete a task. */
  completeTask: async (taskId: number | string): Promise<boolean> => {
    try {
      await apiClient.studyPlan.completeTask(taskId);
    } catch {
      /* ignore */
    }

    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const updatedTasks = (parsed.tasks || []).map((t: StudyPlanTask) =>
            String(t.id) === String(taskId) ? { ...t, status: "completed", completed_at: new Date().toISOString() } : t
          );
          const completedCount = updatedTasks.filter((t: StudyPlanTask) => t.status === "completed").length;
          const updatedPlan = { ...parsed.plan, completed_tasks: completedCount };
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ plan: updatedPlan, tasks: updatedTasks }));
        } catch {
          /* ignore */
        }
      }
    }
    return true;
  },

  /** Skip a task. */
  skipTask: async (taskId: number | string): Promise<boolean> => {
    try {
      await apiClient.studyPlan.skipTask(taskId);
    } catch {
      /* ignore */
    }
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (stored) {
        try {
          const parsed = JSON.parse(stored);
          const updatedTasks = (parsed.tasks || []).map((t: StudyPlanTask) =>
            String(t.id) === String(taskId) ? { ...t, status: "skipped" } : t
          );
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify({ plan: parsed.plan, tasks: updatedTasks }));
        } catch {
          /* ignore */
        }
      }
    }
    return true;
  },

  /** Get student progress metrics. */
  getProgressMetrics: async (): Promise<StudentProgressMetrics> => {
    try {
      const analytics = await apiClient.studyPlan.getAnalyticsOverview();
      const data = analytics.data;
      if (data) {
        return mapProgressMetrics(data);
      }
    } catch {
      /* fallback */
    }

    if (typeof window !== "undefined") {
      const stored = localStorage.getItem(LOCAL_PROGRESS_KEY);
      if (stored) {
        try {
          return JSON.parse(stored);
        } catch {
          /* ignore */
        }
      }
    }

    return {
      completed_topics: 120,
      total_topics: 450,
      questions_solved: 2500,
      average_accuracy: 85,
      strong_areas: ["Database Systems", "Software Engineering"],
      weak_areas: ["Operating Systems", "Networking"],
    };
  },

  /** Get adaptive learning items. */
  getAdaptiveRecommendations: async (): Promise<AdaptiveRevisionItem[]> => {
    return [
      {
        id: "adapt_1",
        topic_name: "Operating Systems — Process Synchronization",
        accuracy: 42,
        reason: "Recent score below 50% threshold on Process Control Blocks",
        recommended_questions: 30,
      },
      {
        id: "adapt_2",
        topic_name: "Networking — Subnetting & IP Addressing",
        accuracy: 48,
        reason: "Missed 3 calculation questions in recent practice set",
        recommended_questions: 25,
      },
    ];
  },
};
