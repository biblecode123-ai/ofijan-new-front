"use client";

import { useEffect, useState, useMemo } from "react";
import Link from "next/link";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  ArrowRight,
  Bot,
  Check,
  ChevronLeft,
  ChevronRight,
  CalendarDays,
  Target,
} from "lucide-react";
import { studyPlanApi } from "../studyPlanApi";
import type { StudyPlan, StudyPlanTask } from "@shared/lib/apiTypes";
import AITutorModal from "./AITutorModal";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function StudyPlanToday() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [allTasks, setAllTasks] = useState<StudyPlanTask[]>([]);
  const [weekOffset, setWeekOffset] = useState(0);
  const [aiModalOpen, setAiModalOpen] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const { plan: p, tasks } = await studyPlanApi.getCurrentStudyPlan();
        setPlan(p);
        setAllTasks(tasks);
      } catch (e) {
        // Study plan load failed - UI will show empty state
      }
    }
    load();
  }, []);

  const today = new Date();
  const todayStr = today.toISOString().split("T")[0];
  const todayDayName = DAY_NAMES[today.getDay()];

  // Build the week dates (Mon–Sun) for the current week offset
  const weekDates = useMemo(() => {
    const startOfWeek = new Date(today);
    const dayOfWeek = today.getDay();
    const mondayOffset = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
    startOfWeek.setDate(today.getDate() + mondayOffset + weekOffset * 7);

    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(startOfWeek);
      d.setDate(startOfWeek.getDate() + i);
      return {
        date: d,
        dateStr: d.toISOString().split("T")[0],
        dayName: DAY_NAMES[d.getDay()],
        dayShort: DAY_SHORT[d.getDay()],
        isToday: d.toISOString().split("T")[0] === todayStr,
        isPast: d < today && d.toISOString().split("T")[0] !== todayStr,
      };
    });
  }, [weekOffset, todayStr]);

  // Tasks grouped by date
  const tasksByDate = useMemo(() => {
    const map: Record<string, StudyPlanTask[]> = {};
    allTasks.forEach((t) => {
      const d = t.scheduled_date || "";
      if (!map[d]) map[d] = [];
      map[d].push(t);
    });
    return map;
  }, [allTasks]);

  // Today's tasks
  const todayTasks = useMemo(() => tasksByDate[todayStr] || [], [tasksByDate, todayStr]);

  // Weekly schedule from plan
  const weeklySchedule = plan?.weekly_schedule || {};

  // Progress stats
  const completedCount = allTasks.filter((t) => t.status === "completed").length;
  const totalCount = allTasks.length;
  const progressPercent = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  // Today's progress
  const todayCompleted = todayTasks.filter((t) => t.status === "completed").length;
  const todayTotal = todayTasks.length;
  const todayPercent = todayTotal > 0 ? Math.round((todayCompleted / todayTotal) * 100) : 0;

  const toggleTask = async (taskId: number | string) => {
    await studyPlanApi.completeTask(taskId);
    setAllTasks((prev) =>
      prev.map((t) =>
        String(t.id) === String(taskId)
          ? { ...t, status: "completed", completed_at: new Date().toISOString() }
          : t
      )
    );
  };

  const taskTypeIcon = (type: string | null | undefined) => {
    switch (type) {
      case "theory": return <BookOpen className="w-4 h-4" />;
      case "practice": return <Target className="w-4 h-4" />;
      case "revision": return <CheckCircle2 className="w-4 h-4" />;
      default: return <BookOpen className="w-4 h-4" />;
    }
  };

  const taskTypeColor = (type: string | null | undefined) => {
    switch (type) {
      case "theory": return "bg-blue-100 text-blue-700";
      case "practice": return "bg-purple-100 text-purple-700";
      case "revision": return "bg-emerald-100 text-emerald-700";
      default: return "bg-gray-100 text-gray-700";
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-[#594fb6] via-indigo-600 to-[#7b6fd8] rounded-3xl p-8 text-white shadow-lg">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-semibold mb-3">
              <Clock className="w-3.5 h-3.5" /> TODAY&apos;S STUDY PLAN
            </div>
            <h1 className="text-3xl font-extrabold">
              {today.toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
            </h1>
            <p className="text-sm text-white/80 mt-1">
              {todayTotal > 0
                ? `${todayCompleted} of ${todayTotal} sessions completed today`
                : weeklySchedule[todayDayName]?.enabled
                  ? "No tasks scheduled yet. Start studying!"
                  : "Today is a rest day. No sessions scheduled."
              }
            </p>
          </div>

          <div className="bg-white/10 backdrop-blur-md rounded-2xl p-4 text-center border border-white/20 shrink-0">
            <span className="text-3xl font-black text-amber-300">{todayCompleted}/{todayTotal || "—"}</span>
            <span className="block text-xs font-semibold text-white/80 uppercase tracking-wide mt-1">Today</span>
          </div>
        </div>

        {/* Overall Progress */}
        <div className="mt-6">
          <div className="flex items-center justify-between text-xs text-white/70 mb-1">
            <span>Overall Progress</span>
            <span>{completedCount}/{totalCount} tasks ({progressPercent}%)</span>
          </div>
          <div className="bg-white/20 h-2.5 rounded-full overflow-hidden">
            <div
              className="bg-amber-300 h-full transition-all duration-500 rounded-full"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Weekly Calendar Strip */}
      <div className="bg-white rounded-3xl p-6 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between mb-4">
          <button
            onClick={() => setWeekOffset((w) => w - 1)}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-gray-600" />
          </button>
          <h3 className="font-bold text-gray-900 flex items-center gap-2">
            <CalendarDays className="w-4 h-4 text-[#594fb6]" />
            Week of {weekDates[0].date.toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </h3>
          <button
            onClick={() => setWeekOffset((w) => w + 1)}
            className="p-2 rounded-xl hover:bg-gray-100 transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-gray-600" />
          </button>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {weekDates.map((wd) => {
            const dayTasks = tasksByDate[wd.dateStr] || [];
            const dayCompleted = dayTasks.filter((t) => t.status === "completed").length;
            const dayTotal = dayTasks.length;
            const isRestDay = !weeklySchedule[wd.dayName]?.enabled;
            const hasTasks = dayTotal > 0;

            return (
              <div
                key={wd.dateStr}
                className={`p-3 rounded-2xl border text-center transition-all ${
                  wd.isToday
                    ? "bg-[#594fb6] text-white border-[#594fb6] ring-2 ring-[#594fb6]/30 shadow-md"
                    : wd.isPast
                      ? "bg-gray-50 border-gray-200"
                      : isRestDay
                        ? "bg-gray-50/50 border-dashed border-gray-200"
                        : "bg-white border-gray-200 hover:border-[#594fb6]/40"
                }`}
              >
                <span className={`text-xs font-bold ${wd.isToday ? "text-white/80" : "text-gray-500"}`}>
                  {wd.dayShort}
                </span>
                <span className={`block text-lg font-extrabold mt-1 ${wd.isToday ? "text-white" : "text-gray-900"}`}>
                  {wd.date.getDate()}
                </span>
                {isRestDay ? (
                  <span className={`block text-[10px] mt-1 ${wd.isToday ? "text-white/60" : "text-gray-400"}`}>
                    Rest
                  </span>
                ) : hasTasks ? (
                  <div className="mt-1.5">
                    <span className={`block text-[10px] font-medium ${wd.isToday ? "text-white/80" : "text-gray-600"}`}>
                      {dayCompleted}/{dayTotal}
                    </span>
                    <div className={`h-1 rounded-full mt-1 ${wd.isToday ? "bg-white/30" : "bg-gray-200"}`}>
                      <div
                        className="bg-amber-400 h-full rounded-full transition-all"
                        style={{ width: `${dayTotal > 0 ? (dayCompleted / dayTotal) * 100 : 0}%` }}
                      />
                    </div>
                  </div>
                ) : (
                  <span className={`block text-[10px] mt-1 ${wd.isToday ? "text-white/60" : "text-gray-400"}`}>
                    —
                  </span>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Today's Timetable */}
      <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100">
        <div className="flex items-center justify-between border-b border-gray-100 pb-4 mb-6">
          <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <Clock className="w-5 h-5 text-[#594fb6]" /> Today&apos;s Timetable
          </h2>
          <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
            {todayPercent}% Done
          </span>
        </div>

        {!weeklySchedule[todayDayName]?.enabled ? (
          <div className="py-12 text-center bg-gray-50 rounded-2xl">
            <CalendarDays className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-500 font-medium">Today is a rest day — no sessions scheduled.</p>
            <p className="text-sm text-gray-400 mt-1">Enjoy your break or use it for self-study.</p>
          </div>
        ) : todayTasks.length === 0 ? (
          <div className="py-12 text-center bg-amber-50 rounded-2xl border border-amber-200">
            <Target className="w-10 h-10 text-amber-400 mx-auto mb-3" />
            <p className="text-amber-700 font-medium">No tasks scheduled for today yet.</p>
            <p className="text-sm text-amber-600 mt-1">Your study plan may still be generating.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {todayTasks.map((task) => {
              const isCompleted = task.status === "completed";
              return (
                <div
                  key={task.id}
                  className={`flex items-center gap-4 p-5 rounded-2xl border transition-all ${
                    isCompleted
                      ? "bg-emerald-50/60 border-emerald-200"
                      : "bg-white border-gray-200 hover:border-[#594fb6]"
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => toggleTask(task.id)}
                    className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 transition-all ${
                      isCompleted
                        ? "bg-emerald-600 text-white"
                        : "border-2 border-gray-300 hover:border-[#594fb6]"
                    }`}
                  >
                    {isCompleted && <Check className="w-4 h-4" />}
                  </button>

                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${taskTypeColor(task.task_type)}`}>
                    {taskTypeIcon(task.task_type)}
                  </div>

                  <div className="flex-1 min-w-0">
                    <h4 className={`font-bold text-sm ${isCompleted ? "line-through text-gray-400" : "text-gray-900"}`}>
                      {task.title}
                    </h4>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-xs text-gray-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {task.scheduled_time || "Anytime"}
                      </span>
                      <span className="text-xs text-gray-500">
                        {task.duration_minutes ? `${task.duration_minutes} min` : ""}
                      </span>
                      <span className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${taskTypeColor(task.task_type)}`}>
                        {task.task_type || "study"}
                      </span>
                    </div>
                  </div>

                  {!isCompleted && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => setAiModalOpen(true)}
                        className="px-3 py-2 bg-[#594fb6]/10 hover:bg-[#594fb6] text-[#594fb6] hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        <Bot className="w-3.5 h-3.5" /> AI
                      </button>
                      <Link
                        href="/exams"
                        className="px-3 py-2 bg-gray-100 hover:bg-[#594fb6] text-gray-700 hover:text-white rounded-xl text-xs font-bold transition-all flex items-center gap-1.5"
                      >
                        Start <ArrowRight className="w-3 h-3" />
                      </Link>
                    </div>
                  )}

                  {isCompleted && (
                    <span className="text-xs font-bold text-emerald-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" /> Done
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <AITutorModal
        isOpen={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        topicName={todayTasks[0]?.title || "Study Session"}
      />
    </div>
  );
}
