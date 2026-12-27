"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Flame,
  Target,
  Trophy,
  BookOpen,
  GraduationCap,
  Sparkles,
  ArrowRight,
  LayoutGrid,
  Pause,
  Play,
  RefreshCw,
  Wand2,
  Lock,
  LogIn,
  CircleCheck,
  SkipForward,
  Loader2,
  TrendingUp,
  BellRing,
} from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import { departmentsStore } from "@shared/hooks/useDepartments";
import Loader from "@shared/components/Loader";
import { useAuth } from "@shared/contexts/AuthContext";
import { studyPlanApi } from "../../../features/study-plan/studyPlanApi";
import type { Blueprint, StudyPlan, StudyPlanAdaptiveSummary, StudyPlanFeasibility, StudyPlanNotificationPreferences, StudyPlanTask } from "@shared/lib/apiTypes";

interface StudyTask {
  id?: number | string;
  time: string;
  title: string;
  category: string;
  status?: StudyPlanTask["status"];
}

interface StudyDay {
  day: string;
  focus: string;
  tasks: StudyTask[];
}

/** A department as returned by the dept-list endpoint (carries real exams). */
interface GuestDept {
  id: number | string;
  name: string;
  exams?: any[];
}

const DAY_ORDER = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

// Slot labels used when the backend does not supply a time.
const FALLBACK_SLOTS = ["Morning", "Afternoon", "Evening"];

// Real-looking time slots for the guest preview (exam titles come from the DB).
const PREVIEW_TIMES = ["07:00 – 08:00", "14:00 – 15:00", "20:00 – 20:30"];

const WEEK_PLAN: StudyDay[] = [
  {
    day: "Monday",
    focus: "Core Theory",
    tasks: [
      { time: "07:00 – 08:00", title: "Review week's blueprint themes", category: "Theory" },
      { time: "14:00 – 15:30", title: "Study Mode: 20 practice questions", category: "Practice" },
      { time: "20:00 – 20:45", title: "Flashcard revision of missed topics", category: "Revision" },
    ],
  },
  {
    day: "Tuesday",
    focus: "Practice Day",
    tasks: [
      { time: "07:00 – 08:00", title: "Timed mini-test (10 questions)", category: "Test" },
      { time: "15:00 – 16:00", title: "Gaming Mode: streak & points", category: "Gaming" },
      { time: "20:00 – 20:30", title: "Review wrong answers + notes", category: "Revision" },
    ],
  },
  {
    day: "Wednesday",
    focus: "Weak Areas",
    tasks: [
      { time: "07:00 – 08:00", title: "Re-study hardest department topics", category: "Theory" },
      { time: "14:00 – 15:00", title: "Exit-exam style question set", category: "Practice" },
      { time: "19:30 – 20:30", title: "AI explanation for tricky questions", category: "AI Study" },
    ],
  },
  {
    day: "Thursday",
    focus: "Test Simulation",
    tasks: [
      { time: "07:00 – 08:00", title: "Full timed mock exam", category: "Test" },
      { time: "15:00 – 16:00", title: "Blueprint coverage check", category: "Theory" },
      { time: "20:00 – 20:30", title: "Note summarization of new topics", category: "Revision" },
    ],
  },
  {
    day: "Friday",
    focus: "Gaming & Light Review",
    tasks: [
      { time: "07:00 – 08:00", title: "Gaming Mode: daily challenges", category: "Gaming" },
      { time: "14:00 – 15:00", title: "Practice: 15 mixed questions", category: "Practice" },
      { time: "19:30 – 20:15", title: "Week recap + short notes", category: "Revision" },
    ],
  },
  {
    day: "Saturday",
    focus: "Deep Study Block",
    tasks: [
      { time: "09:00 – 11:00", title: "Deep-dive: 2 blueprint courses", category: "Theory" },
      { time: "14:00 – 15:30", title: "Mock exam in test conditions", category: "Test" },
      { time: "19:00 – 20:00", title: "Question feedback review", category: "Revision" },
    ],
  },
  {
    day: "Sunday",
    focus: "Rest & Reset",
    tasks: [
      { time: "10:00 – 11:00", title: "Light quiz + review notes", category: "Revision" },
      { time: "16:00 – 17:00", title: "Plan next week's targets", category: "Planning" },
    ],
  },
];

const EXTRAS = [
  {
    icon: LayoutGrid,
    title: "Blueprint-aligned",
    description: "Uses your department’s published blueprint themes where available; otherwise it organises sessions around available courses and exams.",
  },
  {
    icon: Trophy,
    title: "Track your streaks",
    description: "Consistent daily practice builds gaming-mode streaks and leaderboard points.",
  },
  {
    icon: Sparkles,
    title: "AI explanations",
    description: "Use AI explanations on tough questions to close gaps faster than re-reading notes.",
  },
];

const CATEGORY_STYLES: Record<string, string> = {
  Theory: "bg-blue-50 text-blue-700 border-blue-200",
  Practice: "bg-purple-50 text-purple-700 border-purple-200",
  Test: "bg-red-50 text-red-700 border-red-200",
  Gaming: "bg-orange-50 text-orange-700 border-orange-200",
  Revision: "bg-emerald-50 text-emerald-700 border-emerald-200",
  "AI Study": "bg-cyan-50 text-cyan-700 border-cyan-200",
  Planning: "bg-gray-100 text-gray-600 border-gray-200",
};

function categoryLabel(task: StudyPlanTask): string {
  const raw = String(task.category || task.task_type || "Study");
  const map: Record<string, string> = {
    theory: "Theory",
    practice: "Practice",
    test: "Test",
    exam: "Test",
    mock: "Test",
    gaming: "Gaming",
    revision: "Revision",
    review: "Revision",
    ai: "AI Study",
    ai_study: "AI Study",
    planning: "Planning",
  };
  return map[raw.toLowerCase()] || raw;
}

/** JS getDay() → our Monday-first index. */
function weekdayIndex(dateStr?: string | null): number | null {
  if (!dateStr) return null;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return null;
  return (d.getDay() + 6) % 7; // 0 = Monday
}

/** Guess a task category from a real exam title. */
function examCategory(title: string): string {
  const t = title.toLowerCase();
  if (/(mock|model|simulation|sample test)/.test(t)) return "Test";
  if (/(game|gaming|quiz)/.test(t)) return "Gaming";
  if (/(practice|problem|exercise)/.test(t)) return "Practice";
  if (/(revision|review|notes|summary)/.test(t)) return "Revision";
  return "Practice";
}

/**
 * Build the guest preview week from REAL database data:
 * - When the backend has blueprint themes for a department, day focuses come
 *   from theme names and tasks from the real courses within each theme.
 * - Otherwise fall back to the department's real exams (titles + counts),
 *   distributed across the week — never fabricated content.
 */
