"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3,
  GraduationCap, Layers3, Target, TrendingUp
} from "lucide-react";
import type { StudyPlan, StudyPlanTask } from "@shared/lib/apiTypes";
import { studyPlanApi } from "../studyPlanApi";
import { daysUntil, formatStudyDate } from "../studyPlanDates";

function groupLabel(task: StudyPlanTask) {
  return task.target?.course?.name || task.target?.chapter?.name || task.target?.topic?.name || "Curriculum session";
}

export default function StudyPlanProgress() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [tasks, setTasks] = useState<StudyPlanTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adaptiveSummary, setAdaptiveSummary] = useState<any>(null);
  const [adaptiveSummaryError, setAdaptiveSummaryError] = useState("");
  const [replanning, setReplanning] = useState(false);
  const [replanMessage, setReplanMessage] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await studyPlanApi.getCurrentStudyPlan();
      setPlan(result.plan);
      setTasks(result.tasks);
      setAdaptiveSummaryError("");
      if (result.plan) {
        try {
          const summary = await studyPlanApi.getAdaptiveSummary(result.plan.id);
          setAdaptiveSummary(summary);
        } catch {
          setAdaptiveSummary(null);
          setAdaptiveSummaryError("Topic mastery data is temporarily unavailable. Refresh to try again.");
        }
      } else {
        setAdaptiveSummary(null);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your progress could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const replan = async () => {
    if (!plan) return;
    setReplanning(true);
    setReplanMessage("");
    setError("");
    try {
      const result = await studyPlanApi.replanStudyPlan(plan.id);
      setReplanMessage(result.message || "Your remaining study sessions have been reorganized.");
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your schedule could not be reorganized.");
    } finally {
      setReplanning(false);
    }
  };

  const completed = tasks.filter((task) => task.status === "completed").length;
  const pending = tasks.filter((task) => task.status !== "completed" && task.status !== "skipped").length;
  const skipped = tasks.filter((task) => task.status === "skipped").length;
  const percentage = tasks.length ? Math.round(completed / tasks.length * 100) : 0;
  const plannedMinutes = tasks.reduce((sum, task) => sum + Number(task.duration_minutes ?? task.planned_minutes ?? 0), 0);
  const remainingDays = daysUntil(plan?.exam_date);
  const courses = useMemo(() => {
    const names = new Set<string>();
    (plan?.targets || []).forEach((target) => {
      if (target.target_type === "course" && target.course?.name) names.add(target.course.name);
    });
    tasks.forEach((task) => {
      if (task.target?.course?.name) names.add(task.target.course.name);
    });
    (plan?.selected_courses || []).forEach((name) => {
      if (name) names.add(name);
    });
    return Array.from(names);
  }, [plan, tasks]);

  const blueprintCourses = useMemo(() => {
    const weights = adaptiveSummary?.blueprint_course_weights || {};
    const readiness = adaptiveSummary?.course_readiness || {};
    return (plan?.targets || [])
      .filter((target) => target.target_type === "course" && target.course?.name)
      .map((target) => {
        const id = String(target.course_id ?? target.course?.id ?? "");
        const evidence = readiness[id] || {};
        return {
          id,
          name: target.course?.name || "Course",
          weight: Number(weights[id] ?? 0),
          averageMastery: evidence.average_mastery == null ? null : Number(evidence.average_mastery),
          assessedTopics: Number(evidence.assessed_topics ?? 0),
          totalTopics: Number(evidence.total_topics ?? 0),
        };
      })
      .filter((course) => course.weight > 0)
      .sort((a, b) => b.weight - a.weight);
  }, [adaptiveSummary, plan]);

  const recentTasks = useMemo(() => [...tasks]
    .sort((a, b) => String(b.scheduled_date || "").localeCompare(String(a.scheduled_date || "")))
    .slice(0, 8), [tasks]);

  if (loading) return <div className="flex min-h-[50vh] items-center justify-center"><div className="h-8 w-8 animate-spin rounded-full border-4 border-violet-200 border-t-[#594fb6]" /></div>;

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div><div className="flex items-center gap-2 text-[10px] font-extrabold uppercase tracking-[0.18em] text-[#594fb6]"><TrendingUp className="h-4 w-4" /> Ofijan Study Coach</div><h1 className="mt-2 text-3xl font-black tracking-tight text-slate-950">Your progress, honestly measured.</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-slate-500">See the work you have completed, what remains and where your timetable is taking you.</p></div>
        <Link href="/student/study-plan" className="inline-flex items-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-600 transition hover:border-violet-200 hover:text-[#594fb6] sm:self-auto"><ArrowRight className="h-4 w-4 rotate-180" /> Overview</Link>
      </header>
      {error && <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">{error}</div>}
      {!plan ? (
        <section className="rounded-[1.75rem] border border-dashed border-slate-300 bg-white px-6 py-14 text-center"><Target className="mx-auto h-10 w-10 text-slate-300" /><h2 className="mt-4 text-xl font-black text-slate-900">No active study plan</h2><p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">Create an Exit Exam plan to start tracking scheduled sessions and real completion progress.</p><Link href="/student/study-plan/create" className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-sm font-extrabold text-white">Build my plan <ArrowRight className="h-4 w-4" /></Link></section>
      ) : (
        <>
          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
            <div className="flex flex-col gap-5 md:flex-row md:items-center md:justify-between">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-[#594fb6]">Study plan</p><h2 className="mt-1 text-xl font-black text-slate-950">{plan.department_name || plan.department || "Exit Exam preparation"}</h2><p className="mt-1 text-xs text-slate-500">{plan.exam_date ? `Exam date · ${formatStudyDate(plan.exam_date)}` : "30-day starter plan · exam date not set"}</p></div>
              <div className="rounded-xl bg-violet-50 px-4 py-3"><p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-600">Time to exam</p><p className="mt-1 text-lg font-black text-violet-950">{remainingDays == null ? "Not set" : remainingDays < 0 ? "Date passed" : remainingDays === 0 ? "Today" : `${remainingDays} days`}</p></div>
            </div>
            <div className="mt-6 flex items-center justify-between gap-3"><span className="text-xs font-extrabold text-slate-700">Session completion</span><span className="text-lg font-black tabular-nums text-[#594fb6]">{percentage}%</span></div>
            <div className="mt-2 h-3 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-gradient-to-r from-[#594fb6] to-[#988de8] transition-all" style={{ width: `${percentage}%` }} /></div>
            <p className="mt-2 text-[11px] text-slate-400">{completed} of {tasks.length} scheduled sessions marked complete. This is task completion—not an exam pass prediction.</p>
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              { icon: CheckCircle2, label: "Completed sessions", value: completed, tone: "bg-emerald-50 text-emerald-700" },
              { icon: Clock3, label: "Remaining sessions", value: pending, tone: "bg-amber-50 text-amber-700" },
              { icon: CalendarDays, label: "Skipped sessions", value: skipped, tone: "bg-slate-100 text-slate-600" },
              { icon: Clock3, label: "Planned study time", value: plannedMinutes ? `${Math.floor(plannedMinutes / 60)}h ${plannedMinutes % 60}m` : "—", tone: "bg-violet-50 text-violet-700" },
            ].map((item) => <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"><div className="flex items-center gap-3"><div className={`flex h-10 w-10 items-center justify-center rounded-xl ${item.tone}`}><item.icon className="h-5 w-5" /></div><div className="min-w-0"><p className="text-xl font-black tabular-nums text-slate-950">{item.value}</p><p className="mt-0.5 text-[11px] font-semibold text-slate-500">{item.label}</p></div></div></div>)}
          </section>

          <section className="grid gap-5 lg:grid-cols-[1fr_1fr]">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2"><Layers3 className="h-5 w-5 text-[#594fb6]" /><h3 className="text-lg font-black text-slate-950">Courses in your plan</h3></div>
              {courses.length ? <div className="mt-4 space-y-2">{courses.map((course) => <div key={course} className="flex items-center gap-3 rounded-xl bg-slate-50 px-3 py-3"><BookOpen className="h-4 w-4 shrink-0 text-[#594fb6]" /><span className="text-xs font-bold text-slate-700">{course}</span></div>)}</div> : <div className="mt-4 rounded-xl bg-slate-50 px-4 py-5"><p className="text-sm font-bold text-slate-700">Course detail is not available yet</p><p className="mt-1 text-xs leading-5 text-slate-500">The plan has not returned course-level curriculum targets. We will not estimate coverage from incomplete information.</p></div>}
              {blueprintCourses.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">Blueprint workload distribution</p>
                  <div className="mt-3 space-y-2.5">
                    {blueprintCourses.map((course) => (
                      <div key={course.id}>
                        <div className="mb-1 flex items-center justify-between gap-3 text-[10px]">
                          <span className="truncate font-semibold text-slate-600">{course.name}</span>
                          <span className="shrink-0 font-black tabular-nums text-violet-800">{course.weight.toFixed(1)}%</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${Math.min(100, course.weight)}%` }} /></div>
                        <p className="mt-1 text-[9px] leading-4 text-slate-500">
                          {course.averageMastery == null ? "No measured practice yet" : `${course.averageMastery.toFixed(1)}% practice mastery`}
                          {" · "}{course.assessedTopics}/{course.totalTopics} topics assessed
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-4 text-[11px] leading-5 text-slate-400">{courses.length ? `${courses.length} courses are included in the saved study-plan targets.` : "No curriculum course detail is available yet."}</p>
            </div>
            <div className="rounded-[1.75rem] border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-[#594fb6]" /><h3 className="text-lg font-black text-slate-950">Practice readiness signal</h3></div>
              {adaptiveSummary?.readiness ? (
                <>
                  <div className="mt-4 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">Blueprint topic mastery</p>
                      <p className="mt-1 text-sm font-extrabold text-violet-950">{adaptiveSummary.readiness.label || "Practice evidence is being assessed"}</p>
                    </div>
                    <p className="font-display text-3xl font-black tabular-nums text-[#594fb6]">
                      {adaptiveSummary.readiness.score == null ? "Not scored" : `${Number(adaptiveSummary.readiness.score).toFixed(1)}%`}
                    </p>
                  </div>
                  {adaptiveSummary.readiness.score != null && (
                    <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-violet-100">
                      <div className="h-full rounded-full bg-[#594fb6] transition-all" style={{ width: `${Math.max(0, Math.min(100, Number(adaptiveSummary.readiness.score)))}%` }} />
                    </div>
                  )}
                  <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3">
                      <p className="text-lg font-black tabular-nums text-slate-950">{adaptiveSummary.readiness.assessed_topics ?? 0}/{adaptiveSummary.readiness.total_topics ?? 0}</p>
                      <p className="mt-0.5 text-[9px] font-bold leading-4 text-slate-500">Topics assessed</p>
                    </div>
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3">
                      <p className="text-lg font-black tabular-nums text-slate-950">{Number(adaptiveSummary.readiness.coverage_percentage ?? 0).toFixed(0)}%</p>
                      <p className="mt-0.5 text-[9px] font-bold leading-4 text-slate-500">Topic coverage</p>
                    </div>
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3">
                      <p className="text-lg font-black tabular-nums text-slate-950">{adaptiveSummary.readiness.timed_attempts ?? 0}/{adaptiveSummary.readiness.minimum_timed_attempts ?? 3}</p>
                      <p className="mt-0.5 text-[9px] font-bold leading-4 text-slate-500">Timed tests</p>
                    </div>
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3">
                      <p className="text-lg font-black tabular-nums text-slate-950">{adaptiveSummary.readiness.mock_average_score == null ? "—" : `${Number(adaptiveSummary.readiness.mock_average_score).toFixed(1)}%`}</p>
                      <p className="mt-0.5 text-[9px] font-bold leading-4 text-slate-500">Timed-test average</p>
                    </div>
                  </div>
                  <p className="mt-3 text-[11px] leading-5 text-slate-600">{adaptiveSummary.readiness.reason}</p>
                </>
              ) : (
                <p className="mt-3 rounded-xl border border-violet-100 bg-white/80 px-3 py-3 text-xs leading-5 text-violet-800">
                  Your practice-readiness signal will appear when Ofijan has enough blueprint-aligned topic practice and timed Test-mode evidence.
                </p>
              )}
              <p className="mt-3 text-[10px] leading-5 text-slate-400">The percentage is blueprint-weighted topic mastery; the status also considers your timed-test average. It is not a guaranteed exam result or pass probability.</p>
            </div>
          </section>

          {adaptiveSummary?.mock_exam_insights && adaptiveSummary.mock_exam_insights.status !== "not_applicable" && (
            <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Exam simulation</p>
                  <h3 className="mt-1 text-lg font-black text-slate-950">Timed practice intelligence</h3>
                  <p className="mt-1 text-xs text-slate-500">{adaptiveSummary.mock_exam_insights.label}</p>
                </div>
                <Link href="/exams/exit-exam" className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-3 py-2.5 text-xs font-bold text-white hover:bg-violet-800">
                  Take a timed practice test <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-black tabular-nums text-slate-950">{adaptiveSummary.mock_exam_insights.timed_attempts ?? 0}</p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">Timed tests</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-black tabular-nums text-slate-950">{adaptiveSummary.mock_exam_insights.average_score == null ? "—" : `${Number(adaptiveSummary.mock_exam_insights.average_score).toFixed(1)}%`}</p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">Average score</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-black tabular-nums text-slate-950">{adaptiveSummary.mock_exam_insights.time_limit_adherence_percentage == null ? "—" : `${Number(adaptiveSummary.mock_exam_insights.time_limit_adherence_percentage).toFixed(0)}%`}</p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">Within time limit</p>
                </div>
                <div className="rounded-xl bg-slate-50 p-3">
                  <p className="text-xl font-black tabular-nums text-slate-950">{adaptiveSummary.mock_exam_insights.average_time_used_percentage == null ? "—" : `${Number(adaptiveSummary.mock_exam_insights.average_time_used_percentage).toFixed(0)}%`}</p>
                  <p className="mt-1 text-[10px] font-semibold text-slate-500">Average time used</p>
                </div>
              </div>
              <p className="mt-3 text-xs leading-5 text-slate-600">{adaptiveSummary.mock_exam_insights.reason}</p>
              {adaptiveSummary.mock_exam_insights.recent_attempts?.length > 0 && (
                <div className="mt-4 divide-y divide-slate-100 border-t border-slate-100">
                  {adaptiveSummary.mock_exam_insights.recent_attempts.slice(0, 3).map((attempt: any) => (
                    <div key={attempt.attempt_id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                      <div>
                        <p className="text-xs font-bold text-slate-900">{attempt.exam_title}</p>
                        <p className="mt-1 text-[10px] text-slate-500">{attempt.completed_at ? formatStudyDate(attempt.completed_at) : "Date unavailable"}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-black tabular-nums text-[#594fb6]">{Number(attempt.score ?? 0).toFixed(1)}%</p>
                        <p className="text-[9px] font-semibold text-slate-500">
                          {attempt.within_time_limit == null ? "Timing unavailable" : attempt.within_time_limit ? "Within time" : "Over time"}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Adaptive learning</p><h3 className="mt-1 text-lg font-black text-slate-950">What your practice is telling us</h3></div>
              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-violet-700">Based on submitted quizzes</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{adaptiveSummary ? adaptiveSummary.questions_attempted : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Questions attempted</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{adaptiveSummary ? adaptiveSummary.assessed_topics : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Topics assessed</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{adaptiveSummary ? adaptiveSummary.weak_topic_count : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Topics to revisit</p></div>
            </div>
            {adaptiveSummaryError ? (
              <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">{adaptiveSummaryError}</p>
            ) : adaptiveSummary?.weak_topics?.length ? (
              <div className="mt-4 space-y-2">
                {adaptiveSummary.weak_topics.slice(0, 8).map((topic: any) => (
                  <div key={topic.topic_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/50 px-3.5 py-3">
                    <div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{topic.topic_name}</p><p className="mt-1 truncate text-[10px] text-slate-500">{topic.course_name || topic.chapter_name || "Curriculum topic"} · {topic.questions_attempted} questions attempted</p></div>
                    <span className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-black tabular-nums text-rose-700">{topic.accuracy}% accuracy</span>
                  </div>
                ))}
              </div>
            ) : adaptiveSummary ? <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-xs leading-5 text-slate-500">No topic currently meets the weak-area threshold. Ofijan flags a topic after at least five questions have been attempted and measured mastery is below 65%.</p> : <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-xs leading-5 text-slate-500">Mastery has not been measured for this plan yet.</p>}
            <p className="mt-4 text-[10px] leading-5 text-slate-400">This measures learning activity, not an Exit Exam pass probability. Readiness remains unestimated until sufficient blueprint coverage and timed mock-exam evidence are available.</p>
          </section>

          <section className="flex flex-col gap-4 rounded-[1.75rem] border border-amber-200 bg-amber-50/70 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
            <div>
              <div className="flex items-center gap-2"><CalendarDays className="h-5 w-5 text-amber-700" /><h3 className="text-base font-black text-amber-950">Adapt your remaining schedule</h3></div>
              <p className="mt-1 max-w-2xl text-xs leading-5 text-amber-900/75">Move overdue work into future available sessions and add revision for topics where your measured accuracy is low.</p>
              {replanMessage && <p role="status" className="mt-2 text-xs font-bold text-emerald-800">{replanMessage}</p>}
            </div>
            <button type="button" onClick={() => void replan()} disabled={replanning} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-amber-700 px-4 py-3 text-xs font-extrabold text-white transition hover:bg-amber-800 disabled:opacity-50">{replanning ? <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" /> : <CalendarDays className="h-4 w-4" />}{replanning ? "Replanning…" : "Replan my remaining work"}</button>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Activity log</p><h3 className="mt-1 text-lg font-black text-slate-950">Scheduled study sessions</h3></div><Link href="/student/study-plan/today" className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#594fb6] hover:underline">Open daily plan <ArrowRight className="h-3.5 w-3.5" /></Link></div>
            {recentTasks.length ? <div className="mt-4 divide-y divide-slate-100">{recentTasks.map((task) => <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-800">{task.title || "Study session"}</p><p className="mt-1 text-[10px] text-slate-400">{task.scheduled_date ? formatStudyDate(task.scheduled_date, { weekday: "short", day: "numeric", month: "short" }) : "Date not set"} · {groupLabel(task)}</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${task.status === "completed" ? "bg-emerald-50 text-emerald-700" : task.status === "skipped" ? "bg-slate-100 text-slate-500" : "bg-amber-50 text-amber-700"}`}>{task.status || "pending"}</span></div>)}</div> : <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-bold text-slate-700">No scheduled sessions found</p><p className="mt-1 text-xs text-slate-500">This plan has not generated any tasks yet. Check the daily plan or update your schedule.</p></div>}
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#17143f] px-5 py-4 text-white"><div><p className="text-sm font-extrabold">Keep building momentum.</p><p className="mt-1 text-xs text-white/60">Your next best step is to complete the next scheduled session.</p></div><Link href="/student/study-plan/today" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#30266f]">Go to today&apos;s plan <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        </>
      )}
    </div>
  );
}
