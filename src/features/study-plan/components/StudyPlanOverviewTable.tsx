"use client";

import { useMemo, useState } from "react";
import {
  GraduationCap,
  BookOpen,
  FileCheck,
  Clock,
  Sparkles,
  Target,
  CalendarDays,
  ChevronRight,
  ChevronDown,
  Layers,
  Play,
  Pause,
  CheckCircle2,
  AlertCircle,
  User,
  Zap,
  BarChart3,
  ListTodo,
  Flame,
  CalendarClock,
  RefreshCw,
  Building2,
} from "lucide-react";
import type { StudyPlan } from "@shared/lib/apiTypes";

const GOAL_ICONS: Record<string, typeof GraduationCap> = {
  "Exit Exam": GraduationCap,
  "Entrance Exam": BookOpen,
  "Final Exam": FileCheck,
  "Mid Exam": Clock,
  "Personal Study": Sparkles,
};

const STATUS_STYLES: Record<string, string> = {
  active: "bg-emerald-100 text-emerald-700",
  completed: "bg-blue-100 text-blue-700",
  paused: "bg-amber-100 text-amber-700",
  cancelled: "bg-gray-100 text-gray-500",
};

const STATUS_ICONS: Record<string, typeof CheckCircle2> = {
  active: Play,
  completed: CheckCircle2,
  paused: Pause,
  cancelled: AlertCircle,
};

const PURPOSE_LABELS: Record<string, string> = {
  exit_exam: "Exit Exam",
  entrance_exam: "Entrance Exam",
  final_exam: "Final Exam",
  mid_exam: "Mid Exam",
  other: "Personal Study",
};

interface StudyPlanOverviewTableProps {
  plans: StudyPlan[];
  loading?: boolean;
  onSelectPlan?: (plan: StudyPlan) => void;
  onCreatePlan?: () => void;
}

function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100 animate-pulse">
      <td className="px-4 py-3"><div className="h-4 w-32 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 w-28 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-24 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden xl:table-cell"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden sm:table-cell"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-8 w-8 bg-gray-100 rounded-lg" /></td>
    </tr>
  );
}

function PlaceholderRow({ index }: { index: number }) {
  const rows = [
    { title: "Exit Exam Study Plan", goal: "Exit Exam", dept: "Computer Science", date: "2026-12-15", hours: "3h/day", accuracy: "85%", progress: "45%" },
    { title: "Final Exam Prep", goal: "Final Exam", dept: "Pharmacy", date: "2026-11-20", hours: "2h/day", accuracy: "72%", progress: "72%" },
    { title: "Mid Semester Review", goal: "Mid Exam", dept: "Nursing", date: "2026-10-10", hours: "2h/day", accuracy: "91%", progress: "100%" },
  ];
  const r = rows[index % rows.length];
  const GoalIcon = GOAL_ICONS[r.goal] || Target;

  return (
    <tr className="border-b border-gray-50 opacity-50">
      <td className="px-4 py-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg bg-[#594fb6]/5 flex items-center justify-center">
            <GoalIcon className="w-4 h-4 text-[#594fb6]/40" />
          </div>
          <span className="text-sm font-medium text-gray-400 italic">{r.title}</span>
        </div>
      </td>
      <td className="px-4 py-3">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-400 uppercase">{r.goal}</span>
      </td>
      <td className="px-4 py-3 hidden md:table-cell">
        <span className="text-sm text-gray-400">{r.dept}</span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <span className="text-sm text-gray-400">{r.date}</span>
      </td>
      <td className="px-4 py-3 hidden lg:table-cell">
        <span className="text-sm text-gray-400">{r.hours}</span>
      </td>
      <td className="px-4 py-3 hidden xl:table-cell">
        <span className="text-sm text-gray-400">{r.accuracy}</span>
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden max-w-[80px]">
            <div className="bg-gray-300 h-full rounded-full" style={{ width: r.progress }} />
          </div>
          <span className="text-[11px] text-gray-400">{r.progress}</span>
        </div>
      </td>
      <td className="px-4 py-3 hidden sm:table-cell">
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 text-gray-400 uppercase">active</span>
      </td>
      <td className="px-4 py-3">
        <div className="w-8 h-8 rounded-lg bg-gray-50 border border-dashed border-gray-200" />
      </td>
    </tr>
  );
}

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_ABBR: Record<string, string> = { Sunday: "Sun", Monday: "Mon", Tuesday: "Tue", Wednesday: "Wed", Thursday: "Thu", Friday: "Fri", Saturday: "Sat" };
const DAY_COLORS: Record<string, string> = {
  Sunday: "bg-red-50 border-red-200 text-red-700",
  Monday: "bg-blue-50 border-blue-200 text-blue-700",
  Tuesday: "bg-emerald-50 border-emerald-200 text-emerald-700",
  Wednesday: "bg-amber-50 border-amber-200 text-amber-700",
  Thursday: "bg-purple-50 border-purple-200 text-purple-700",
  Friday: "bg-pink-50 border-pink-200 text-pink-700",
  Saturday: "bg-gray-50 border-gray-200 text-gray-600",
};