function buildGuestWeek(dept: GuestDept | null, themes: Blueprint[], exams: any[]): StudyDay[] {
  const buckets: StudyDay[] = DAY_ORDER.map((day) => ({ day, focus: "Study Session", tasks: [] }));

  if (themes.length) {
    const bp = themes[0];
    const themeList = (bp.themes || []).slice(0, DAY_ORDER.length);
    themeList.forEach((theme, i) => {
      buckets[i].focus = theme.name || "Study Session";
      const courses = (theme.courses || []).slice(0, 3).map((c) => c.course?.name || "");
      buckets[i].tasks = courses.filter(Boolean).map((courseName, j) => ({
        time: PREVIEW_TIMES[j % PREVIEW_TIMES.length],
        title: `Study ${courseName}`,
        category: "Theory",
      }));
      if (!buckets[i].tasks.length) {
        buckets[i].tasks.push({
          time: PREVIEW_TIMES[0],
          title: `Review ${theme.name || "blueprint theme"} outcomes`,
          category: "Revision",
        });
      }
    });
    return buckets;
  }

  // Fallback: distribute the department's real exams across the week.
  const realExams = exams.slice(0, DAY_ORDER.length * 3);
  realExams.forEach((exam, i) => {
    const idx = i % DAY_ORDER.length;
    const slotIdx = buckets[idx].tasks.length % PREVIEW_TIMES.length;
    const title = exam?.exam_title || exam?.name || `Practice exam #${exam?.id ?? i + 1}`;
    buckets[idx].tasks.push({
      id: exam?.id,
      time: PREVIEW_TIMES[slotIdx],
      title,
      category: examCategory(title),
    });
  });

  // Derive each day's focus from its most common exam category.
  buckets.forEach((b) => {
    if (!b.tasks.length) return;
    const counts = new Map<string, number>();
    b.tasks.forEach((t) => counts.set(t.category, (counts.get(t.category) || 0) + 1));
    const top = [...counts.entries()].sort((a, b2) => b2[1] - a[1])[0]?.[0];
    b.focus = top || "Study Session";
  });

  return buckets;
}

/** Build a 7-day week from backend tasks (by scheduled date, else round-robin). */
function buildWeek(tasks: StudyPlanTask[]): StudyDay[] {
  const buckets: StudyDay[] = DAY_ORDER.map((day) => ({ day, focus: "Study Session", tasks: [] }));

  if (!tasks.length) return WEEK_PLAN;

  const withDate = tasks.filter((t) => weekdayIndex(t.scheduled_date) !== null);
  const undated = tasks.filter((t) => weekdayIndex(t.scheduled_date) === null);

  withDate.forEach((task) => {
    const idx = weekdayIndex(task.scheduled_date)!;
    const slotIdx = buckets[idx].tasks.length % FALLBACK_SLOTS.length;
    buckets[idx].tasks.push({
      id: task.id,
      time: task.scheduled_time || task.time || FALLBACK_SLOTS[slotIdx],
      title: task.title || "Study session",
      category: categoryLabel(task),
      status: task.status,
    });
  });

  // Distribute undated tasks round-robin from Monday.
  undated.forEach((task, i) => {
    const idx = i % 7;
    const slotIdx = buckets[idx].tasks.length % FALLBACK_SLOTS.length;
    buckets[idx].tasks.push({
      id: task.id,
      time: task.scheduled_time || task.time || FALLBACK_SLOTS[slotIdx],
      title: task.title || "Study session",
      category: categoryLabel(task),
      status: task.status,
    });
  });

  // Derive each day's focus from its most common category.
  buckets.forEach((b) => {
    if (!b.tasks.length) return;
    const counts = new Map<string, number>();
    b.tasks.forEach((t) => counts.set(t.category, (counts.get(t.category) || 0) + 1));
    const top = [...counts.entries()].sort((a, b2) => b2[1] - a[1])[0]?.[0];
    b.focus = top || "Study Session";
  });

  return buckets;
}

interface WeekCompletion {
  label: string;
  completed: number;
  total: number;
  pct: number | null;
  isCurrent: boolean;
}

/** Bucket scheduled tasks into the last N Monday-start weeks and count completion. */
function buildWeeklyCompletion(tasks: StudyPlanTask[], weekCount = 6): WeekCompletion[] {
  const today = new Date();
  const dow = (today.getDay() + 6) % 7; // Monday = 0
  const thisMonday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - dow);

  const weeks: WeekCompletion[] = [];
  for (let i = weekCount - 1; i >= 0; i--) {
    const start = new Date(thisMonday);
    start.setDate(thisMonday.getDate() - i * 7);
    const end = new Date(start);
    end.setDate(start.getDate() + 6);

    let completed = 0;
    let total = 0;
    for (const t of tasks) {
      if (!t.scheduled_date) continue;
      const d = new Date(`${t.scheduled_date}T00:00:00`);
      if (d < start || d > end) continue;
      total++;
      if (t.status === "completed") completed++;
    }
    weeks.push({
      label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      completed,
      total,
      pct: total > 0 ? Math.round((completed / total) * 100) : null,
      isCurrent: i === 0,
    });
  }
  return weeks;
}

