"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { apiClient } from "@shared/lib/apiClient";
import {
  ArrowLeft, ArrowRight, BookOpen, CalendarDays, Check, CheckCircle2,
  ChevronLeft, ChevronRight, Clock3, ExternalLink, FileText, Loader2,
  Sparkles, Target, TimerReset
} from "lucide-react";
import type { StudyPlan, StudyPlanFeasibility, StudyPlanTask } from "@shared/lib/apiTypes";
import { studyPlanApi } from "../studyPlanApi";
import { findWeakTopicForTarget } from "../adaptiveRevision";
import StudyTaskQuiz from "./StudyTaskQuiz";
import { localDateKey, formatStudyDate } from "../studyPlanDates";

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const DAY_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

interface StudyTaskMaterial {
  id?: number | string;
  title?: string;
  name?: string;
  description?: string | null;
  type?: string | null;
  material_type?: string | null;
  open_url?: string | null;
  material_url?: string | null;
  url?: string | null;
  file_url?: string | null;
  download_url?: string | null;
  link?: string | null;
}

interface TaskContentAvailability {
  usable_materials_count: number;
  approved_practice_questions_count: number;
  learn_available: boolean;
  practice_available: boolean;
}

function formatTime(task: StudyPlanTask) {
  if (task.scheduled_time) return task.scheduled_time;
  if (task.start_time && task.end_time) return `${task.start_time.slice(0, 5)} – ${task.end_time.slice(0, 5)}`;
  if (task.start_time) return task.start_time.slice(0, 5);
  return "Flexible time";
}

function taskContext(task: StudyPlanTask) {
  const target = task.target;
  return target?.course?.name || target?.chapter?.name || target?.topic?.name || target?.subTopic?.name || "";
}

function materialTitle(material: StudyTaskMaterial) {
  return String(material?.title || material?.name || "Study resource");
}

function materialHref(material: StudyTaskMaterial) {
  const value = material?.open_url
    || (material?.type === "short_note" && material?.id ? `/short-notes/${material.id}` : null)
    || material?.material_url
    || material?.url
    || material?.file_url
    || material?.download_url
    || material?.link;
  return typeof value === "string" && /^(https?:\/\/|\/)/i.test(value) ? value : null;
}