function TargetHierarchy({ targets }: { targets: any[] }) {
  // Group targets by type: courses → chapters → topics → subtopics
  const courses = targets.filter((t) => t.target_type === "course" || t.course_id);
  const chapters = targets.filter((t) => t.target_type === "chapter" || t.chapter_id);
  const topics = targets.filter((t) => t.target_type === "topic" || t.topic_id);
  const subtopics = targets.filter((t) => t.target_type === "sub_topic" || t.sub_topic_id);
  const hasTargets = targets.length > 0;

  if (!hasTargets) return null;

  return (
    <div className="space-y-3">
      {/* Courses */}
      {courses.length > 0 && (
        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <BookOpen className="w-3 h-3 text-[#594fb6]" /> Courses ({courses.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {courses.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#594fb6]/10 border border-[#594fb6]/20 text-xs font-bold text-[#594fb6]">
                {t.course?.code && <span className="text-[9px] font-mono opacity-70">{t.course.code}</span>}
                {t.course?.name || `Course #${t.course_id}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Chapters */}
      {chapters.length > 0 && (
        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Layers className="w-3 h-3 text-blue-500" /> Chapters ({chapters.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {chapters.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-blue-50 border border-blue-200 text-xs font-semibold text-blue-700">
                {t.chapter?.name || `Chapter #${t.chapter_id}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Topics */}
      {topics.length > 0 && (
        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Target className="w-3 h-3 text-emerald-500" /> Topics ({topics.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {topics.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-emerald-50 border border-emerald-200 text-xs font-semibold text-emerald-700">
                {t.topic?.name || `Topic #${t.topic_id}`}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Subtopics */}
      {subtopics.length > 0 && (
        <div>
          <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
            <Target className="w-3 h-3 text-amber-500" /> Subtopics ({subtopics.length})
          </p>
          <div className="flex flex-wrap gap-1.5">
            {subtopics.map((t, i) => (
              <span key={i} className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-700">
                {t.subTopic?.name || t.topic?.name || `Subtopic #${t.sub_topic_id}`}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function WeeklyScheduleView({ schedule, availabilities }: { schedule?: Record<string, { enabled: boolean; start: string; end: string }>; availabilities?: any[] }) {
  // Merge frontend schedule and backend availabilities
  const daySlots: Record<string, { start: string; end: string } | null> = {};

  // Start with backend availabilities (day_of_week: 0=Sun..6=Sat)
  if (availabilities && availabilities.length > 0) {
    for (const a of availabilities) {
      const dayName = DAY_NAMES[a.day_of_week] || DAY_NAMES[0];
      daySlots[dayName] = { start: a.start_time || "08:00", end: a.end_time || "10:00" };
    }
  }

  // Overlay frontend schedule (overrides if present)
  if (schedule) {
    for (const [day, slot] of Object.entries(schedule)) {
      if (slot?.enabled && slot.start && slot.end) {
        daySlots[day] = { start: slot.start, end: slot.end };
      } else if (!slot?.enabled) {
        // explicitly disabled
        if (!daySlots[day]) daySlots[day] = null;
      }
    }
  }

  const hasAny = Object.values(daySlots).some((v) => v !== null);
  if (!hasAny) return null;

  return (
    <div>
      <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2 flex items-center gap-1.5">
        <CalendarClock className="w-3 h-3 text-[#594fb6]" /> Weekly Schedule
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-1.5">
        {DAY_NAMES.map((day) => {
          const slot = daySlots[day];
          const isOff = slot === null || slot === undefined;
          return (
            <div
              key={day}
              className={`rounded-lg border px-2.5 py-2 text-center transition-colors ${
                isOff
                  ? "bg-gray-50 border-gray-200 opacity-50"
                  : DAY_COLORS[day] || "bg-gray-50 border-gray-200"
              }`}
            >
              <div className="text-[10px] font-bold uppercase tracking-wide">{DAY_ABBR[day]}</div>
              {isOff ? (
                <div className="text-[10px] text-gray-400 mt-0.5">OFF</div>
              ) : (
                <>
                  <div className="text-xs font-bold mt-0.5">{slot!.start}</div>
                  <div className="text-[9px] opacity-70">to</div>
                  <div className="text-xs font-bold">{slot!.end}</div>
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function PlanDetailRow({ plan }: { plan: StudyPlan }) {
  const goalLabel = PURPOSE_LABELS[plan.goal_type || ""] || plan.goal_type || plan.exam_type || "Study";
  const selectedCourses = plan.selected_courses || [];
  const tasks = plan.tasks || [];
  const targets = plan.targets || [];
  const availabilities = plan.availabilities || [];
  const completedTasks = tasks.filter((t) => t.status === "completed");
  const skippedTasks = tasks.filter((t) => t.status === "skipped");
  const pendingTasks = tasks.filter((t) => t.status === "pending");

  // Task type breakdown
  const theoryTasks = tasks.filter((t) => t.task_type === "theory");
  const practiceTasks = tasks.filter((t) => t.task_type === "practice");
  const revisionTasks = tasks.filter((t) => t.task_type === "revision");

  return (
    <tr className="border-b border-gray-100 bg-gray-50/50">
      <td colSpan={9} className="px-4 py-4 space-y-4">
        {/* Row 1: Plan Info + Schedule + Progress */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Identity */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Plan Details</p>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-gray-600">
                <Layers className="w-3 h-3 text-gray-400" />
                <span className="font-medium">ID:</span> {plan.id}
              </div>
              {plan.student_name && (
                <div className="flex items-center gap-2 text-gray-600">
                  <User className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">Student:</span> {plan.student_name}
                </div>
              )}
              {(plan.institution || plan.university_name) && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Building2 className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">University:</span> {plan.institution || plan.university_name}
                </div>
              )}
              {plan.stream && (
                <div className="flex items-center gap-2 text-gray-600">
                  <BookOpen className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">Stream:</span> {plan.stream}
                </div>
              )}
              {plan.created_at && (
                <div className="flex items-center gap-2 text-gray-600">
                  <CalendarClock className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">Created:</span> {plan.created_at}
                </div>
              )}
            </div>
          </div>

          {/* Dates & Duration */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Timeline</p>
            <div className="space-y-1.5 text-xs">
              {plan.start_date && (
                <div className="flex items-center gap-2 text-gray-600">
                  <CalendarDays className="w-3 h-3 text-emerald-400" />
                  <span className="font-medium">Start:</span> {plan.start_date}
                </div>
              )}
              {plan.exam_date && (
                <div className="flex items-center gap-2 text-gray-600">
                  <CalendarDays className="w-3 h-3 text-red-400" />
                  <span className="font-medium">Exam Date:</span> {plan.exam_date}
                </div>
              )}
              {plan.duration_days && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">Duration:</span> {plan.duration_days} days
                </div>
              )}
              {plan.daily_hours && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Zap className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">Daily Goal:</span> {plan.daily_hours}h ({plan.daily_study_goal || plan.daily_goal_minutes || Math.round((plan.daily_hours || 2) * 60)} min)
                </div>
              )}
              {plan.est_completion && (
                <div className="flex items-center gap-2 text-gray-600">
                  <CheckCircle2 className="w-3 h-3 text-[#594fb6]" />
                  <span className="font-medium">Est. Completion:</span> {plan.est_completion}
                </div>
              )}
            </div>
          </div>

          {/* Progress & Analytics */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Progress</p>
            <div className="space-y-1.5 text-xs">
              <div className="flex items-center gap-2 text-gray-600">
                <ListTodo className="w-3 h-3 text-gray-400" />
                <span className="font-medium">Tasks:</span> {plan.total_tasks || 0} total
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                <span className="font-medium">Completed:</span> {plan.completed_tasks || 0}
              </div>
              {plan.remaining_tasks != null && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-3 h-3 text-amber-400" />
                  <span className="font-medium">Remaining:</span> {plan.remaining_tasks}
                </div>
              )}
              {plan.skipped_tasks != null && plan.skipped_tasks > 0 && (
                <div className="flex items-center gap-2 text-gray-600">
                  <AlertCircle className="w-3 h-3 text-red-400" />
                  <span className="font-medium">Skipped:</span> {plan.skipped_tasks}
                </div>
              )}
              {(plan.average_score != null || plan.overall_accuracy != null || plan.accuracy != null) && (
                <div className="flex items-center gap-2 text-gray-600">
                  <BarChart3 className="w-3 h-3 text-[#594fb6]" />
                  <span className="font-medium">Accuracy:</span> {plan.average_score || plan.overall_accuracy || plan.accuracy}%
                </div>
              )}
              {(plan.total_study_time != null || plan.total_study_minutes != null) && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Clock className="w-3 h-3 text-blue-400" />
                  <span className="font-medium">Study time:</span> {plan.total_study_hours || ((plan.total_study_time || plan.total_study_minutes || 0) / 60).toFixed(1)}h
                </div>
              )}
              {plan.current_streak != null && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Flame className="w-3 h-3 text-orange-400" />
                  <span className="font-medium">Streak:</span> {plan.current_streak} days
                </div>
              )}
              {plan.questions_answered != null && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Target className="w-3 h-3 text-[#594fb6]" />
                  <span className="font-medium">Questions:</span> {plan.questions_answered} answered, {plan.questions_correct || 0} correct
                </div>
              )}
            </div>
          </div>

          {/* Task Type Breakdown */}
          <div className="space-y-2">
            <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider">Task Breakdown</p>
            <div className="space-y-1.5 text-xs">
              {tasks.length > 0 && (
                <div className="flex items-center gap-2 text-gray-600">
                  <ListTodo className="w-3 h-3 text-gray-400" />
                  <span className="font-medium">{tasks.length} task{tasks.length === 1 ? "" : "s"} scheduled</span>
                  <span className="text-gray-400">({completedTasks.length} done, {skippedTasks.length} skipped, {pendingTasks.length} pending)</span>
                </div>
              )}
              {theoryTasks.length > 0 && (
                <div className="flex items-center gap-2 text-gray-600">
                  <BookOpen className="w-3 h-3 text-[#594fb6]" />
                  <span className="font-medium">Theory:</span> {theoryTasks.length} tasks
                  <span className="text-gray-400">({theoryTasks.filter((t) => t.status === "completed").length} done)</span>
                </div>
              )}
              {practiceTasks.length > 0 && (
                <div className="flex items-center gap-2 text-gray-600">
                  <Target className="w-3 h-3 text-emerald-500" />
                  <span className="font-medium">Practice:</span> {practiceTasks.length} tasks
                  <span className="text-gray-400">({practiceTasks.filter((t) => t.status === "completed").length} done)</span>
                </div>
              )}
              {revisionTasks.length > 0 && (
                <div className="flex items-center gap-2 text-gray-600">
                  <RefreshCw className="w-3 h-3 text-amber-500" />
                  <span className="font-medium">Revision:</span> {revisionTasks.length} tasks
                  <span className="text-gray-400">({revisionTasks.filter((t) => t.status === "completed").length} done)</span>
                </div>
              )}
              {tasks.length === 0 && (
                <p className="text-[10px] text-gray-400 italic">No tasks generated yet</p>
              )}
            </div>
            {selectedCourses.length > 0 && (
              <div className="mt-2">
                <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-1">Selected Courses</p>
                <div className="flex flex-wrap gap-1">
                  {selectedCourses.map((c, i) => (
                    <span key={i} className="px-1.5 py-0.5 rounded bg-[#594fb6]/10 text-[10px] font-semibold text-[#594fb6]">{c}</span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Row 2: Target Hierarchy (course → chapter → topic → subtopic) */}
        {targets.length > 0 && (
          <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
            <TargetHierarchy targets={targets} />
          </div>
        )}

        {/* Row 3: Weekly Schedule with per-day times */}
        <WeeklyScheduleView schedule={plan.weekly_schedule} availabilities={availabilities} />

        {/* Row 4: Recent Activity & Timeline */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {/* Recent Activity */}
          {plan.recent_activity && (
            <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Recent Activity</p>
              <div className="space-y-1.5 text-xs">
                {plan.recent_activity.last_topic_studied && plan.recent_activity.last_topic_studied !== "N/A" && (
                  <div className="flex items-start gap-2 text-gray-600">
                    <BookOpen className="w-3 h-3 text-[#594fb6] mt-0.5 shrink-0" />
                    <span><span className="font-semibold">Last topic:</span> {plan.recent_activity.last_topic_studied}</span>
                  </div>
                )}
                {plan.recent_activity.last_question_attempted && plan.recent_activity.last_question_attempted !== "N/A" && (
                  <div className="flex items-start gap-2 text-gray-600">
                    <Target className="w-3 h-3 text-emerald-500 mt-0.5 shrink-0" />
                    <span><span className="font-semibold">Last quiz:</span> {plan.recent_activity.last_question_attempted}</span>
                  </div>
                )}
                {plan.recent_activity.last_study_session && (
                  <div className="flex items-start gap-2 text-gray-600">
                    <Clock className="w-3 h-3 text-blue-400 mt-0.5 shrink-0" />
                    <span><span className="font-semibold">Last session:</span> {plan.recent_activity.last_study_session}</span>
                  </div>
                )}
                {plan.last_activity && (
                  <div className="flex items-start gap-2 text-gray-600">
                    <CalendarClock className="w-3 h-3 text-gray-400 mt-0.5 shrink-0" />
                    <span><span className="font-semibold">Last activity:</span> {plan.last_activity}</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Learning Timeline */}
          {plan.learning_timeline && plan.learning_timeline.length > 0 && (
            <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
              <p className="text-[10px] font-bold text-gray-500 uppercase tracking-wider mb-2">Learning Timeline</p>
              <div className="flex gap-2 overflow-x-auto pb-1">
                {plan.learning_timeline.map((item) => (
                  <div key={item.id} className="shrink-0 px-3 py-2 rounded-lg bg-gray-50 border border-gray-200 min-w-[140px]">
                    <div className="text-[10px] font-bold text-gray-800 truncate">{item.title}</div>
                    <div className="flex items-center gap-2 mt-1">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                        item.status === "completed" ? "bg-emerald-100 text-emerald-700" :
                        item.status === "pending" ? "bg-amber-100 text-amber-700" :
                        "bg-gray-100 text-gray-500"
                      }`}>{item.status}</span>
                      {item.scheduled_date && (
                        <span className="text-[9px] text-gray-400">{item.scheduled_date}</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function StudyPlanOverviewTable({
  plans,
  loading = false,
  onSelectPlan,
  onCreatePlan,
}: StudyPlanOverviewTableProps) {
  const [expandedId, setExpandedId] = useState<string | number | null>(null);

  const sortedPlans = useMemo(
    () =>
      [...plans].sort((a, b) => {
        const order = { active: 0, paused: 1, completed: 2, cancelled: 3 };
        const aO = order[a.status as keyof typeof order] ?? 4;
        const bO = order[b.status as keyof typeof order] ?? 4;
        if (aO !== bO) return aO - bO;
        return new Date(b.created_at || 0).getTime() - new Date(a.created_at || 0).getTime();
      }),
    [plans],
  );

  const toggleExpand = (id: string | number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-[#594fb6]/10 flex items-center justify-center">
            <Layers className="w-4.5 h-4.5 text-[#594fb6]" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-gray-900">Study Plans</h3>
            <p className="text-[11px] text-gray-500">
              {loading ? "Loading..." : `${plans.length} plan${plans.length === 1 ? "" : "s"}`}
            </p>
          </div>
        </div>
        {onCreatePlan && (
          <button onClick={onCreatePlan} className="text-xs font-bold text-[#594fb6] hover:text-[#4a409d] transition-colors">
            + New Plan
          </button>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Plan</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Goal</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">Department</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Exam Date</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Daily</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden xl:table-cell">Accuracy</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Progress</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden sm:table-cell">Status</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider w-12"></th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 4 }).map((_, i) => <SkeletonRow key={`sk-${i}`} />)
            ) : plans.length === 0 ? (
              Array.from({ length: 3 }).map((_, i) => <PlaceholderRow key={`ph-${i}`} index={i} />)
            ) : (
              sortedPlans.map((plan) => {
                const GoalIcon = GOAL_ICONS[plan.goal_type || ""] || Target;
                const StatusIcon = STATUS_ICONS[plan.status || "active"] || CheckCircle2;
                const completed = plan.completed_tasks || 0;
                const total = plan.total_tasks || 0;
                const progress = total > 0 ? Math.round((completed / total) * 100) : Number(plan.progress_percentage || plan.overall_progress || plan.progress || 0);
                const accuracy = plan.average_score || plan.overall_accuracy || plan.accuracy || null;
                const isExpanded = expandedId === plan.id;

                return (
                  <>
                    <tr
                      key={plan.id}
                      className="border-b border-gray-50 hover:bg-[#594fb6]/[0.02] transition-colors cursor-pointer group"
                      onClick={() => toggleExpand(plan.id)}
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-lg bg-[#594fb6]/10 flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                            <GoalIcon className="w-4 h-4 text-[#594fb6]" />
                          </div>
                          <div className="min-w-0">
                            <span className="text-sm font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors truncate max-w-[200px] block">
                              {plan.title || plan.name || `${PURPOSE_LABELS[plan.goal_type || ""] || plan.goal_type || "Study"} Plan`}
                            </span>
                            {plan.student_name && (
                              <span className="text-[10px] text-gray-400 block truncate max-w-[200px]">{plan.student_name}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#594fb6]/10 text-[#594fb6] uppercase">
                          {PURPOSE_LABELS[plan.goal_type || ""] || plan.goal_type || plan.exam_type || "Study"}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden md:table-cell">
                        <span className="text-sm text-gray-600 truncate max-w-[160px] block">
                          {plan.department_name || plan.department || "—"}
                        </span>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <CalendarDays className="w-3 h-3 text-gray-400 shrink-0" />
                          {plan.exam_date || "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden lg:table-cell">
                        <div className="flex items-center gap-1 text-sm text-gray-600">
                          <Clock className="w-3 h-3 text-gray-400 shrink-0" />
                          {plan.daily_hours || plan.daily_study_goal ? `${plan.daily_hours || Math.round((plan.daily_study_goal || 120) / 60)}h` : "—"}
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden xl:table-cell">
                        {accuracy != null ? (
                          <div className="flex items-center gap-1 text-sm">
                            <BarChart3 className="w-3 h-3 text-[#594fb6]" />
                            <span className={`font-bold ${Number(accuracy) >= 80 ? "text-emerald-600" : Number(accuracy) >= 50 ? "text-amber-600" : "text-red-500"}`}>
                              {accuracy}%
                            </span>
                          </div>
                        ) : (
                          <span className="text-xs text-gray-400">—</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2 min-w-[100px]">
                          <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${
                                progress >= 100 ? "bg-emerald-500" : progress > 50 ? "bg-[#594fb6]" : "bg-amber-400"
                              }`}
                              style={{ width: `${Math.min(100, progress)}%` }}
                            />
                          </div>
                          <span className="text-[11px] font-bold text-gray-600 tabular-nums w-14 text-right">
                            {completed}/{total}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 hidden sm:table-cell">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          STATUS_STYLES[plan.status || "active"] || STATUS_STYLES.active
                        }`}>
                          <StatusIcon className="w-3 h-3" />
                          {plan.status_label || plan.status || "active"}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <ChevronDown className={`w-4 h-4 text-gray-300 group-hover:text-[#594fb6] transition-all ${isExpanded ? "rotate-180 text-[#594fb6]" : ""}`} />
                      </td>
                    </tr>
                    {isExpanded && <PlanDetailRow key={`detail-${plan.id}`} plan={plan} />}
                  </>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      {!loading && plans.length === 0 && (
        <div className="px-5 py-4 border-t border-gray-100 bg-gray-50/50 text-center">
          <p className="text-xs text-gray-500">
            Create your first study plan to see your tasks, progress, and schedule here.
          </p>
        </div>
      )}
    </div>
  );
}