/** Week-over-week session-completion bar chart (signed-in users with tasks only). */
function WeekCompletionChart({ tasks }: { tasks: StudyPlanTask[] }) {
  const weeks = useMemo(() => buildWeeklyCompletion(tasks), [tasks]);
  const hasData = weeks.some((w) => w.total > 0);
  if (!hasData) return null;

  const cur = weeks[weeks.length - 1];
  const prev = weeks[weeks.length - 2];
  const delta = cur.pct != null && prev?.pct != null ? cur.pct - prev.pct : null;

  return (
    <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 mb-12">
      <div className="flex items-start justify-between gap-4 mb-6">
        <div>
          <h3 className="text-lg font-extrabold text-gray-900 flex items-center gap-2">
            <TrendingUp className="w-5 h-5 text-primary" /> Week-over-week completion
          </h3>
          <p className="text-xs text-gray-500 mt-1">
            Sessions completed out of those scheduled, by week
          </p>
        </div>
        {delta != null && (
          <span
            className={`text-xs font-bold px-2.5 py-1 rounded-full ${
              delta > 0
                ? "bg-emerald-50 text-emerald-600"
                : delta < 0
                  ? "bg-amber-50 text-amber-600"
                  : "bg-gray-100 text-gray-500"
            }`}
          >
            {delta > 0 ? "▲" : delta < 0 ? "▼" : "•"} {Math.abs(delta)}% vs last week
          </span>
        )}
      </div>
      <div className="flex items-end gap-3 sm:gap-5">
        {weeks.map((w, i) => (
          <div
            key={i}
            className="flex-1 flex flex-col items-center gap-1.5"
            title={`${w.completed} of ${w.total} sessions completed`}
          >
            <span className="text-[11px] font-bold text-gray-700 h-4">
              {w.pct != null ? `${w.pct}%` : ""}
            </span>
            <div className="w-full h-28 bg-gray-100 rounded-lg overflow-hidden flex flex-col justify-end">
              <div
                className={`rounded-lg transition-all duration-500 ${
                  w.isCurrent
                    ? "bg-gradient-to-t from-amber-400 to-amber-300"
                    : "bg-gradient-to-t from-amber-300/80 to-amber-200/80"
                }`}
                style={{ height: `${w.pct ?? 0}%` }}
              />
            </div>
            <span
              className={`text-[10px] font-semibold ${w.isCurrent ? "text-primary" : "text-gray-400"}`}
            >
              {w.label}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function StudyPlanPage() {
  const { isLoggedIn, isLoading: authLoading } = useAuth();
  const pathname = usePathname();
  const loginHref = pathname ? `/login?redirect=${encodeURIComponent(pathname)}` : "/login";
  const [activeDay, setActiveDay] = useState(0);
  const [loading, setLoading] = useState(true);
  const [plan, setPlan] = useState<StudyDay[]>(WEEK_PLAN);
  const [live, setLive] = useState(false); // true once a real backend plan is shown
  const [liveTaskCount, setLiveTaskCount] = useState(0); // actual API task count
  const [allTasks, setAllTasks] = useState<StudyPlanTask[]>([]); // full task list for week-over-week chart
  const [studyPlan, setStudyPlan] = useState<StudyPlan | null>(null);
  const [feasibility, setFeasibility] = useState<StudyPlanFeasibility | null>(null);
  const [adaptiveSummary, setAdaptiveSummary] = useState<StudyPlanAdaptiveSummary | null>(null);
  const [replanning, setReplanning] = useState(false);
  const [notificationPreferences, setNotificationPreferences] = useState<StudyPlanNotificationPreferences | null>(null);
  const [notificationSaving, setNotificationSaving] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState<string | null>(null);
  const [stats, setStats] = useState<{ sessions: number; mocks: number; streak: number; themes: string }>({
    sessions: 0,
    mocks: 0,
    streak: 0,
    themes: "—",
  });
  const [selectedStudyDays, setSelectedStudyDays] = useState<string[]>(["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]);
  const [studyStartTime, setStudyStartTime] = useState("18:00");
  const [studyEndTime, setStudyEndTime] = useState("20:00");
  const [creating, setCreating] = useState(false);
  const [pausing, setPausing] = useState(false);
  const [actionId, setActionId] = useState<number | string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Real DB data for the guest preview: featured department + its blueprint
  // themes + real exam list (all fetched from the backend, never hardcoded).
  const [guestData, setGuestData] = useState<{
    dept: GuestDept | null;
    themes: Blueprint[];
    exams: any[];
  }>({ dept: null, themes: [], exams: [] });

  // Guests: pull real departments + exam counts + blueprint themes so the
  // preview shows actual database content instead of a hardcoded schedule.
  // Keeps `loading` true until the real data resolves so the hardcoded sample
  // schedule never flashes on screen.
  const loadGuestData = useCallback(async (shouldCancel?: () => boolean) => {
    setLoading(true);
    try {
      const list = (await departmentsStore.load()) as any[];
      // Feature the department with the most real exams.
      const featured =
        [...list]
          .sort(
            (a, b) =>
              (b?.exams?.length || 0) - (a?.exams?.length || 0),
          )[0] || null;
      const dept: GuestDept | null = featured
        ? { id: featured.id, name: featured.name, exams: featured.exams || [] }
        : null;
      const exams = dept?.exams || [];

      let themes: Blueprint[] = [];
      if (dept) {
        try {
          const treeRes = await apiClient.blueprint.getDepartmentTree(dept.id);
          themes = (treeRes.data || []) as Blueprint[];
        } catch {
          /* blueprint tree is optional */
        }
      }

      if (shouldCancel?.()) return;
      setGuestData({ dept, themes, exams });
      setPlan(buildGuestWeek(dept, themes, exams));
    } catch (e: any) {
      if (shouldCancel?.()) return;
      setGuestData({ dept: null, themes: [], exams: [] });
    } finally {
      if (!shouldCancel?.()) setLoading(false);
    }
  }, []);

  const refresh = useCallback(async () => {
    // Only used for signed-in users (guests are handled by loadGuestData).
    try {
      setLoading(true);
      const dash = await apiClient.studyPlan.getDashboard();
      // The dashboard endpoint returns counts only — the active plan itself
      // must come from the plans list.
      let active = dash.data.plan || dash.data.active_plan || null;
      if (!active) {
        const list = await apiClient.studyPlan.list();
        active = (list.data.find((p) => p.status === "active") || list.data[0]) || null;
      }
      setStudyPlan(active);
      try {
        setNotificationPreferences(await studyPlanApi.getNotificationPreferences());
      } catch {
        setNotificationPreferences(null);
      }
      if (active) {
        const [assessment, adaptive] = await Promise.allSettled([
          studyPlanApi.getFeasibility(active.id),
          studyPlanApi.getAdaptiveSummary(active.id),
        ]);
        setFeasibility(assessment.status === "fulfilled" ? assessment.value : null);
        setAdaptiveSummary(adaptive.status === "fulfilled" ? adaptive.value : null);
      } else {
        setFeasibility(null);
        setAdaptiveSummary(null);
      }

      let tasks: StudyPlanTask[] = dash.data.tasks || [];
      if (active) {
        // Prefer the FULL task list (spans past weeks) so week-over-week
        // history is available; fall back to the dashboard's upcoming tasks.
        try {
          const all = await apiClient.studyPlan.getTasks(active.id);
          if (all.data.length) tasks = all.data;
        } catch {
          /* tasks endpoint optional */
        }
      }
      setLiveTaskCount(tasks.length);
      setAllTasks(tasks);

      if (tasks.length) {
        setPlan(buildWeek(tasks));
        setLive(true);
      } else if (active) {
        setPlan(WEEK_PLAN);
        setLive(true); // real plan exists, no tasks generated yet
      } else {
        setPlan(WEEK_PLAN);
        setLive(false);
      }

      const rawStats = dash.data.stats || {};
      const taskCount = tasks.length || Number(active?.total_tasks || 0);
      const mockCount = tasks.filter((t) => categoryLabel(t) === "Test").length;
      const completed = Number(active?.completed_tasks || 0);
      setStats({
        sessions: taskCount,
        mocks: mockCount,
        streak: Number(rawStats.current_streak_days ?? rawStats.streak ?? active?.completed_tasks ?? 0) || 0,
        themes: rawStats.progress_percentage != null ? `${Math.round(Number(rawStats.progress_percentage))}% done` : completed > 0 ? `${completed} done` : "All covered",
      });
    } catch (e: any) {
      // Auth required or transient failure → keep the static sample plan.
      setPlan(WEEK_PLAN);
      setLive(false);
      setFeasibility(null);
      setAdaptiveSummary(null);
    } finally {
      setLoading(false);
    }
  }, [isLoggedIn]);

  useEffect(() => {
    if (authLoading) return;
    if (isLoggedIn) {
      void refresh();
      return;
    }
    // Guests: fetch real departments/exams/themes. The cleanup sets a
    // cancellation flag so a slow guest fetch can never overwrite the plan
    // after the user logs in (or the component unmounts).
    let cancelled = false;
    void loadGuestData(() => cancelled);
    return () => {
      cancelled = true;
    };
  }, [authLoading, isLoggedIn, refresh, loadGuestData]);

  const generateTasksForPlan = useCallback(
    async (planId: number | string) => {
      try {
        await apiClient.studyPlan.generateTasks(planId);
      } catch {
        /* generation may be async */
      }
    },
    [],
  );

  const createPlan = useCallback(async () => {
    if (!isLoggedIn) return;
    if (selectedStudyDays.length === 0) {
      setNotice("Choose at least one day for your study sessions.");
      return;
    }
    if (studyEndTime <= studyStartTime) {
      setNotice("The daily end time must be later than the start time.");
      return;
    }
    setCreating(true);
    setNotice(null);
    try {
      // Pull the student's real department from their DB profile so the plan
      // is generated against their actual department & blueprint.
      let departmentId: number | string | undefined;
      let departmentName = "";
      try {
        const profileRes = await apiClient.auth.getProfile();
        const prof = (profileRes as any)?.user || (profileRes as any)?.data?.user || profileRes || {};
        const deptRaw = prof.department;
        departmentId =
          prof.department_id ??
          (typeof deptRaw === "object" && deptRaw ? deptRaw.id : undefined);
        departmentName =
          (typeof deptRaw === "string" ? deptRaw : deptRaw?.name) || prof.department_name || "";
      } catch {
        /* profile is optional — plan can still be created */
      }

      const defaultDate = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000)
        .toISOString()
        .split("T")[0];
      await studyPlanApi.createStudyPlan({
        goal_type: "Exit Exam",
        department_id: departmentId || 1,
        department_name: departmentName || "General",
        exam_type: "Exit Exam",
        exam_date: defaultDate,
        daily_hours: 2,
        weekly_schedule: Object.fromEntries(
          DAY_ORDER.map((day) => [
            day,
            { enabled: selectedStudyDays.includes(day), start: studyStartTime, end: studyEndTime },
          ]),
        ),
      });
      // studyPlanApi.createStudyPlan already generates tasks internally for
      // backend plans, so no extra generate-tasks call is needed here.
      await refresh();
      setNotice(
        departmentName
          ? `Your personalized ${departmentName} study plan was generated from your department's blueprint.`
          : "Your personalized study plan was generated from your department's blueprint.",
      );
    } catch (e: any) {
      setNotice(e?.message || "Could not create your plan. Please try again.");
    } finally {
      setCreating(false);
    }
  }, [isLoggedIn, refresh, selectedStudyDays, studyStartTime, studyEndTime]);

  const regenerateTasks = useCallback(async () => {
    if (!studyPlan) return;
    setCreating(true);
    setNotice(null);
    try {
      await generateTasksForPlan(studyPlan.id);
      await refresh();
      setNotice("Your weekly tasks were generated — check your schedule below.");
    } catch (e: any) {
      setNotice(e?.message || "Could not generate tasks. Please try again.");
    } finally {
      setCreating(false);
    }
  }, [studyPlan, refresh, generateTasksForPlan]);

  const setTaskStatus = useCallback(
    async (taskId: number | string, status: "completed" | "skipped") => {
      setActionId(taskId);
      setNotice(null);
      try {
        if (status === "completed") {
          await apiClient.studyPlan.completeTask(taskId);
        } else {
          await apiClient.studyPlan.skipTask(taskId);
        }
        // Optimistically update the local week.
        setAllTasks((prev) => prev.map((t) => (t.id === taskId ? { ...t, status } : t)));
        setPlan((prev) => {
          const next = prev.map((d) => ({
            ...d,
            tasks: d.tasks.map((t) => (t.id === taskId ? { ...t, status } : t)),
          }));
          const remaining = next
            .flatMap((d) => d.tasks)
            .filter((t) => t.status !== "completed" && t.status !== "skipped").length;
          setStats((s) => ({ ...s, themes: remaining > 0 ? `${remaining} remaining` : s.themes }));
          return next;
        });
      } catch (e: any) {
        setNotice(e?.message || "Could not update the task.");
      } finally {
        setActionId(null);
      }
    },
    [],
  );

  const saveNotificationPreferences = useCallback(async () => {
    if (!notificationPreferences) return;
    setNotificationSaving(true);
    setNotificationMessage(null);
    try {
      const saved = await studyPlanApi.updateNotificationPreferences({
        ...notificationPreferences,
        quiet_hours_start: notificationPreferences.quiet_hours_start || null,
        quiet_hours_end: notificationPreferences.quiet_hours_end || null,
      });
      setNotificationPreferences(saved);
      setNotificationMessage("Notification preferences saved.");
    } catch (e: any) {
      setNotificationMessage(e?.message || "Could not save notification preferences.");
    } finally {
      setNotificationSaving(false);
    }
  }, [notificationPreferences]);

  const runAdaptiveReplan = useCallback(async () => {
    if (!studyPlan) return;
    setReplanning(true);
    setNotice(null);
    try {
      const result = await studyPlanApi.replanStudyPlan(studyPlan.id);
      if (!result?.success) {
        setNotice(result?.message || "The study plan could not be reorganized.");
      } else {
        setNotice(result.message || "Your remaining study sessions were reorganized.");
        await refresh();
      }
    } catch (e: any) {
      setNotice(e?.message || "Could not reorganize your study plan.");
    } finally {
      setReplanning(false);
    }
  }, [studyPlan, refresh]);

  const togglePause = useCallback(async () => {
    if (!studyPlan) return;
    setPausing(true);
    setNotice(null);
    try {
      const paused = studyPlan.status === "active";
      const res = await apiClient.studyPlan.setPaused(studyPlan.id, paused);
      if (res.data) setStudyPlan(res.data);
    } catch (e: any) {
      setNotice(e?.message || "Could not update the plan.");
    } finally {
      setPausing(false);
    }
  }, [studyPlan]);

  const day = plan[activeDay] || plan[0];
  const completedCount = useMemo(
    () => plan.flatMap((d) => d.tasks).filter((t) => t.status === "completed").length,
    [plan],
  );
  const totalCount = useMemo(() => plan.flatMap((d) => d.tasks).length, [plan]);

  const displayStats = live
    ? [
        { icon: Clock, label: "Sessions / week", value: `${liveTaskCount > 0 ? stats.sessions : 0}` },
        { icon: Target, label: "Mock exams", value: `${liveTaskCount > 0 ? stats.mocks : 0}` },
        { icon: Flame, label: "Daily streak", value: `${stats.streak} days` },
        { icon: BookOpen, label: "Progress", value: stats.themes },
      ]
    : isLoggedIn
      ? [
          // Signed-in but no plan yet → honest zeros, never fake sample numbers.
          { icon: Clock, label: "Sessions / week", value: "0" },
          { icon: Target, label: "Mock exams", value: "0" },
          { icon: Flame, label: "Daily streak", value: "0 days" },
          { icon: BookOpen, label: "Blueprint themes", value: "—" },
        ]
      : [
          // Guests see REAL counts from the featured department in the database.
          {
            icon: Clock,
            label: "Exams available",
            value: guestData.dept ? `${guestData.exams.length}` : "—",
          },
          {
            icon: Target,
            label: "Blueprint themes",
            value: guestData.dept
              ? `${guestData.themes[0]?.themes?.length || "—"}`
              : "—",
          },
          {
            icon: Flame,
            label: "Featured department",
            value: guestData.dept?.name || "—",
          },
          {
            icon: BookOpen,
            label: "Practice exams",
            value: guestData.dept
              ? `${guestData.exams.filter((e) => /practice|model|mock/i.test(e?.exam_title || "")).length}`
              : "—",
          },
        ];

  // While sign-in and the plan load (and in the server HTML, which guests and
  // crawlers get first) show the page heading and what the page does, with a
  // loader in place of the schedule.
  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-gray-50 pb-16">
        <div className="bg-gradient-to-br from-primary via-[#594fb6] to-indigo-700 text-white pt-12 pb-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
            <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70 mb-3">
              <CalendarDays className="w-4 h-4" />
              Your Weekly Roadmap
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Study Plan</h1>
            <p className="text-lg text-white/80 max-w-2xl">
              A balanced, exam-focused weekly schedule that blends theory, timed practice, gaming mode, and revision — built around your department&apos;s blueprint.
            </p>
          </div>
        </div>
        <div className="flex items-center justify-center py-16">
          <Loader />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      {/* Hero */}
      <div className="bg-gradient-to-br from-primary via-[#594fb6] to-indigo-700 text-white pt-12 pb-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6">
          <div className="flex flex-wrap items-center gap-2 text-sm font-semibold text-white/70 mb-3">
            <CalendarDays className="w-4 h-4" />
            Your Weekly Roadmap
            {live && liveTaskCount > 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px]">
                <RefreshCw className="w-3 h-3" /> Live from your study plan
              </span>
            )}
            {live && liveTaskCount === 0 && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px]">
                <Wand2 className="w-3 h-3" /> Preview — tasks not generated yet
              </span>
            )}
            {!live && isLoggedIn && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px]">
                <Wand2 className="w-3 h-3" /> Preview — sample schedule
              </span>
            )}
            {!live && !isLoggedIn && guestData.dept && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 border border-white/20 text-[11px]">
                <Sparkles className="w-3 h-3" /> Live preview — {guestData.dept.name}
              </span>
            )}
          </div>
          <h1 className="text-4xl sm:text-5xl font-extrabold mb-4">Study Plan</h1>
          <p className="text-lg text-white/80 max-w-2xl">
            {live
              ? "Your adaptive weekly schedule — generated from your department's blueprint and updated as you complete sessions."
              : "A balanced, exam-focused weekly schedule that blends theory, timed practice, gaming mode, and revision — built around your department's blueprint."}
          </p>
          {live && isLoggedIn && totalCount > 0 && (
            <div className="mt-6 max-w-md">
              <div className="flex items-center justify-between text-xs font-semibold text-white/80 mb-1.5">
                <span>
                  {completedCount} of {totalCount} sessions done
                </span>
                <span>
                  {Math.round((completedCount / totalCount) * 100)}%
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-amber-300 to-amber-200 transition-all duration-500"
                  style={{ width: `${Math.round((completedCount / totalCount) * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Guest / create banner */}
        {!isLoggedIn ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 shadow-sm border border-amber-200 mb-8">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">
                  {guestData.dept
                    ? `Preview from real data — ${guestData.dept.name}`
                    : "This is a sample schedule"}
                </p>
                <p className="text-xs text-gray-500 mt-0.5">
                  {guestData.dept
                    ? `${guestData.exams.length} real exams${
                        guestData.themes[0]?.themes?.length
                          ? ` and ${guestData.themes[0].themes.length} blueprint themes`
                          : " (blueprint themes pending)"
                      } from the database. Sign in to generate a personalized plan from your own department's blueprint.`
                    : "Sign in to generate a personalized study plan from your department's blueprint — with task tracking, streaks, and adaptive recommendations."}
                </p>
              </div>
            </div>
            <Link
              href={loginHref}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-amber-700 hover:bg-amber-800 text-white rounded-xl font-bold text-sm transition-colors shrink-0"
            >
              <LogIn className="w-4 h-4" /> Sign in
            </Link>
          </div>
        ) : !live && !studyPlan ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-[#594fb6]/10 to-[#7b6fd8]/10 rounded-2xl p-5 shadow-sm border border-[#594fb6]/20 mb-8">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center shrink-0">
                <Wand2 className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">No active study plan yet</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Generate a plan from your department's exit-exam blueprint. Choose your available days and a consistent daily study window.
                </p>
                <div className="mt-4 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    {DAY_ORDER.map((dayName) => {
                      const selected = selectedStudyDays.includes(dayName);
                      return (
                        <label key={dayName} className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-xs font-semibold ${
                          selected ? "border-primary/30 bg-primary/10 text-primary" : "border-gray-200 bg-white text-gray-500"
                        }`}>
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={(event) => setSelectedStudyDays((current) =>
                              event.target.checked ? [...current, dayName] : current.filter((item) => item !== dayName)
                            )}
                            className="accent-[#594fb6]"
                          />
                          {dayName.slice(0, 3)}
                        </label>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <label className="text-xs font-medium text-gray-600">
                      Start
                      <input type="time" value={studyStartTime} onChange={(event) => setStudyStartTime(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-800"/>
                    </label>
                    <label className="text-xs font-medium text-gray-600">
                      End
                      <input type="time" value={studyEndTime} onChange={(event) => setStudyEndTime(event.target.value)} className="ml-2 rounded-lg border border-gray-200 bg-white px-2 py-1.5 text-sm text-gray-800"/>
                    </label>
                    <span className="text-[11px] text-gray-400">Default: weekdays, 18:00–20:00. Change to match your real availability.</span>
                  </div>
                </div>
              </div>
            </div>
            <button
              onClick={createPlan}
              disabled={creating}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-xl font-bold text-sm transition-all disabled:opacity-60 shrink-0 shadow-lg shadow-[#594fb6]/25 hover:shadow-xl hover:shadow-[#594fb6]/30 hover:-translate-y-0.5"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {creating ? "Generating…" : "Generate my study plan"}
            </button>
          </div>
        ) : live && studyPlan && liveTaskCount === 0 ? (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 bg-gradient-to-r from-[#594fb6]/10 to-[#7b6fd8]/10 rounded-2xl p-5 shadow-sm border border-[#594fb6]/20 mb-8">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center shrink-0">
                <RefreshCw className="w-5 h-5" />
              </div>
              <div>
                <p className="font-bold text-gray-900 text-sm">Your plan has no tasks yet</p>
                <p className="text-xs text-gray-500 mt-0.5">
                  Generate the task list for your plan to fill in your weekly schedule.
                </p>
              </div>
            </div>
            <button
              onClick={regenerateTasks}
              disabled={creating}
              className="inline-flex items-center gap-2 px-6 py-3 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-xl font-bold text-sm transition-all disabled:opacity-60 shrink-0 shadow-lg shadow-[#594fb6]/25 hover:shadow-xl hover:shadow-[#594fb6]/30 hover:-translate-y-0.5"
            >
              {creating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Wand2 className="w-4 h-4" />}
              {creating ? "Generating…" : "Generate tasks"}
            </button>
          </div>
        ) : null}

        {notice && (
          <div className="bg-white rounded-2xl px-5 py-4 shadow-sm border border-gray-200 mb-8 flex items-center justify-between gap-4">
            <p className="text-sm text-gray-700">{notice}</p>
            <button onClick={() => setNotice(null)} className="text-gray-400 hover:text-gray-600 text-sm font-bold">
              ✕
            </button>
          </div>
        )}

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
          {displayStats.map((stat) => (
            <div
              key={stat.label}
              className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex items-center gap-4"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center flex-shrink-0">
                <stat.icon className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-extrabold text-gray-900">{stat.value}</p>
                <p className="text-xs text-gray-500 font-medium">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>

        {live && isLoggedIn && feasibility && (
          <section
            aria-labelledby="study-feasibility-heading"
            className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
          >
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <h2 id="study-feasibility-heading" className="font-extrabold text-gray-900">
                    Study workload assessment
                  </h2>
                </div>
                <p className="mt-2 text-sm text-gray-600">{feasibility.message}</p>
                <p className="mt-2 text-xs text-gray-500">
                  Estimated from {feasibility.curriculum_units_estimated} curriculum units and your saved weekly availability.
                  Includes a 20% time buffer; actual learning time can vary.
                </p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                feasibility.status === "comfortable"
                  ? "bg-emerald-50 text-emerald-700"
                  : feasibility.status === "tight"
                    ? "bg-blue-50 text-blue-700"
                    : feasibility.status === "at_risk" || feasibility.status === "insufficient"
                      ? "bg-amber-50 text-amber-800"
                      : "bg-gray-100 text-gray-700"
              }`}>
                {feasibility.status.replaceAll("_", " ")}
              </span>
            </div>
            <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Estimated workload", value: feasibility.status === "needs_review" ? "Not estimated" : `${Math.round(feasibility.required_minutes_estimated / 60)} hrs` },
                { label: "Available time", value: `${Math.round(feasibility.available_minutes / 60)} hrs` },
                { label: "Usable time", value: `${Math.round(feasibility.usable_minutes_after_buffer / 60)} hrs` },
                { label: "Capacity ratio", value: feasibility.status === "needs_review" ? "—" : `${Math.round(feasibility.capacity_ratio * 100)}%` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="mt-1 text-lg font-extrabold text-gray-900">{item.value}</p>
                </div>
              ))}
            </div>
            {feasibility.recommendation && (
              <p className="mt-4 text-sm font-medium text-gray-700">{feasibility.recommendation}</p>
            )}
          </section>
        )}

        {live && isLoggedIn && adaptiveSummary && (
          <section aria-labelledby="study-readiness-heading" className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <h2 id="study-readiness-heading" className="font-extrabold text-gray-900">Exam preparation insights</h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">{adaptiveSummary.readiness.reason}</p>
              </div>
              <span className={`rounded-full px-3 py-1 text-xs font-bold ${
                adaptiveSummary.readiness.status === "strong_practice"
                  ? "bg-emerald-50 text-emerald-700"
                  : adaptiveSummary.readiness.status === "needs_improvement"
                    ? "bg-amber-50 text-amber-800"
                    : "bg-gray-100 text-gray-700"
              }`}>
                {adaptiveSummary.readiness.label}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Practice score", value: adaptiveSummary.readiness.score === null ? "Not estimated" : `${Math.round(adaptiveSummary.readiness.score)}%` },
                { label: "Curriculum coverage", value: `${Math.round(adaptiveSummary.readiness.coverage_percentage)}%` },
                { label: "Topics assessed", value: `${adaptiveSummary.assessed_topics} / ${adaptiveSummary.curriculum_topics}` },
                { label: "Questions attempted", value: adaptiveSummary.questions_attempted.toLocaleString() },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="mt-1 text-lg font-extrabold text-gray-900">{item.value}</p>
                </div>
              ))}
            </div>
            {adaptiveSummary.weak_topics.length > 0 && (
              <div className="mt-4">
                <p className="mb-2 text-sm font-bold text-gray-800">Topics needing attention</p>
                <div className="flex flex-wrap gap-2">
                  {adaptiveSummary.weak_topics.slice(0, 5).map((topic) => (
                    <span key={topic.topic_id} className="rounded-lg border border-amber-100 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                      {topic.topic_name} · {Math.round(topic.accuracy)}%
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
              <p className="text-xs text-gray-500">
                {adaptiveSummary.missed_sessions} missed sessions · {adaptiveSummary.weak_topic_count} weak topics identified.
                This is a practice signal, not a predicted exam result.
              </p>
              {studyPlan?.purpose === "exit_exam" && (
                <button
                  type="button"
                  onClick={runAdaptiveReplan}
                  disabled={replanning || studyPlan?.status !== "active"}
                  className="rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {replanning
                    ? "Reorganizing…"
                    : (adaptiveSummary.revision_insights?.topics_due ?? 0) > 0
                      ? "Add due revisions & reorganize"
                      : "Reorganize my study plan"}
                </button>
              )}
            </div>
          </section>
        )}

        {live && isLoggedIn && studyPlan?.purpose === "exit_exam" && adaptiveSummary?.mock_exam_insights && (
          <section aria-labelledby="mock-exam-insights-heading" className="mb-8 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Target className="h-5 w-5 text-primary" />
                  <h2 id="mock-exam-insights-heading" className="font-extrabold text-gray-900">Timed mock exam performance</h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">{adaptiveSummary.mock_exam_insights.reason}</p>
              </div>
              <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-700">
                {adaptiveSummary.mock_exam_insights.label}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Mock exams", value: adaptiveSummary.mock_exam_insights.attempt_count.toString() },
                { label: "Average score", value: adaptiveSummary.mock_exam_insights.average_score === null ? "—" : `${Math.round(adaptiveSummary.mock_exam_insights.average_score)}%` },
                { label: "Latest score", value: adaptiveSummary.mock_exam_insights.latest_score === null ? "—" : `${Math.round(adaptiveSummary.mock_exam_insights.latest_score)}%` },
                { label: "Within time limit", value: adaptiveSummary.mock_exam_insights.time_limit_adherence_percentage === null ? "Not measured" : `${Math.round(adaptiveSummary.mock_exam_insights.time_limit_adherence_percentage)}%` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="mt-1 text-lg font-extrabold text-gray-900">{item.value}</p>
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm text-gray-600">
              <span>Score trend: <strong className="text-gray-900">{adaptiveSummary.mock_exam_insights.score_trend.replaceAll("_", " ")}</strong></span>
              {adaptiveSummary.mock_exam_insights.score_change !== null && (
                <span>Change against previous attempts: <strong className={adaptiveSummary.mock_exam_insights.score_change >= 0 ? "text-emerald-700" : "text-amber-700"}>
                  {adaptiveSummary.mock_exam_insights.score_change > 0 ? "+" : ""}{adaptiveSummary.mock_exam_insights.score_change} points
                </strong></span>
              )}
              {adaptiveSummary.mock_exam_insights.average_time_used_percentage !== null && (
                <span>Average time used: <strong className="text-gray-900">{Math.round(adaptiveSummary.mock_exam_insights.average_time_used_percentage)}%</strong></span>
              )}
            </div>
            {Object.keys(adaptiveSummary.mock_exam_insights.course_performance).length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="mb-2 text-sm font-bold text-gray-800">Performance by course</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {Object.entries(adaptiveSummary.mock_exam_insights.course_performance).map(([courseId, course]) => (
                    <div key={courseId} className="flex items-center justify-between gap-3 rounded-xl bg-gray-50 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">{course.course_name}</p>
                        <p className="text-xs text-gray-500">{course.attempt_count} attempt{course.attempt_count === 1 ? "" : "s"}</p>
                      </div>
                      <span className="shrink-0 text-sm font-extrabold text-gray-900">{Math.round(course.average_score)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            {adaptiveSummary.mock_exam_insights.recent_attempts.length > 0 && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="mb-2 text-sm font-bold text-gray-800">Recent timed attempts</p>
                <div className="space-y-2">
                  {adaptiveSummary.mock_exam_insights.recent_attempts.slice(0, 3).map((attempt) => (
                    <div key={attempt.attempt_id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-gray-100 px-3 py-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-gray-800">{attempt.exam_title}</p>
                        <p className="text-xs text-gray-500">{attempt.course_name || "Department practice"}{attempt.completed_at ? ` · ${attempt.completed_at.slice(0, 10)}` : ""}</p>
                      </div>
                      <div className="flex items-center gap-3 text-xs">
                        <strong className="text-sm text-gray-900">{Math.round(attempt.score)}%</strong>
                        <span className={attempt.within_time_limit === null ? "text-gray-500" : attempt.within_time_limit ? "text-emerald-700" : "text-amber-700"}>
                          {attempt.within_time_limit === null ? "Time not recorded" : attempt.within_time_limit ? "On time" : "Over time"}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}

        {live && isLoggedIn && adaptiveSummary?.learning_pace && (
          <section aria-labelledby="learning-pace-heading" className="mb-8 rounded-2xl border border-violet-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <Clock className="h-5 w-5 text-primary" />
                  <h2 id="learning-pace-heading" className="font-extrabold text-gray-900">Your learning pace</h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">{adaptiveSummary.learning_pace.reason}</p>
              </div>
              <span className="rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
                {adaptiveSummary.learning_pace.label}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Measured sessions", value: adaptiveSummary.learning_pace.completed_sessions_measured.toString() },
                { label: "Average active time", value: adaptiveSummary.learning_pace.average_actual_minutes === null ? "—" : `${Math.round(adaptiveSummary.learning_pace.average_actual_minutes)} min` },
                { label: "Planned baseline", value: adaptiveSummary.learning_pace.average_planned_minutes === null ? "—" : `${adaptiveSummary.learning_pace.average_planned_minutes} min` },
                { label: "Similar task estimate", value: adaptiveSummary.learning_pace.estimated_minutes_for_similar_task === null ? "Building evidence" : `${adaptiveSummary.learning_pace.estimated_minutes_for_similar_task} min` },
              ].map((item) => (
                <div key={item.label} className="rounded-xl bg-gray-50 p-3">
                  <p className="text-xs text-gray-500">{item.label}</p>
                  <p className="mt-1 text-lg font-extrabold text-gray-900">{item.value}</p>
                </div>
              ))}
            </div>
            {adaptiveSummary.learning_pace.task_type_estimates && (
              <div className="mt-4 border-t border-gray-100 pt-4">
                <p className="mb-2 text-sm font-bold text-gray-800">Time estimates by study activity</p>
                <div className="grid gap-2 sm:grid-cols-3">
                  {([
                    ["learn", "Learning"],
                    ["practice", "Practice"],
                    ["revision", "Revision"],
                  ] as const).map(([type, label]) => {
                    const estimate = adaptiveSummary.learning_pace?.task_type_estimates?.[type];
                    return (
                      <div key={type} className="rounded-xl border border-gray-100 bg-gray-50 p-3">
                        <p className="text-xs font-semibold text-gray-500">{label}</p>
                        <p className="mt-1 text-lg font-extrabold text-gray-900">
                          {estimate?.estimated_minutes_for_similar_task == null
                            ? "Learning your pace"
                            : `${estimate.estimated_minutes_for_similar_task} min`}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          {estimate?.sample_count ?? 0} measured sessions
                          {estimate?.confidence === "higher" ? " · higher confidence" : estimate?.confidence === "limited" ? " · early estimate" : ""}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
            <p className="mt-3 text-xs text-gray-500">
              Confidence: <strong className="text-gray-700">{adaptiveSummary.learning_pace.confidence.replaceAll("_", " ")}</strong>.
              Estimates appear after at least 3 measured sessions; 8 or more provide stronger evidence.
              Sessions without recorded active time are not counted.
            </p>
          </section>
        )}

        {live && isLoggedIn && adaptiveSummary?.revision_insights && (
          <section aria-labelledby="revision-insights-heading" className="mb-8 rounded-2xl border border-amber-100 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <RefreshCw className="h-5 w-5 text-amber-600" />
                  <h2 id="revision-insights-heading" className="font-extrabold text-gray-900">Smart revision schedule</h2>
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  Uses your completed topic quizzes to suggest when to review. It is a spaced-review guide, not a prediction that you have forgotten a topic.
                </p>
              </div>
              <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                {adaptiveSummary.revision_insights.label}
              </span>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:max-w-sm">
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Topics with practice evidence</p>
                <p className="mt-1 text-xl font-extrabold text-gray-900">{adaptiveSummary.revision_insights.topics_with_practice_evidence}</p>
              </div>
              <div className="rounded-xl bg-gray-50 p-3">
                <p className="text-xs text-gray-500">Topics ready to review</p>
                <p className="mt-1 text-xl font-extrabold text-gray-900">{adaptiveSummary.revision_insights.topics_due}</p>
              </div>
            </div>
            {adaptiveSummary.revision_insights.recommendations.length > 0 ? (
              <div className="mt-4 space-y-2">
                {adaptiveSummary.revision_insights.recommendations.slice(0, 5).map((item) => (
                  <div key={item.topic_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-gray-100 p-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-bold text-gray-900">{item.topic_name}</p>
                      <p className="mt-0.5 text-xs text-gray-500">
                        Latest quiz {Math.round(item.latest_accuracy)}% · recent {item.recent_accuracy == null ? "—" : `${Math.round(item.recent_accuracy)}%`} · {item.accuracy_trend === "insufficient_evidence" ? "trend building" : `${item.accuracy_trend}${item.accuracy_change == null ? "" : ` (${item.accuracy_change > 0 ? "+" : ""}${item.accuracy_change} pts)`}`} · {item.questions_attempted} questions · {item.days_since_practice ?? 0} days since practice · {item.confidence.replaceAll("_", " ")} confidence
                      </p>
                    </div>
                    <span className={item.due
                      ? "rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800"
                      : "rounded-full bg-gray-100 px-3 py-1 text-xs font-semibold text-gray-600"}>
                      {item.due ? "Review due" : `Review in ${Math.max(0, item.suggested_interval_days - (item.days_since_practice ?? 0))} days`}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-xl bg-gray-50 p-3 text-sm text-gray-600">
                Complete topic quizzes to build a revision schedule based on your own results.
              </p>
            )}
            <p className="mt-3 text-xs text-gray-500">{adaptiveSummary.revision_insights.method}</p>
          </section>
        )}

        {/* Week-over-week completion chart */}
        {live && isLoggedIn && allTasks.length > 0 && <WeekCompletionChart tasks={allTasks} />}

        {/* Week selector */}
        <div className="flex gap-2 overflow-x-auto pb-3 mb-8 no-scrollbar">
          {plan.map((d, i) => (
            <button
              key={d.day}
              onClick={() => setActiveDay(i)}
              className={`px-5 py-3 rounded-xl text-sm font-bold whitespace-nowrap transition-all ${
                activeDay === i
                  ? "bg-primary text-white shadow-lg shadow-primary/25"
                  : "bg-white text-gray-600 border border-gray-200 hover:border-primary/40"
              }`}
            >
              {d.day}
              <span
                className={`block text-[10px] font-semibold uppercase tracking-wide ${
                  activeDay === i ? "text-white/80" : "text-gray-600"
                }`}
              >
                {d.focus}
              </span>
              {live && isLoggedIn && d.tasks.length > 0 && (
                <span
                  className={`block text-[10px] font-bold mt-0.5 ${
                    d.tasks.every((t) => t.status === "completed")
                      ? "text-emerald-300"
                      : activeDay === i
                        ? "text-amber-200"
                        : "text-gray-400"
                  }`}
                >
                  {d.tasks.filter((t) => t.status === "completed").length}/{d.tasks.length} done
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Active day detail */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-16">
          <div className="lg:col-span-2 bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="px-8 py-6 border-b border-gray-100 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-extrabold text-gray-900">{day.day}</h2>
                <p className="text-sm text-gray-500 font-medium">{day.focus}</p>
              </div>
              <div className="flex items-center gap-2">
                {isLoggedIn && live && studyPlan && (
                  <button
                    onClick={togglePause}
                    disabled={pausing}
                    title={studyPlan.status === "active" ? "Pause plan" : "Resume plan"}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold transition-colors disabled:opacity-60"
                  >
                    {pausing ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    ) : studyPlan.status === "active" ? (
                      <Pause className="w-3.5 h-3.5" />
                    ) : (
                      <Play className="w-3.5 h-3.5" />
                    )}
                    {studyPlan.status === "active" ? "Pause" : "Resume"}
                  </button>
                )}
                <span className="px-4 py-1.5 rounded-full bg-primary/10 text-primary text-xs font-bold uppercase tracking-wider">
                  {day.tasks.length} sessions
                </span>
              </div>
            </div>
            <div className="divide-y divide-gray-50">
              {day.tasks.map((task, idx) => {
                const done = task.status === "completed";
                const skipped = task.status === "skipped";
                return (
                  <div
                    key={task.id ?? idx}
                    className={`flex items-center gap-5 px-8 py-5 hover:bg-gray-50/60 transition-colors group ${
                      done ? "opacity-70" : ""
                    }`}
                  >
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0 transition-transform group-hover:scale-110 ${
                        done
                          ? "bg-emerald-100 text-emerald-600"
                          : skipped
                            ? "bg-gray-100 text-gray-400"
                            : "bg-primary/10 text-primary"
                      }`}
                    >
                      {done ? (
                        <CircleCheck className="w-5 h-5" />
                      ) : skipped ? (
                        <SkipForward className="w-5 h-5" />
                      ) : (
                        <CheckCircle2 className="w-5 h-5" />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`font-bold text-gray-900 truncate ${done ? "line-through text-gray-400" : ""}`}>
                        {task.title}
                      </p>
                      <p className="text-xs text-gray-500">{task.time}</p>
                    </div>
                    <span
                      className={`hidden sm:inline-block px-3 py-1 rounded-full border text-xs font-semibold ${
                        CATEGORY_STYLES[task.category] || "bg-gray-100 text-gray-600 border-gray-200"
                      }`}
                    >
                      {task.category}
                    </span>
                    {isLoggedIn && live && task.id != null && !done && !skipped && (
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => setTaskStatus(task.id!, "completed")}
                          disabled={actionId === task.id}
                          title="Mark complete"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-bold transition-colors disabled:opacity-60"
                        >
                          {actionId === task.id ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <CircleCheck className="w-3.5 h-3.5" />
                          )}
                          Done
                        </button>
                        <button
                          onClick={() => setTaskStatus(task.id!, "skipped")}
                          disabled={actionId === task.id}
                          title="Skip task"
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-gray-100 hover:bg-gray-200 text-gray-600 text-xs font-bold transition-colors disabled:opacity-60"
                        >
                          <SkipForward className="w-3.5 h-3.5" />
                          Skip
                        </button>
                      </div>
                    )}
                    <ChevronRight className="w-4 h-4 text-gray-300 group-hover:text-primary group-hover:translate-x-1 transition-all" />
                  </div>
                );
              })}
            </div>
            <div className="px-8 py-5 bg-gradient-to-r from-primary/5 to-transparent flex items-center justify-between">
              <p className="text-sm text-gray-600 font-medium flex items-center gap-2">
                <Flame className="w-4 h-4 text-orange-500" />
                {live && isLoggedIn && liveTaskCount > 0
                  ? `${completedCount} of ${totalCount || day.tasks.length} sessions completed this week`
                  : isLoggedIn
                    ? "Generate your plan above to build your weekly schedule"
                    : guestData.dept
                      ? `${guestData.exams.length} real exams from the database shown here — sign in to personalize this schedule`
                      : `Complete ${day.tasks.length} sessions to keep your streak alive (sample schedule)`}
              </p>
              {!live && (
                <Link
                  href="/exams"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                >
                  Browse exams <ArrowRight className="w-4 h-4" />
                </Link>
              )}
              {live && isLoggedIn && (
                <Link
                  href="/study-analytics"
                  className="inline-flex items-center gap-1.5 text-sm font-bold text-primary hover:underline"
                >
                  View analytics <ArrowRight className="w-4 h-4" />
                </Link>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7">
              <h3 className="font-extrabold text-gray-900 mb-4 flex items-center gap-2">
                <GraduationCap className="w-5 h-5 text-primary" />
                Start with your department
              </h3>
              <p className="text-sm text-gray-600 mb-5">
                Pick your department to see its exit-exam blueprint and tailor this plan to the exact courses and themes you will be tested on.
              </p>
              <Link
                href="/blueprint"
                className="w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-xl font-bold transition flex items-center justify-center gap-2 shadow-lg shadow-primary/20 hover:scale-[1.02]"
              >
                Open Blueprint <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {isLoggedIn && notificationPreferences && (
              <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
                <h3 className="font-extrabold text-gray-900 mb-1 flex items-center gap-2">
                  <BellRing className="h-5 w-5 text-primary" /> Study notifications
                </h3>
                <p className="mb-4 text-xs text-gray-500">Control in-app reminders. Push delivery can be enabled when a supported device channel is connected.</p>
                <div className="space-y-3">
                  {([
                    ["in_app_enabled", "In-app notifications"],
                    ["reminders_enabled", "Upcoming study reminders"],
                    ["missed_task_enabled", "Missed-task alerts"],
                  ] as const).map(([key, label]) => (
                    <label key={key} className="flex items-center justify-between gap-3 text-sm text-gray-700">
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={notificationPreferences[key]}
                        onChange={(event) => setNotificationPreferences((current) => current ? { ...current, [key]: event.target.checked } : current)}
                        className="h-4 w-4 rounded border-gray-300 accent-[#594fb6]"
                      />
                    </label>
                  ))}
                  <label className="block text-sm text-gray-700">
                    <span className="mb-1 block font-medium">Reminder lead time</span>
                    <select
                      value={notificationPreferences.reminder_lead_minutes}
                      onChange={(event) => setNotificationPreferences((current) => current ? { ...current, reminder_lead_minutes: Number(event.target.value) } : current)}
                      className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm"
                    >
                      {[5, 10, 15, 30, 60, 120].map((minutes) => <option key={minutes} value={minutes}>{minutes} minutes before</option>)}
                    </select>
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <label className="text-xs text-gray-500">
                      Quiet hours start
                      <input type="time" value={notificationPreferences.quiet_hours_start?.slice(0, 5) || ""} onChange={(event) => setNotificationPreferences((current) => current ? { ...current, quiet_hours_start: event.target.value || null } : current)} className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 text-sm text-gray-800"/>
                    </label>
                    <label className="text-xs text-gray-500">
                      Quiet hours end
                      <input type="time" value={notificationPreferences.quiet_hours_end?.slice(0, 5) || ""} onChange={(event) => setNotificationPreferences((current) => current ? { ...current, quiet_hours_end: event.target.value || null } : current)} className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 text-sm text-gray-800"/>
                    </label>
                  </div>
                  <p className="text-[11px] text-gray-400">Leave both quiet-hour fields empty to disable quiet hours.</p>
                  <button onClick={saveNotificationPreferences} disabled={notificationSaving} className="w-full rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white disabled:opacity-60">
                    {notificationSaving ? "Saving…" : "Save notification settings"}
                  </button>
                  {notificationMessage && <p role="status" className="text-xs text-gray-600">{notificationMessage}</p>}
                </div>
              </div>
            )}

            <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-7">
              <h3 className="font-extrabold text-gray-900 mb-4">Why this plan works</h3>
              <div className="space-y-4">
                {EXTRAS.map((extra) => (
                  <div key={extra.title} className="flex gap-3">
                    <div className="w-9 h-9 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                      <extra.icon className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 text-sm">{extra.title}</p>
                      <p className="text-xs text-gray-500 leading-relaxed">{extra.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Call to action */}
        <div className="bg-gradient-to-br from-primary to-indigo-700 rounded-3xl p-10 text-white flex flex-col md:flex-row items-center justify-between gap-6">
          <div>
            <h2 className="text-2xl font-extrabold mb-2">Ready to start today&apos;s session?</h2>
            <p className="text-white/80">Jump straight into study mode or test mode with your department&apos;s exam.</p>
          </div>
          <div className="flex gap-3 flex-shrink-0">
            <Link
              href="/study-materials"
              className="px-6 py-3 bg-white text-primary rounded-xl font-bold hover:scale-105 transition"
            >
              Study Materials
            </Link>
            <Link href="/exams" className="px-6 py-3 bg-black/20 hover:bg-black/30 text-white rounded-xl font-bold transition">
              Take an Exam
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