export default function StudyPlanToday() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [tasks, setTasks] = useState<StudyPlanTask[]>([]);
  const [feasibility, setFeasibility] = useState<StudyPlanFeasibility | null>(null);
  const [selectedDate, setSelectedDate] = useState(localDateKey());
  const [weekOffset, setWeekOffset] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyTask, setBusyTask] = useState<string | null>(null);
  const [materialsFor, setMaterialsFor] = useState<string | null>(null);
  const [materials, setMaterials] = useState<Record<string, StudyTaskMaterial[]>>({});
  const [contentAvailability, setContentAvailability] = useState<Record<string, TaskContentAvailability>>({});
  const [materialsError, setMaterialsError] = useState<Record<string, string>>({});
  const [materialsLoading, setMaterialsLoading] = useState<string | null>(null);
  const [replanning, setReplanning] = useState(false);
  const [revisionTaskBusy, setRevisionTaskBusy] = useState<string | null>(null);
  const [replanMessage, setReplanMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await studyPlanApi.getCurrentStudyPlan();
      setPlan(result.plan);
      setTasks(result.tasks);
      if (result.plan) {
        try {
          setFeasibility(await studyPlanApi.getFeasibility(result.plan.id));
        } catch {
          // Content readiness is supplemental; a failed check must not block today's plan.
          setFeasibility(null);
        }
      } else {
        setFeasibility(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your daily plan could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const weekDates = useMemo(() => {
    const today = new Date();
    const day = today.getDay();
    const mondayOffset = day === 0 ? -6 : 1 - day;
    const monday = new Date(today.getFullYear(), today.getMonth(), today.getDate() + mondayOffset + weekOffset * 7);
    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + index);
      return {
        date,
        key: localDateKey(date),
        dayName: DAY_NAMES[date.getDay()],
        short: DAY_SHORT[date.getDay()],
        isToday: localDateKey(date) === localDateKey(),
      };
    });
  }, [weekOffset]);

  const tasksForDate = useMemo(() => tasks
    .filter((task) => task.status !== "unscheduled" && task.scheduled_date === selectedDate)
    .sort((a, b) => String(a.start_time || a.scheduled_time || "").localeCompare(String(b.start_time || b.scheduled_time || ""))),
  [tasks, selectedDate]);

  const selectedDateObj = useMemo(() => {
    const [year, month, day] = selectedDate.split("-").map(Number);
    return new Date(year, month - 1, day);
  }, [selectedDate]);

  const completedToday = tasksForDate.filter((task) => task.status === "completed").length;
  const pendingToday = tasksForDate.filter((task) => task.status === "pending").length;
  const completion = tasksForDate.length ? Math.round(completedToday / tasksForDate.length * 100) : 0;
  const totalCompleted = tasks.filter((task) => task.status === "completed").length;
  const unscheduledTasks = tasks.filter((task) => task.status === "unscheduled");

  const isScheduledStudyDay = (date: Date) => {
    const day = date.getDay();
    const availability = plan?.availabilities?.find((item) => Number(item.day_of_week) === day);
    if (availability) return true;
    if (plan?.weekly_schedule) return Boolean(plan.weekly_schedule[DAY_NAMES[day]]?.enabled);
    return tasks.some((task) => task.scheduled_date === localDateKey(date));
  };

  const completeTask = async (task: StudyPlanTask) => {
    setBusyTask(String(task.id));
    setError("");
    try {
      await studyPlanApi.completeTask(task.id);
      setTasks((current) => current.map((item) => String(item.id) === String(task.id)
        ? { ...item, status: "completed", completed_at: new Date().toISOString() }
        : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : "This task could not be marked complete. Please retry.");
    } finally {
      setBusyTask(null);
    }
  };

  const skipTask = async (task: StudyPlanTask) => {
    setBusyTask(String(task.id));
    setError("");
    try {
      await studyPlanApi.skipTask(task.id);
      setTasks((current) => current.map((item) => String(item.id) === String(task.id)
        ? { ...item, status: "skipped" }
        : item));
    } catch (err) {
      setError(err instanceof Error ? err.message : "This task could not be skipped. Please retry.");
    } finally {
      setBusyTask(null);
    }
  };

  const replanSchedule = async () => {
    if (!plan) return;
    setReplanning(true);
    setReplanMessage("");
    setError("");
    try {
      const result = await studyPlanApi.replanStudyPlan(plan.id);
      setReplanMessage(result.message || "Your remaining sessions have been reorganized.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your remaining schedule could not be reorganized.");
    } finally {
      setReplanning(false);
    }
  };

  const scheduleTargetedRevision = async (task: StudyPlanTask) => {
    if (!plan) return;
    const topicId = task.target?.topic_id ?? task.target?.subTopic?.topic_id;
    if (!topicId) {
      setReplanMessage("This task does not identify a curriculum topic, so a topic-specific revision session cannot be scheduled.");
      return;
    }

    setRevisionTaskBusy(String(task.id));
    setReplanMessage("");
    setError("");
    try {
      const summary = await studyPlanApi.getAdaptiveSummary(plan.id);
      const weakTopics = Array.isArray(summary?.weak_topics) ? summary.weak_topics : [];
      const weakTopic = findWeakTopicForTarget(task.target, weakTopics);

      if (!weakTopic) {
        setReplanMessage("No revision session was added yet. Ofijan schedules targeted revision when this topic has at least five recorded questions and cumulative accuracy below 65%.");
        return;
      }

      const result = await studyPlanApi.replanStudyPlan(plan.id);
      if (result?.success === false) {
        setReplanMessage(result.message || "The study plan could not be reorganized. Check your saved availability.");
        return;
      }

      const added = Number(result?.revision_tasks_added || 0);
      setReplanMessage(
        added > 0
          ? `Added a targeted revision session for ${weakTopic.topic_name || "this topic"}. ${result.message || ""}`.trim()
          : `A revision session for ${weakTopic.topic_name || "this topic"} was already in your plan. ${result.message || ""}`.trim()
      );
      // Refresh the timetable without unmounting StudyTaskQuiz, so the student
      // can keep reading the answer explanations for the quiz they just took.
      const refreshed = await studyPlanApi.getCurrentStudyPlan();
      setPlan(refreshed.plan);
      setTasks(refreshed.tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your topic evidence could not be checked for a revision session.");
    } finally {
      setRevisionTaskBusy(null);
    }
  };

  const fetchMaterials = async (task: StudyPlanTask) => {
    const id = String(task.id);
    setMaterialsLoading(id);
    setMaterialsError((current) => ({ ...current, [id]: "" }));
    try {
      const result = await apiClient.studyPlan.getTaskMaterials(task.id);
      const items = Array.isArray(result.data) ? result.data as StudyTaskMaterial[] : [];
      setMaterials((current) => ({ ...current, [id]: items }));
      if (result.content_availability) {
        setContentAvailability((current) => ({ ...current, [id]: result.content_availability as TaskContentAvailability }));
      }
    } catch {
      // A network/API failure is not evidence that the topic has no study resources.
      setMaterialsError((current) => ({ ...current, [id]: "We couldn't load this topic's study resources. Check your connection and try again." }));
    } finally {
      setMaterialsLoading((current) => current === id ? null : current);
    }
  };

  const loadMaterials = async (task: StudyPlanTask) => {
    const id = String(task.id);
    if (materialsFor === id) {
      setMaterialsFor(null);
      return;
    }
    setMaterialsFor(id);
    if (materials[id] !== undefined && !materialsError[id]) return;
    await fetchMaterials(task);
  };

  if (loading) return <div className="flex min-h-[50vh] items-center justify-center"><Loader2 className="h-8 w-8 animate-spin text-[#594fb6]" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#594fb6]"><Sparkles className="h-4 w-4" /> Ofijan Study Coach</div>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Today&apos;s study plan</h1>
          <p className="mt-2 text-sm text-slate-500">{plan?.department_name || plan?.department || "Exit Exam preparation"} · Turn each session into progress.</p>
        </div>
        <Link href="/student/study-plan" className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:text-[#594fb6] sm:self-auto"><ArrowLeft className="h-4 w-4" /> Overview</Link>
      </header>

      {error && <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700"><span>{error}</span><button type="button" onClick={() => void load()} className="font-bold underline">Reload</button></div>}
      {replanMessage && <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">{replanMessage}</div>}
      {feasibility?.content_readiness && feasibility.content_readiness.status !== "not_assessed" && (
        <section aria-labelledby="study-content-readiness" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">Before you study</p>
              <h2 id="study-content-readiness" className="mt-1 text-base font-black text-slate-900">Learning content readiness</h2>
              <p className="mt-1 max-w-3xl text-xs leading-5 text-slate-600">{feasibility.content_readiness.message}</p>
            </div>
            <span className={`rounded-full px-3 py-1 text-[10px] font-extrabold ${feasibility.content_readiness.status === "ready" ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}>
              {feasibility.content_readiness.status === "ready" ? "Content ready" : "Content gaps found"}
            </span>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black text-slate-900">{feasibility.content_readiness.targets_assessed}</p><p className="text-[10px] text-slate-500">Targets checked</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black text-slate-900">{feasibility.content_readiness.both_ready_count}</p><p className="text-[10px] text-slate-500">Materials + practice</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black text-slate-900">{feasibility.content_readiness.no_materials_count}</p><p className="text-[10px] text-slate-500">Without materials</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><p className="text-lg font-black text-slate-900">{feasibility.content_readiness.no_questions_count}</p><p className="text-[10px] text-slate-500">Without practice</p></div>
          </div>
          {feasibility.content_readiness.gaps.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="text-[11px] font-extrabold text-slate-700">Topics needing content</p>
              <ul className="mt-2 space-y-2">
                {feasibility.content_readiness.gaps.slice(0, 5).map((gap) => (
                  <li key={gap.target_id} className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <span className="font-semibold text-slate-700">{gap.name}</span>
                    <span className="text-slate-500">{gap.learn_available ? "Lesson ready" : "No lesson"} · {gap.approved_practice_questions_count} approved questions</span>
                  </li>
                ))}
              </ul>
              {feasibility.content_readiness.gaps.length > 5 && <p className="mt-2 text-[10px] text-slate-500">Showing 5 of {feasibility.content_readiness.gaps.length} targets with content gaps. All remain in your curriculum plan.</p>}
            </div>
          )}
        </section>
      )}
      {plan && (unscheduledTasks.length > 0 || tasks.some((task) => task.status === "missed" || ((task.status === "pending" || task.status === "in_progress") && task.scheduled_date && task.scheduled_date < localDateKey()))) && (
        <div className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-4 sm:flex-row sm:items-center sm:justify-between">
          <div><p className="text-sm font-extrabold text-amber-950">{unscheduledTasks.length > 0 ? "Some tasks need a time slot." : "Some sessions were missed."}</p><p className="mt-1 text-xs leading-5 text-amber-800">{unscheduledTasks.length > 0 ? `${unscheduledTasks.length} task(s) could not fit into your saved availability. Add more study time or extend your exam date, then try scheduling again.` : "Reorganize unfinished work around your available times and add revision for topics where your results show difficulty."}</p></div>
          <button type="button" onClick={() => void replanSchedule()} disabled={replanning} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-amber-800 disabled:opacity-50">{replanning ? <Loader2 className="h-4 w-4 animate-spin" /> : <CalendarDays className="h-4 w-4" />}{replanning ? "Reorganizing…" : unscheduledTasks.length > 0 ? "Try scheduling again" : "Replan my remaining sessions"}</button>
        </div>
      )}
      {plan && unscheduledTasks.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-white p-4 sm:p-5">
          <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-wider text-amber-700">Needs a time slot</p><h2 className="mt-1 text-base font-black text-slate-900">Unscheduled study tasks</h2></div><span className="rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-extrabold text-amber-800">{unscheduledTasks.length}</span></div>
          <div className="mt-3 divide-y divide-slate-100">{unscheduledTasks.map((task) => <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="text-xs font-extrabold text-slate-800">{task.title || "Study task"}</p>{task.description && <p className="mt-1 max-w-2xl text-[11px] leading-5 text-slate-500">{task.description}</p>}</div><span className="shrink-0 text-[11px] font-bold text-slate-500">{task.planned_minutes ? `${task.planned_minutes} min` : "Duration not set"}</span></div>)}</div>
          <p className="mt-2 text-[11px] leading-5 text-slate-500">These tasks were not marked as missed. They are waiting for a realistic time slot in your schedule.</p>
        </section>
      )}

      {!plan ? (
        <div className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white px-6 py-14 text-center shadow-sm">
          <CalendarDays className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 text-xl font-black text-slate-900">Your study plan starts here</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Create an Exit Exam Study Coach plan to get a personal weekly timetable and daily sessions.</p><Link href="/student/study-plan/create" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-sm font-extrabold text-white">Create my plan <ArrowRight className="h-4 w-4" /></Link>
        </div>
      ) : (
        <>
          <section className="overflow-hidden rounded-[1.75rem] bg-[#17143f] p-5 text-white shadow-[0_22px_65px_-42px_rgba(30,27,75,0.8)] sm:p-7">
            <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-200">Selected day</p><h2 className="mt-1 text-2xl font-black">{selectedDate === localDateKey() ? "Today" : DAY_NAMES[selectedDateObj.getDay()]}, {formatStudyDate(selectedDate, { day: "numeric", month: "long" })}</h2><p className="mt-1 text-sm text-white/60">{tasksForDate.length ? `${completedToday} of ${tasksForDate.length} sessions completed` : isScheduledStudyDay(selectedDateObj) ? "No sessions returned for this day." : "A rest day in your current schedule."}</p></div>
              <div className="flex items-center gap-5 rounded-2xl border border-white/10 bg-white/[0.07] px-5 py-3"><div><p className="text-2xl font-black tabular-nums text-amber-300">{completedToday}/{tasksForDate.length}</p><p className="text-[10px] font-bold uppercase tracking-wider text-white/55">Completed</p></div><div className="h-10 w-px bg-white/15" /><div><p className="text-2xl font-black tabular-nums">{pendingToday}</p><p className="text-[10px] font-bold uppercase tracking-wider text-white/55">Pending</p></div></div>
            </div>
            <div className="mt-6 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-violet-300 transition-all" style={{ width: `${completion}%` }} /></div>
            <div className="mt-2 flex justify-between text-[10px] font-bold text-white/45"><span>Daily completion</span><span>{completion}%</span></div>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Weekly schedule</p><h3 className="mt-1 text-lg font-black text-slate-950">Choose a study day</h3></div>
              <div className="flex items-center gap-1"><button type="button" aria-label="Previous week" onClick={() => setWeekOffset((value) => value - 1)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"><ChevronLeft className="h-5 w-5" /></button><button type="button" aria-label="Next week" onClick={() => setWeekOffset((value) => value + 1)} className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100"><ChevronRight className="h-5 w-5" /></button></div>
            </div>
            <div className="grid grid-cols-7 gap-1.5 sm:gap-3">
              {weekDates.map((item) => {
                const dayTasks = tasks.filter((task) => task.scheduled_date === item.key);
                const done = dayTasks.filter((task) => task.status === "completed").length;
                const active = item.key === selectedDate;
                const studyDay = isScheduledStudyDay(item.date);
                return <button key={item.key} type="button" onClick={() => setSelectedDate(item.key)} aria-pressed={active} className={`min-w-0 rounded-xl border px-1 py-3 text-center transition sm:rounded-2xl sm:px-2 sm:py-4 ${active ? "border-[#594fb6] bg-[#594fb6] text-white shadow-lg shadow-violet-900/15" : item.isToday ? "border-violet-200 bg-violet-50 text-slate-900" : "border-slate-200 bg-white text-slate-700 hover:border-violet-200 hover:bg-violet-50/50"}`}>
                  <span className={`block text-[10px] font-extrabold uppercase ${active ? "text-white/65" : "text-slate-400"}`}>{item.short}</span><span className="mt-1 block text-lg font-black tabular-nums">{item.date.getDate()}</span>
                  <span className={`mx-auto mt-2 block h-1.5 w-1.5 rounded-full ${dayTasks.length ? active ? "bg-amber-300" : "bg-[#594fb6]" : studyDay ? active ? "bg-white/45" : "bg-violet-200" : "bg-transparent"}`} />
                  {dayTasks.length > 0 && <span className={`mt-1 block text-[9px] font-bold ${active ? "text-white/75" : "text-slate-400"}`}>{done}/{dayTasks.length}</span>}
                </button>;
              })}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-5">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Your sessions</p><h3 className="mt-1 text-xl font-black text-slate-950">{tasksForDate.length ? "Work through your focus list" : "Nothing scheduled here"}</h3></div>
              <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-extrabold text-slate-600">{tasksForDate.length} sessions</span>
            </div>
            {tasksForDate.length === 0 ? (
              <div className="py-12 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-50 text-[#594fb6]"><CalendarDays className="h-6 w-6" /></div><p className="mt-4 text-sm font-extrabold text-slate-800">{isScheduledStudyDay(selectedDateObj) ? "No tasks were generated for this date" : "Take a recovery day"}</p><p className="mx-auto mt-1 max-w-md text-xs leading-5 text-slate-500">{isScheduledStudyDay(selectedDateObj) ? "Your saved plan has no sessions scheduled here. Check another day or refresh the plan." : "Your current availability marks this as a rest day. Use it to recharge or revise freely."}</p><button type="button" onClick={() => setSelectedDate(localDateKey())} className="mt-4 text-xs font-extrabold text-[#594fb6] hover:underline">Return to today</button></div>
            ) : (
              <div className="divide-y divide-slate-100">
                {tasksForDate.map((task, index) => {
                  const isComplete = task.status === "completed";
                  const isSkipped = task.status === "skipped";
                  const isMissed = task.status === "missed";
                  const taskId = String(task.id);
                  const expanded = materialsFor === taskId;
                  const taskMaterials = materials[taskId] || [];
                  const availability = contentAvailability[taskId];
                  const targetName = taskContext(task);
                  return <article key={task.id} className="py-5 first:pt-5 last:pb-0">
                    <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                      <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${isComplete ? "bg-emerald-50 text-emerald-600" : isSkipped ? "bg-slate-100 text-slate-400" : "bg-violet-50 text-[#594fb6]"}`}>{isComplete ? <CheckCircle2 className="h-5 w-5" /> : task.task_type === "practice" ? <Target className="h-5 w-5" /> : <BookOpen className="h-5 w-5" />}</div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2"><span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Session {index + 1}</span><span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${isComplete ? "bg-emerald-50 text-emerald-700" : isSkipped ? "bg-slate-100 text-slate-500" : "bg-amber-50 text-amber-700"}`}>{task.status || "pending"}</span></div>
                        <h4 className={`mt-1 text-base font-extrabold ${isComplete ? "text-slate-400 line-through" : "text-slate-950"}`}>{task.title || "Study session"}</h4>
                        {targetName && <p className="mt-1 text-xs font-semibold text-[#594fb6]">{targetName}</p>}
                        {task.description && <p className="mt-2 max-w-2xl text-xs leading-5 text-slate-500">{task.description}</p>}
                        <div className="mt-3 flex flex-wrap gap-x-4 gap-y-2 text-[11px] font-semibold text-slate-500"><span className="inline-flex items-center gap-1.5"><Clock3 className="h-3.5 w-3.5" />{formatTime(task)}</span>{(task.duration_minutes || task.planned_minutes) ? <span className="inline-flex items-center gap-1.5"><TimerReset className="h-3.5 w-3.5" />{task.duration_minutes || task.planned_minutes} minutes</span> : null}{task.task_type && <span className="capitalize">{task.task_type}</span>}{task.blueprint_weight != null && <span className="rounded-md bg-violet-50 px-2 py-1 font-extrabold text-violet-700">Blueprint share {Number(task.blueprint_weight).toFixed(1)}%</span>}</div>
                      </div>
                      <div className="flex shrink-0 items-center gap-2 sm:justify-end">
                        <button type="button" onClick={() => void loadMaterials(task)} aria-expanded={expanded} className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-violet-50 px-3 py-2 text-[11px] font-extrabold text-[#594fb6] transition hover:border-violet-300 hover:bg-violet-100"><BookOpen className="h-3.5 w-3.5" /> {expanded ? "Hide lesson" : "Step 1 · Learn"}</button>
                        {!isComplete && !isSkipped && !isMissed && <button type="button" disabled={busyTask === taskId} onClick={() => void completeTask(task)} className="inline-flex items-center gap-1.5 rounded-lg bg-[#594fb6] px-3 py-2 text-[11px] font-extrabold text-white transition hover:bg-[#483e9d] disabled:opacity-50">{busyTask === taskId ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />} Complete</button>}
                        <span className="hidden text-[10px] leading-4 text-slate-400 xl:inline">Completion tracks activity; mastery is measured separately from your practice answers.</span>
                        {isComplete && <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700"><CheckCircle2 className="h-4 w-4" /> Done</span>}
                        {isSkipped && <span className="text-xs font-bold text-slate-400">Skipped</span>}
                        {isMissed && <span className="text-xs font-extrabold text-amber-700">Missed · replan to continue</span>}
                      </div>
                    </div>
                    {expanded && <div className="ml-0 mt-4 rounded-xl border border-violet-100 bg-violet-50/60 p-4 sm:ml-14"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-extrabold text-slate-800">Step 1 · Learn this topic</p><p className="mt-1 text-[10px] text-slate-500">Read a linked lesson or open a recommended resource before practice.</p></div><button type="button" onClick={() => setMaterialsFor(null)} className="text-[10px] font-bold text-slate-500 hover:text-slate-800">Close</button></div>{materialsLoading === taskId ? <p className="mt-3 inline-flex items-center gap-2 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin" /> Finding linked resources…</p> : materialsError[taskId] ? <div role="alert" className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-3"><p className="text-xs font-bold text-amber-900">Study resources could not be loaded.</p><p className="mt-1 text-[11px] leading-5 text-amber-800">{materialsError[taskId]}</p><button type="button" onClick={() => void fetchMaterials(task)} className="mt-2 text-[11px] font-extrabold text-amber-900 underline">Try again</button></div> : taskMaterials.length ? <div className="mt-3 space-y-2">{taskMaterials.map((material, materialIndex) => { const href = materialHref(material); return <div key={String(material.id ?? materialIndex)} className="rounded-lg bg-white px-3 py-3"><div className="flex items-center justify-between gap-3"><span className="flex min-w-0 items-center gap-2 text-xs font-bold text-slate-700"><FileText className="h-4 w-4 shrink-0 text-[#594fb6]" /><span className="truncate">{materialTitle(material)}</span></span>{href ? <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex shrink-0 items-center gap-1 text-[10px] font-extrabold text-[#594fb6] hover:underline">Open <ExternalLink className="h-3 w-3" /></a> : <span className="shrink-0 text-[10px] font-semibold text-slate-400">No viewer link</span>}</div>{material.description && <p className="mt-1.5 pl-6 text-[11px] leading-5 text-slate-500">{material.description}</p>}{material.material_type && <p className="mt-1.5 pl-6 text-[9px] font-bold uppercase tracking-wider text-slate-400">{material.material_type.replaceAll("_", " ")}</p>}</div>; })}</div> : <div className="mt-3 rounded-lg border border-dashed border-violet-200 bg-white/80 px-3 py-3"><p className="text-xs font-bold text-slate-700">{availability?.approved_practice_questions_count === 0 ? "No usable lesson or approved practice questions are available yet." : "No usable lesson is available for this topic yet."}</p><p className="mt-1 text-[11px] leading-5 text-slate-500">{availability?.approved_practice_questions_count === 0 ? "This curriculum topic remains in your plan, but Ofijan cannot generate a topic quiz until approved questions are added. You can review related course materials while this content gap is addressed." : availability ? `${availability.approved_practice_questions_count} approved practice question(s) are available for Step 2.` : "You can still continue to Step 2 and test your understanding with approved topic questions."}</p></div>}</div>}
                    {!isSkipped && task.status !== "missed" && task.status !== "unscheduled" && (task.target?.topic_id || task.target?.sub_topic_id || task.target?.chapter_id) && (
                      <div className="sm:ml-14">
                        <StudyTaskQuiz
                          task={task}
                          availableQuestionCount={availability?.approved_practice_questions_count ?? null}
                          onCompleted={() => setTasks((current) => current.map((item) =>
                            String(item.id) === taskId
                              ? { ...item, status: "completed", completed_at: new Date().toISOString() }
                              : item
                          ))}
                          onRequestRevision={() => void scheduleTargetedRevision(task)}
                          revisionLoading={revisionTaskBusy === taskId}
                        />
                      </div>
                    )}

                  </article>;
                })}
              </div>
            )}
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50/70 px-5 py-4"><div><p className="text-sm font-extrabold text-slate-900">Keep your plan realistic</p><p className="mt-1 text-xs text-slate-600">A missed session is a signal to adjust your routine—not a reason to give up.</p></div><Link href="/student/study-plan/progress" className="inline-flex items-center gap-2 text-xs font-extrabold text-[#594fb6] hover:underline">Review progress <ArrowRight className="h-4 w-4" /></Link></div>
        </>
      )}
    </div>
  );
}
