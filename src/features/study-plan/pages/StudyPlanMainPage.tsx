"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3,
  GraduationCap, RefreshCw, Sparkles, Target
} from "lucide-react";
import type { StudyPlan, StudyPlanTask } from "@shared/lib/apiTypes";
import StudentLayout from "@shared/components/StudentLayout";
import Loader from "@shared/components/Loader";
import { studyPlanApi } from "../studyPlanApi";
import { daysUntil, formatStudyDate, localDateKey } from "../studyPlanDates";

function taskTime(task: StudyPlanTask) {
  if (task.scheduled_time) return task.scheduled_time;
  if (task.start_time && task.end_time) return `${task.start_time.slice(0, 5)} – ${task.end_time.slice(0, 5)}`;
  return task.start_time ? task.start_time.slice(0, 5) : "Time flexible";
}

export default function StudyPlanMainPage() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [plans, setPlans] = useState<StudyPlan[]>([]);
  const [tasks, setTasks] = useState<StudyPlanTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true); else setLoading(true);
    setError("");
    try {
      const result = await studyPlanApi.getCurrentStudyPlan();
      setPlan(result.plan);
      setPlans(result.plans);
      setTasks(result.tasks);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your study plan could not be loaded.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const today = localDateKey();
  const completed = tasks.filter((task) => task.status === "completed").length;
  const skipped = tasks.filter((task) => task.status === "skipped").length;
  const unscheduled = tasks.filter((task) => task.status === "unscheduled").length;
  const pending = tasks.filter((task) => ["pending", "in_progress", "missed"].includes(task.status || ""));
  const completionEligibleTasks = tasks.filter((task) => task.status !== "skipped" && task.status !== "unscheduled");
  const progress = completionEligibleTasks.length ? Math.round(completed / completionEligibleTasks.length * 100) : 0;
  const daysLeft = daysUntil(plan?.exam_date);
  const todayCount = tasks.filter((task) => task.status !== "unscheduled" && task.scheduled_date === today).length;
  const nextTasks = useMemo(() => pending
    .filter((task) => task.scheduled_date && task.scheduled_date >= today)
    .sort((a, b) => String(a.scheduled_date).localeCompare(String(b.scheduled_date)) ||
      String(a.start_time || "").localeCompare(String(b.start_time || "")))
    .slice(0, 4), [pending, today]);
  const otherPlans = plans.filter((item) => String(item.id) !== String(plan?.id));

  if (loading) {
    return <StudentLayout><div className="flex min-h-[60vh] items-center justify-center"><Loader /></div></StudentLayout>;
  }

  return (
    <StudentLayout>
      <main className="min-h-screen bg-[#f7f7fc] pb-16">
        <div className="mx-auto max-w-6xl px-4 pb-5 pt-7 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.18em] text-[#594fb6]"><Sparkles className="h-4 w-4" /> Ofijan Study Coach</div>
              <h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950 sm:text-4xl">Your path to Exit Exam day.</h1>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">A focused daily roadmap built around your department, available study time and curriculum.</p>
            </div>
            <button type="button" onClick={() => void load(true)} disabled={refreshing} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition hover:border-violet-200 hover:text-[#594fb6] disabled:opacity-50"><RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} /> Refresh</button>
          </div>

          <nav aria-label="Study Coach sections" className="mt-7 flex gap-1 overflow-x-auto rounded-2xl border border-slate-200 bg-white p-1.5 shadow-sm">
            <span className="rounded-xl bg-[#594fb6] px-4 py-2.5 text-xs font-extrabold text-white">Overview</span>
            <Link href="/student/study-plan/today" className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 transition hover:bg-violet-50 hover:text-[#594fb6]">Today&apos;s plan</Link>
            <Link href="/student/study-plan/progress" className="rounded-xl px-4 py-2.5 text-xs font-bold text-slate-500 transition hover:bg-violet-50 hover:text-[#594fb6]">Progress</Link>
          </nav>

          {error && <div role="alert" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800"><span>{error}</span><button type="button" onClick={() => void load()} className="font-extrabold underline">Try again</button></div>}
          {plan && unscheduled > 0 && (
            <div role="status" className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
              <div>
                <p className="text-sm font-extrabold text-amber-950">{unscheduled} study task{unscheduled === 1 ? "" : "s"} need a time slot.</p>
                <p className="mt-1 text-xs leading-5 text-amber-800">These tasks are not counted as scheduled sessions. Add availability or extend your study timeline, then reorganize your plan.</p>
              </div>
              <Link href="/student/study-plan/today" className="inline-flex items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-2 text-xs font-extrabold text-white hover:bg-amber-800">Review tasks <ArrowRight className="h-3.5 w-3.5" /></Link>
            </div>
          )}

          {!plan ? (
            <section className="relative mt-6 overflow-hidden rounded-[2rem] bg-[#17143f] px-6 py-10 text-white sm:px-10 sm:py-14">
              <div className="pointer-events-none absolute -right-20 -top-24 h-80 w-80 rounded-full bg-violet-500/25 blur-3xl" />
              <div className="pointer-events-none absolute -bottom-40 left-1/4 h-80 w-80 rounded-full bg-indigo-400/15 blur-3xl" />
              <div className="relative grid gap-8 lg:grid-cols-[1.2fr_0.8fr] lg:items-center">
                <div>
                  <div className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-[0.16em] text-violet-100"><GraduationCap className="h-3.5 w-3.5" /> A smarter way to prepare</div>
                  <h2 className="mt-5 max-w-xl text-3xl font-black leading-tight tracking-tight sm:text-4xl">Don&apos;t just study more. Know what to study next.</h2>
                  <p className="mt-4 max-w-lg text-sm leading-7 text-white/70">Create your Exit Exam plan and turn the time you have into a practical study routine you can follow every day.</p>
                  <Link href="/student/study-plan/create" className="mt-7 inline-flex items-center gap-2 rounded-xl bg-white px-5 py-3.5 text-sm font-extrabold text-[#30266f] shadow-xl transition hover:-translate-y-0.5 hover:bg-violet-50">Build my study plan <ArrowRight className="h-4 w-4" /></Link>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { icon: CalendarDays, label: "Exam timeline", desc: "Plan backwards from your date" },
                    { icon: Target, label: "Daily focus", desc: "Clear sessions, one day at a time" },
                    { icon: BookOpen, label: "Curriculum-led", desc: "Use available department mapping" },
                    { icon: CheckCircle2, label: "Real progress", desc: "Track completed study sessions" },
                  ].map((item) => <div key={item.label} className="rounded-2xl border border-white/10 bg-white/[0.07] p-4 backdrop-blur-sm"><item.icon className="h-5 w-5 text-amber-300" /><p className="mt-3 text-sm font-extrabold">{item.label}</p><p className="mt-1 text-xs leading-5 text-white/55">{item.desc}</p></div>)}
                </div>
              </div>
            </section>
          ) : (
            <>
              <section className="relative mt-6 overflow-hidden rounded-[2rem] bg-[#17143f] p-6 text-white shadow-[0_25px_70px_-42px_rgba(30,27,75,0.75)] sm:p-8">
                <div className="pointer-events-none absolute -right-16 -top-28 h-80 w-80 rounded-full bg-violet-500/20 blur-3xl" />
                <div className="relative grid gap-8 lg:grid-cols-[1.25fr_0.75fr] lg:items-end">
                  <div>
                    <div className="flex flex-wrap items-center gap-2"><span className="rounded-full border border-emerald-300/20 bg-emerald-300/10 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider text-emerald-200">{plan.status || "active"} plan</span><span className="text-xs text-white/50">Exit Exam preparation</span></div>
                    <h2 className="mt-4 text-2xl font-black tracking-tight sm:text-3xl">{plan.department_name || plan.department || "Your department"}</h2>
                    <p className="mt-2 max-w-xl text-sm leading-6 text-white/65">Keep your routine steady. Complete each session and use your progress to guide what needs attention next.</p>
                    <div className="mt-6 flex flex-wrap gap-x-7 gap-y-4">
                      <div><p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Exam date</p><p className="mt-1 text-sm font-extrabold">{plan.exam_date ? formatStudyDate(plan.exam_date, { day: "numeric", month: "short", year: "numeric" }) : "Not set"}</p></div>
                      <div><p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Time remaining</p><p className="mt-1 text-sm font-extrabold">{daysLeft == null ? "Flexible timeline" : daysLeft < 0 ? "Exam date passed" : daysLeft === 0 ? "Exam day" : `${daysLeft} days`}</p></div>
                      <div><p className="text-[10px] font-bold uppercase tracking-wider text-white/45">Today</p><p className="mt-1 text-sm font-extrabold">{todayCount} scheduled sessions</p></div>
                    </div>
                    <div className="mt-7 flex flex-wrap gap-3">
                      <Link href="/student/study-plan/today" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-extrabold text-[#30266f] transition hover:bg-violet-50">Open today&apos;s plan <ArrowRight className="h-4 w-4" /></Link>
                      <Link href="/student/study-plan/progress" className="inline-flex items-center gap-2 rounded-xl border border-white/20 px-4 py-3 text-xs font-bold text-white transition hover:bg-white/10">View progress</Link>
                    </div>
                  </div>
                  <div className="rounded-2xl border border-white/10 bg-white/[0.07] p-5 backdrop-blur-sm">
                    <div className="flex items-center justify-between"><span className="text-xs font-bold text-white/65">Scheduled work completed</span><span className="text-xl font-black tabular-nums text-amber-300">{progress}%</span></div>
                    <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/15"><div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-violet-300 transition-all" style={{ width: `${progress}%` }} /></div>
                    <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                      <div className="rounded-xl bg-white/[0.06] px-2 py-3"><p className="text-xl font-black tabular-nums">{completed}</p><p className="mt-1 text-[10px] font-bold text-white/45">Completed</p></div>
                      <div className="rounded-xl bg-white/[0.06] px-2 py-3"><p className="text-xl font-black tabular-nums">{pending.length}</p><p className="mt-1 text-[10px] font-bold text-white/45">Remaining</p></div>
                      <div className="rounded-xl bg-white/[0.06] px-2 py-3"><p className="text-xl font-black tabular-nums">{skipped}</p><p className="mt-1 text-[10px] font-bold text-white/45">Skipped</p></div>
                    </div>
                    <p className="mt-4 text-[11px] leading-5 text-white/45">{completionEligibleTasks.length ? `${completed} of ${completionEligibleTasks.length} scheduled sessions completed. Skipped and unscheduled work is tracked separately.` : "No scheduled sessions are currently available to measure. Check for tasks that still need a time slot."}</p>
                  </div>
                </div>
              </section>

              <div className="mt-6 grid gap-5 lg:grid-cols-[1.15fr_0.85fr]">
                <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-center justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">Next up</p><h3 className="mt-1 text-xl font-black text-slate-950">Your upcoming sessions</h3></div><Link href="/student/study-plan/today" className="text-xs font-extrabold text-[#594fb6] hover:underline">View schedule</Link></div>
                  {nextTasks.length ? <div className="mt-5 divide-y divide-slate-100">{nextTasks.map((task) => <div key={task.id} className="flex gap-3 py-4 first:pt-0 last:pb-0"><div className="flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl bg-violet-50 text-[#594fb6]"><CalendarDays className="h-4 w-4" /></div><div className="min-w-0 flex-1"><p className="truncate text-sm font-extrabold text-slate-900">{task.title}</p><p className="mt-1 text-xs text-slate-500">{task.scheduled_date ? formatStudyDate(task.scheduled_date, { weekday: "short", day: "numeric", month: "short" }) : "Date to be scheduled"} · {taskTime(task)}</p></div><span className="self-center rounded-lg bg-amber-50 px-2 py-1 text-[10px] font-extrabold text-amber-700">Pending</span></div>)}</div> : <div className="mt-5 rounded-2xl border border-dashed border-slate-200 px-5 py-10 text-center"><Clock3 className="mx-auto h-8 w-8 text-slate-300" /><p className="mt-3 text-sm font-bold text-slate-700">No upcoming sessions available</p><p className="mt-1 text-xs text-slate-500">The schedule will appear here when tasks are generated.</p></div>}
                </section>
                <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">Your study routine</p><h3 className="mt-1 text-xl font-black text-slate-950">A plan you can follow</h3>
                  <div className="mt-5 space-y-3">
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#594fb6]"><CalendarDays className="h-4 w-4" /></div><div><p className="text-xs font-extrabold text-slate-800">Show up consistently</p><p className="mt-0.5 text-[11px] text-slate-500">Follow the days and times you selected.</p></div></div>
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#594fb6]"><BookOpen className="h-4 w-4" /></div><div><p className="text-xs font-extrabold text-slate-800">Study the scheduled unit</p><p className="mt-0.5 text-[11px] text-slate-500">Use the course and chapter focus for each session.</p></div></div>
                    <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-3"><div className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-[#594fb6]"><CheckCircle2 className="h-4 w-4" /></div><div><p className="text-xs font-extrabold text-slate-800">Mark work when finished</p><p className="mt-0.5 text-[11px] text-slate-500">Your completion rate updates from confirmed tasks.</p></div></div>
                  </div>
                  <Link href="/student/study-plan/progress" className="mt-5 inline-flex items-center gap-2 text-xs font-extrabold text-[#594fb6] hover:underline">See your progress <ArrowRight className="h-3.5 w-3.5" /></Link>
                </section>
              </div>
            </>
          )}

          {otherPlans.length > 0 && (
            <section className="mt-7"><h3 className="text-sm font-extrabold text-slate-800">Other study plans</h3><div className="mt-3 grid gap-3 sm:grid-cols-2">{otherPlans.map((item) => <div key={item.id} className="rounded-2xl border border-slate-200 bg-white p-4"><p className="font-bold text-slate-900">{item.department_name || item.department || "Study plan"}</p><p className="mt-1 text-xs text-slate-500">{item.purpose_label || item.purpose || "Personal study"} · {item.status || "—"}</p></div>)}</div></section>
          )}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-100 bg-violet-50/75 px-5 py-4"><div><p className="text-sm font-extrabold text-slate-900">Planning a different preparation cycle?</p><p className="mt-1 text-xs text-slate-600">Start a separate plan with a new exam timeline and weekly schedule.</p></div><Link href="/student/study-plan/create" className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-2.5 text-xs font-extrabold text-white transition hover:bg-[#483e9d]">Build a fresh plan <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        </div>
      </main>
    </StudentLayout>
  );
}
