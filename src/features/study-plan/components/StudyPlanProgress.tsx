"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight, BookOpen, CalendarDays, CheckCircle2, Clock3,
  GraduationCap, Layers3, Target, TrendingUp
} from "lucide-react";
import type { StudyPlan, StudyPlanTask, StudyPlanAdaptiveSummary, StudyPlanTarget } from "@shared/lib/apiTypes";
import { studyPlanApi, type StudentLearningInsights } from "../studyPlanApi";
import { daysUntil, formatStudyDate } from "../studyPlanDates";

function groupLabel(task: StudyPlanTask) {
  return task.target?.course?.name || task.target?.chapter?.name || task.target?.topic?.name || "Curriculum session";
}

export default function StudyPlanProgress() {
  const [plan, setPlan] = useState<StudyPlan | null>(null);
  const [tasks, setTasks] = useState<StudyPlanTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [adaptiveSummary, setAdaptiveSummary] = useState<StudyPlanAdaptiveSummary | null>(null);
  const [learningInsights, setLearningInsights] = useState<StudentLearningInsights | null>(null);
  const [learningInsightsError, setLearningInsightsError] = useState("");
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
      setLearningInsightsError("");
      if (result.plan) {
        try {
          const summary = await studyPlanApi.getAdaptiveSummary(result.plan.id);
          setAdaptiveSummary(summary);
          if (summary.learning_evidence?.available) {
            setLearningInsights(summary.learning_evidence);
          } else {
            setLearningInsights(null);
            setLearningInsightsError(summary.learning_evidence?.reason || "Detailed learning evidence is not available for this plan yet.");
          }
        } catch {
          setAdaptiveSummary(null);
          setLearningInsights(null);
          setAdaptiveSummaryError("Topic mastery data is temporarily unavailable. Refresh to try again.");
          setLearningInsightsError("Detailed learning evidence is temporarily unavailable.");
        }
      } else {
        setAdaptiveSummary(null);
        setLearningInsights(null);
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
  const pending = tasks.filter((task) => ["pending", "in_progress", "missed"].includes(task.status || "pending")).length;
  const unscheduled = tasks.filter((task) => task.status === "unscheduled").length;
  const skipped = tasks.filter((task) => task.status === "skipped").length;
  const completionEligibleTasks = tasks.filter((task) => task.status !== "skipped" && task.status !== "unscheduled");
  const percentage = completionEligibleTasks.length
    ? Math.round(completed / completionEligibleTasks.length * 100)
    : 0;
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
    const canonicalRows = learningInsights?.readiness?.course_breakdown || [];
    if (learningInsights) {
      if (!canonicalRows.length) return [];
      return canonicalRows.map((course) => ({
        id: String(course.course_id),
        name: course.course_name,
        weight: Number(course.weight_percentage ?? 0),
        averageMastery: course.mastery_percentage == null ? null : Number(course.mastery_percentage),
        attemptedQuestions: Number(course.attempted_questions ?? 0),
        availableQuestions: Number(course.available_questions ?? 0),
        evidenceStatus: course.evidence_status,
        assessedTopics: 0,
        totalTopics: 0,
        canonical: true as const,
      })).sort((a, b) => b.weight - a.weight);
    }

    const weights = adaptiveSummary?.blueprint_course_weights || {};
    const courseReadiness = adaptiveSummary?.course_readiness || {};
    const targets = [
      ...(plan?.targets || []),
      ...tasks.map((task) => task.target).filter(Boolean),
    ];
    const coursesById = new Map<string, string>();
    targets.forEach((target: StudyPlanTarget | null | undefined) => {
      const id = String(target?.course_id ?? target?.course?.id ?? "");
      const name = target?.course?.name;
      if (id && name) coursesById.set(id, name);
    });
    return Array.from(coursesById, ([id, name]) => {
      const measured = courseReadiness[id];
      return {
        id,
        name,
        weight: Number(weights[id] ?? 0),
        averageMastery: measured?.average_mastery == null ? null : Number(measured.average_mastery),
        assessedTopics: Number(measured?.assessed_topics ?? 0),
        totalTopics: Number(measured?.total_topics ?? 0),
        attemptedQuestions: 0,
        availableQuestions: 0,
        evidenceStatus: measured?.average_mastery == null ? "not_practised" : "measured",
        canonical: false as const,
      };
    })
      .filter((course) => course.weight > 0)
      .sort((a, b) => b.weight - a.weight);
  }, [adaptiveSummary, learningInsights, plan, tasks]);

  const recentTasks = useMemo(() => [...tasks]
    .sort((a, b) => String(b.scheduled_date || "").localeCompare(String(a.scheduled_date || "")))
    .slice(0, 8), [tasks]);
  const hasCanonicalEvidencePayload = Boolean(
    adaptiveSummary && Object.prototype.hasOwnProperty.call(adaptiveSummary, "learning_evidence")
  );
  const readiness = learningInsights?.readiness ?? (hasCanonicalEvidencePayload ? null : adaptiveSummary?.readiness);
  const readinessRawScore = readiness?.score ?? readiness?.readiness_percentage;
  const readinessHasScore = readinessRawScore !== null && readinessRawScore !== undefined && Number.isFinite(Number(readinessRawScore));
  const readinessScore = readinessHasScore ? Math.max(0, Math.min(100, Number(readinessRawScore))) : null;
  const readinessCoverage = readiness?.coverage_percentage ?? readiness?.coverage?.coverage_percentage ?? null;
  const readinessAssessed = readiness?.assessed_courses ?? readiness?.assessed_topics;
  const readinessTotal = readiness?.total_courses ?? readiness?.total_topics;
  const readinessMinimumQuestions = readiness?.minimum_questions_per_course ?? readiness?.minimum_questions_required ?? 10;
  const readinessAssessedWeight = readiness?.assessed_blueprint_weight_percentage;
  const revisionInsights = adaptiveSummary?.revision_insights;
  const canonicalTopicRows = learningInsights?.mastery?.by_topic || [];
  const canonicalAssessedTopics = canonicalTopicRows.filter((topic) => Number(topic.attempted_questions) >= 10).length;
  const canonicalWeakTopics = canonicalTopicRows
    .filter((topic) => Number(topic.attempted_questions) >= 10 && topic.accuracy_percentage != null && Number(topic.accuracy_percentage) < 80)
    .sort((a, b) => Number(a.accuracy_percentage) - Number(b.accuracy_percentage))
    .slice(0, 8);
  const hiddenWeakSubtopics = learningInsights?.mastery?.hidden_weak_subtopics || [];
  const mockExamInsights = adaptiveSummary?.mock_exam_insights;
  const mockCoursePerformance = Object.entries(mockExamInsights?.course_performance || {})
    .map(([courseId, course]) => ({ courseId, ...course }))
    .sort((a, b) => Number(b.blueprint_weight || 0) - Number(a.blueprint_weight || 0));

  const bloomCourseGaps = useMemo(() => (learningInsights?.bloom?.by_course || [])
    .map((course) => {
      const measuredLevels = course.levels
        .filter((level) => Number(level.attempted_questions) >= 10 && level.accuracy_percentage != null)
        .sort((a, b) => Number(a.accuracy_percentage) - Number(b.accuracy_percentage));
      return measuredLevels.length
        ? { courseId: course.course_id, courseName: course.course_name, weakest: measuredLevels[0] }
        : null;
    })
    .filter((row): row is { courseId: number; courseName: string; weakest: { level: string; attempted_questions: number; correct: number; accuracy_percentage: number | null; sample_status: string } } => row !== null)
    .sort((a, b) => Number(a.weakest.accuracy_percentage) - Number(b.weakest.accuracy_percentage))
    .slice(0, 3), [learningInsights]);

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
            <p className="mt-2 text-[11px] text-slate-400">{completed} of {completionEligibleTasks.length} scheduled sessions marked complete. Skipped and unscheduled tasks are tracked separately. This is task completion—not an exam pass prediction.</p>
          </section>

          <section className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {[
              { icon: CheckCircle2, label: "Completed sessions", value: completed, tone: "bg-emerald-50 text-emerald-700" },
              { icon: Clock3, label: "Remaining sessions", value: pending, tone: "bg-amber-50 text-amber-700" },
              { icon: CalendarDays, label: "Unscheduled sessions", value: unscheduled, tone: "bg-rose-50 text-rose-700" },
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
                          <span className="shrink-0 font-black tabular-nums text-violet-800">{course.weight.toFixed(1)}% blueprint</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${Math.min(100, course.weight)}%` }} /></div>
                        <p className="mt-1 text-[9px] text-slate-500">{course.averageMastery === null ? (course.canonical && course.evidenceStatus === "not_practised" ? "Not practised yet · unassessed" : "Insufficient evidence to measure mastery") : course.canonical ? `Measured mastery ${course.averageMastery.toFixed(0)}% · ${course.attemptedQuestions}/${course.availableQuestions} distinct questions` : `Practice mastery ${course.averageMastery.toFixed(0)}% · ${course.assessedTopics}/${course.totalTopics} topics assessed`}</p>
                        {course.averageMastery !== null && <div className="mt-1 h-1 overflow-hidden rounded-full bg-emerald-100"><div className="h-full rounded-full bg-emerald-500" style={{ width: `${Math.max(0, Math.min(100, course.averageMastery))}%` }} /></div>}
                      </div>
                    ))}
                  </div>
                </div>
              )}
              <p className="mt-4 text-[11px] leading-5 text-slate-400">{courses.length ? `${courses.length} courses are included in the saved study-plan targets.` : "No curriculum course detail is available yet."}</p>
            </div>
            <div className="rounded-[1.75rem] border border-violet-100 bg-gradient-to-br from-violet-50 to-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2"><GraduationCap className="h-5 w-5 text-[#594fb6]" /><h3 className="text-lg font-black text-slate-950">Your practice readiness</h3></div>
              {adaptiveSummaryError ? (
                <p role="status" className="mt-3 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2.5 text-xs leading-5 text-amber-800">{adaptiveSummaryError}</p>
              ) : readiness ? (
                <>
                  <div className="mt-4 flex items-end justify-between gap-3">
                    <div>
                      <p className="text-sm font-extrabold text-violet-950">{readiness.label || (readiness.status === "available" ? "Evidence sufficient" : readiness.status === "insufficient_evidence" ? "Building evidence" : "Practice evidence")}</p>
                      <p className="mt-1 text-[11px] leading-5 text-slate-600">{readiness.reason}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-3xl font-black tabular-nums text-[#594fb6]">{readinessScore === null ? "—" : `${Math.round(readinessScore)}%`}</p>
                      <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">{readinessScore === null ? "Not estimated" : "Practice score"}</p>
                    </div>
                  </div>
                  {readinessScore !== null && <div className="mt-3 h-2 overflow-hidden rounded-full bg-violet-100"><div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${readinessScore}%` }} /></div>}
                  <div className="mt-4 grid grid-cols-3 gap-2">
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3"><p className="text-lg font-black tabular-nums text-slate-900">{readinessCoverage == null ? "—" : `${Number(readinessCoverage).toFixed(0)}%`}</p><p className="text-[9px] font-semibold text-slate-500">{learningInsights?.readiness ? "Question coverage" : "Topic coverage"}</p></div>
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3"><p className="text-lg font-black tabular-nums text-slate-900">{readinessAssessed ?? 0}/{readinessTotal ?? 0}</p><p className="text-[9px] font-semibold text-slate-500">{learningInsights?.readiness ? "Blueprint courses assessed" : "Topics assessed"}</p></div>
                    <div className="rounded-xl border border-violet-100 bg-white/80 p-3"><p className="text-lg font-black tabular-nums text-slate-900">{Number(readiness.questions_attempted ?? 0).toLocaleString()}</p><p className="text-[9px] font-semibold text-slate-500">Questions tried</p></div>
                  </div>
                  {readinessScore === null && <p className="mt-3 rounded-lg border border-violet-100 bg-white/80 px-3 py-2 text-[10px] leading-5 text-slate-600">{readiness.status === "insufficient_evidence" ? `Ofijan withholds the readiness score until each blueprint-weighted course has at least ${readinessMinimumQuestions} distinct answered questions. ${readinessAssessedWeight == null ? "" : `${Number(readinessAssessedWeight).toFixed(0)}% of blueprint weight currently has sufficient evidence.`}` : `To unlock this signal, complete at least ${readiness.minimum_questions_required ?? 30} questions and have assessments in at least ${readiness.minimum_assessed_topics_required ?? "the required number of"} curriculum topics.`}</p>}
                  {readinessScore === null && readiness.measured_portion_mastery != null && readinessAssessedWeight != null && <p className="mt-2 text-[10px] font-semibold text-violet-800">Measured portion only: {Number(readiness.measured_portion_mastery).toFixed(0)}% across {Number(readinessAssessedWeight).toFixed(0)}% of blueprint weight. This is not the full readiness score.</p>}
                </>
              ) : (
                <p className="mt-3 rounded-xl border border-violet-100 bg-white/80 px-3 py-2.5 text-xs leading-5 text-violet-800">Your practice evidence is still being collected. Complete blueprint-aligned topic quizzes to unlock a meaningful practice-readiness signal.</p>
              )}
              <p className="mt-3 text-[10px] leading-5 text-slate-500">This is a blueprint-weighted practice signal, not a prediction or guarantee of your Exit Exam result. Timed mock-exam performance is reviewed separately.</p>
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Adaptive learning</p><h3 className="mt-1 text-lg font-black text-slate-950">What your practice is telling us</h3></div>
              <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-violet-700">Exam answers + completed Study Coach quizzes</span>
            </div>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{learningInsights ? Number(learningInsights.data_quality?.distinct_questions_attempted ?? 0).toLocaleString() : adaptiveSummary ? adaptiveSummary.questions_attempted : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Distinct questions attempted</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{learningInsights ? canonicalAssessedTopics : adaptiveSummary ? adaptiveSummary.assessed_topics : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Topics with sufficient evidence</p></div>
              <div className="rounded-xl bg-slate-50 p-4"><p className="text-2xl font-black tabular-nums text-slate-950">{learningInsights ? canonicalWeakTopics.length : adaptiveSummary ? adaptiveSummary.weak_topic_count : "—"}</p><p className="mt-1 text-[10px] font-semibold text-slate-500">Topics to revisit</p></div>
            </div>
            {learningInsightsError && !learningInsights ? (
              adaptiveSummary?.weak_topics?.length ? (
                <div className="mt-4 space-y-2">
                  {adaptiveSummary.weak_topics.slice(0, 8).map((topic) => (
                    <div key={topic.topic_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/50 px-3.5 py-3">
                      <div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{topic.topic_name}</p><p className="mt-1 truncate text-[10px] text-slate-500">{topic.course_name || topic.chapter_name || "Curriculum topic"} · {topic.questions_attempted} questions attempted</p></div>
                      <span className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-black tabular-nums text-rose-700">{topic.accuracy}% accuracy</span>
                    </div>
                  ))}
                </div>
              ) : <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">{learningInsightsError}</p>
            ) : learningInsights ? (
              canonicalWeakTopics.length ? (
                <div className="mt-4 space-y-2">
                  {canonicalWeakTopics.map((topic) => (
                    <div key={topic.id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/50 px-3.5 py-3">
                      <div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{topic.name}</p><p className="mt-1 text-[10px] text-slate-500">{topic.attempted_questions} distinct questions · sufficient evidence for assessment</p></div>
                      <span className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-black tabular-nums text-rose-700">{Number(topic.accuracy_percentage).toFixed(0)}% accuracy</span>
                    </div>
                  ))}
                </div>
              ) : canonicalAssessedTopics > 0 ? (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-xs leading-5 text-slate-500">No assessed topic is currently below 80% accuracy. Keep practising and use spaced revision to maintain these areas.</p>
              ) : (
                <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-xs leading-5 text-slate-500">More evidence is needed. Ofijan requires at least 10 distinct graded question versions in a topic before classifying it as a measured improvement priority. Unpractised topics remain unassessed, not weak.</p>
              )
            ) : adaptiveSummary?.weak_topics?.length ? (
              <div className="mt-4 space-y-2">
                {adaptiveSummary.weak_topics.slice(0, 8).map((topic) => (
                  <div key={topic.topic_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-100 bg-rose-50/50 px-3.5 py-3">
                    <div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-900">{topic.topic_name}</p><p className="mt-1 truncate text-[10px] text-slate-500">{topic.course_name || topic.chapter_name || "Curriculum topic"} · {topic.questions_attempted} questions attempted</p></div>
                    <span className="rounded-lg bg-white px-2.5 py-1.5 text-xs font-black tabular-nums text-rose-700">{topic.accuracy}% accuracy</span>
                  </div>
                ))}
              </div>
            ) : <p className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-4 text-xs leading-5 text-slate-500">Mastery has not been measured for this plan yet.</p>}
            {hiddenWeakSubtopics.length > 0 && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">Specific subtopics to check</p>
                <div className="mt-2 space-y-2">
                  {hiddenWeakSubtopics.slice(0, 4).map((subtopic) => (
                    <div key={subtopic.id} className="flex items-center justify-between gap-3 rounded-lg bg-rose-50/60 px-3 py-2">
                      <div><p className="text-xs font-bold text-slate-800">{subtopic.name}</p><p className="mt-0.5 text-[10px] text-slate-500">{subtopic.attempted_questions} questions · inside a stronger parent topic</p></div>
                      <span className="text-xs font-black tabular-nums text-rose-700">{Number(subtopic.accuracy_percentage).toFixed(0)}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
            <p className="mt-4 text-[10px] leading-5 text-slate-400">These indicators combine eligible graded exam answers and completed Study Coach quizzes, counting the latest evidence per question. They are not an Exit Exam pass probability.</p>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Exam-condition evidence</p>
                <h3 className="mt-1 text-lg font-black text-slate-950">Timed mock exam performance</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">Completed Exit Exam Test-mode attempts only. This is practice evidence, not a pass prediction.</p>
              </div>
              {mockExamInsights?.score_trend && mockExamInsights.score_trend !== "not_available" && (
                <span className={`rounded-full px-3 py-1.5 text-[10px] font-extrabold ${mockExamInsights.score_trend === "improving" ? "bg-emerald-50 text-emerald-700" : mockExamInsights.score_trend === "declining" ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600"}`}>
                  {mockExamInsights.score_trend === "improving" ? "Improving" : mockExamInsights.score_trend === "declining" ? "Declining" : "Stable"}
                  {mockExamInsights.score_change != null ? ` · ${mockExamInsights.score_change > 0 ? "+" : ""}${mockExamInsights.score_change} pts` : ""}
                </span>
              )}
            </div>
            {!mockExamInsights || mockExamInsights.attempt_count === 0 ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5">
                <p className="text-sm font-bold text-slate-700">No completed timed mock exam yet</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">{mockExamInsights?.reason || "Complete a department Exit Exam practice test in Test mode. Ofijan will then compare your scores and timing across attempts."}</p>
              </div>
            ) : (
              <>
                <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                  {[
                    { label: "Average score", value: mockExamInsights.average_score == null ? "—" : `${mockExamInsights.average_score}%` },
                    { label: "Latest score", value: mockExamInsights.latest_score == null ? "—" : `${mockExamInsights.latest_score}%` },
                    { label: "Completed mocks", value: mockExamInsights.attempt_count },
                    { label: "Within time limit", value: mockExamInsights.time_limit_adherence_percentage == null ? "Not measured" : `${mockExamInsights.time_limit_adherence_percentage}%` },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl bg-slate-50 px-3.5 py-3">
                      <p className="text-lg font-black tabular-nums text-slate-950">{item.value}</p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-500">{item.label}</p>
                    </div>
                  ))}
                </div>
                {mockCoursePerformance.length > 0 && (
                  <div className="mt-5">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">Course performance in timed tests</p>
                    <div className="mt-3 space-y-3">
                      {mockCoursePerformance.map((course) => (
                        <div key={course.courseId}>
                          <div className="mb-1 flex items-center justify-between gap-3 text-[11px]">
                            <span className="truncate font-semibold text-slate-700">{course.course_name}</span>
                            <span className="shrink-0 font-black tabular-nums text-slate-900">{course.average_score}% <span className="font-medium text-slate-400">· {course.attempt_count} test(s)</span></span>
                          </div>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${Math.max(0, Math.min(100, Number(course.average_score)))}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                {mockExamInsights.recent_attempts.length > 0 && (
                  <div className="mt-5 border-t border-slate-100 pt-4">
                    <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Recent completed attempts</p>
                    <div className="mt-2 divide-y divide-slate-100">
                      {mockExamInsights.recent_attempts.slice(0, 5).map((attempt) => (
                        <div key={attempt.attempt_id} className="flex flex-wrap items-center justify-between gap-3 py-2.5">
                          <div className="min-w-0">
                            <p className="truncate text-xs font-bold text-slate-800">{attempt.exam_title}</p>
                            <p className="mt-1 text-[10px] text-slate-400">{attempt.course_name || "Department mock"}{attempt.completed_at ? ` · ${formatStudyDate(attempt.completed_at, { day: "numeric", month: "short", year: "numeric" })}` : ""}</p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-sm font-black tabular-nums text-slate-900">{attempt.score}%</p>
                            <p className="text-[9px] text-slate-500">{attempt.within_time_limit == null ? "Timing not recorded" : attempt.within_time_limit ? "Within time" : "Over time"}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
                <p className="mt-3 text-[10px] leading-5 text-slate-400">{mockExamInsights.reason}</p>
              </>
            )}
          </section>

          <section className="grid gap-5 lg:grid-cols-2">
            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Thinking skills</p><h3 className="mt-1 text-lg font-black text-slate-950">Bloom-level practice</h3></div>
                <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-violet-700">Diagnostic only</span>
              </div>
              <p className="mt-2 text-xs leading-5 text-slate-500">See how you perform on different kinds of thinking. These results explain what to practise; they are not extra points added to your readiness score.</p>
              {learningInsightsError ? (
                <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-800">{learningInsightsError}</p>
              ) : learningInsights?.bloom?.by_level?.length ? (
                <div className="mt-4 space-y-3">
                  {learningInsights.bloom.by_level.map((level) => {
                    const accuracy = level.accuracy_percentage == null ? null : Math.max(0, Math.min(100, Number(level.accuracy_percentage)));
                    const label = ({ remember: "Remember", understand: "Understand", apply: "Apply", analyze: "Analyze", evaluate: "Evaluate", create: "Create" } as Record<string, string>)[level.level] || level.level;
                    return (
                      <div key={level.level}>
                        <div className="mb-1.5 flex items-center justify-between gap-3">
                          <span className="text-xs font-bold capitalize text-slate-700">{label}</span>
                          <span className="text-[10px] font-extrabold tabular-nums text-slate-600">{accuracy === null ? "Not measured" : `${accuracy.toFixed(0)}% · ${level.attempted_questions} questions`}</span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-slate-100"><div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${accuracy ?? 0}%` }} /></div>
                        {level.sample_status !== "sufficient_data" && <p className="mt-1 text-[9px] text-amber-700">Early evidence — more questions are needed before drawing a firm conclusion.</p>}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5"><p className="text-sm font-bold text-slate-700">Bloom evidence is not available yet</p><p className="mt-1 text-xs leading-5 text-slate-500">Practise approved questions with verified Bloom-level labels. Unclassified questions are not guessed or assigned to a level.</p></div>
              )}
              {learningInsights?.bloom?.next_level_to_practice && <p className="mt-3 rounded-lg bg-violet-50 px-3 py-2 text-[10px] leading-5 text-violet-900">Suggested next thinking level: <strong className="capitalize">{learningInsights.bloom.next_level_to_practice}</strong>.</p>}
              {typeof learningInsights?.bloom?.unclassified_questions === "number" && learningInsights.bloom.unclassified_questions > 0 && <p className="mt-2 text-[10px] text-slate-400">{learningInsights.bloom.unclassified_questions} attempted questions do not have a recognized Bloom label.</p>}
              {bloomCourseGaps.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-500">Thinking skills by course</p>
                  <div className="mt-2 space-y-2">
                    {bloomCourseGaps.map((row) => (
                      <div key={row.courseId} className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-bold text-slate-800">{row.courseName}</p>
                          <p className="mt-0.5 text-[10px] text-slate-500">Lowest measured level: <span className="font-semibold capitalize">{row.weakest.level}</span></p>
                        </div>
                        <span className="shrink-0 text-xs font-extrabold tabular-nums text-violet-800">{Number(row.weakest.accuracy_percentage).toFixed(0)}% · {row.weakest.attempted_questions} questions</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div><p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Evidence-based priorities</p><h3 className="mt-1 text-lg font-black text-slate-950">What needs attention next</h3></div>
              <p className="mt-2 text-xs leading-5 text-slate-500">Priorities use distinct graded questions and verified curriculum links. A topic with too little evidence is not labelled weak.</p>
              {learningInsightsError ? (
                <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-3 py-3 text-xs text-amber-800">{learningInsightsError}</p>
              ) : learningInsights?.next_actions?.length ? (
                <div className="mt-4 space-y-2">
                  {learningInsights.next_actions.slice(0, 4).map((action, index) => {
                    const label = action.course_name || action.topic_name || "Curriculum area";
                    const accuracy = action.mastery_percentage;
                    return <div key={`${action.course_id ?? action.topic_id ?? index}`} className="rounded-xl border border-amber-100 bg-amber-50/60 px-3.5 py-3">
                      <div className="flex items-start justify-between gap-3"><p className="text-xs font-extrabold text-slate-900">{label}</p>{accuracy == null ? <span className="text-[10px] font-bold text-slate-500">Evidence building</span> : <span className="shrink-0 rounded-lg bg-white px-2 py-1 text-[10px] font-black tabular-nums text-amber-800">{Number(accuracy).toFixed(0)}% mastery</span>}</div>
                      <p className="mt-1 text-[10px] leading-4 text-slate-600">{action.reason || "Prioritized from your measured curriculum evidence."}</p>
                      {action.weight_percentage != null && <p className="mt-1 text-[9px] font-semibold text-slate-500">Blueprint weight: {Number(action.weight_percentage).toFixed(1)}%</p>}
                    </div>;
                  })}
                </div>
              ) : (
                <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5"><p className="text-sm font-bold text-slate-700">No priority can be confirmed yet</p><p className="mt-1 text-xs leading-5 text-slate-500">Continue practising across your department. Ofijan will show a priority when there is enough reliable evidence to support it.</p></div>
              )}
              {learningInsights?.learning_gaps?.gaps?.filter((gap) => gap.status !== "fixed").length ? (
                <div className="mt-4 border-t border-slate-100 pt-4">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-rose-700">Learning gaps being worked on</p>
                  <div className="mt-2 space-y-2">
                    {learningInsights.learning_gaps.gaps.filter((gap) => gap.status !== "fixed").slice(0, 3).map((gap) => <div key={`${gap.objective_type}-${gap.objective_id}`} className="rounded-lg bg-rose-50/70 px-3 py-2">
                      <p className="text-xs font-bold text-slate-800">{gap.objective_name}</p>
                      <p className="mt-1 text-[10px] text-slate-600">{gap.status === "found" ? "Newly identified gap" : "Practice is underway"} · {gap.evidence?.detection_questions ?? 0} detection questions</p>
                    </div>)}
                  </div>
                </div>
              ) : null}
            </div>
          </section>

          <section className="rounded-[1.75rem] border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6]">Your next study actions</p>
                <h3 className="mt-1 text-lg font-black text-slate-950">Topics ready for revision</h3>
                <p className="mt-1 text-xs leading-5 text-slate-500">Recommendations use your completed Study Coach quizzes and the review intervals calculated by Ofijan.</p>
              </div>
              {revisionInsights && (
                <span className="rounded-full bg-violet-50 px-3 py-1.5 text-[9px] font-extrabold uppercase tracking-wider text-violet-700">
                  {revisionInsights.topics_due} due now
                </span>
              )}
            </div>
            {adaptiveSummaryError ? (
              <p role="status" className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs leading-5 text-amber-800">Revision recommendations could not be loaded. Refresh the page to try again.</p>
            ) : revisionInsights?.status === "insufficient_evidence" || !revisionInsights?.recommendations?.length ? (
              <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-5">
                <p className="text-sm font-bold text-slate-700">More practice evidence is needed</p>
                <p className="mt-1 text-xs leading-5 text-slate-500">Complete topic quizzes in your Study Coach. Ofijan will recommend review intervals after it has enough recorded answers; it will not guess which topics you have forgotten.</p>
                <Link href="/student/study-plan/today" className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#594fb6] hover:underline">Open today&apos;s plan <ArrowRight className="h-3.5 w-3.5" /></Link>
              </div>
            ) : (
              <>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-violet-100 bg-violet-50/60 px-3.5 py-3">
                  <div>
                    <p className="text-xs font-extrabold text-violet-950">Turn recommendations into practice</p>
                    <p className="mt-1 text-[10px] leading-4 text-violet-800">Schedule due topics into your saved study timetable, then open each revision session to answer approved topic questions.</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button type="button" onClick={() => void replan()} disabled={replanning || revisionInsights.topics_due === 0} className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#594fb6] px-3 py-2 text-[10px] font-extrabold text-white transition hover:bg-[#483e9d] disabled:cursor-not-allowed disabled:opacity-50">
                      {replanning ? "Scheduling…" : "Schedule due reviews"}
                    </button>
                    <Link href="/student/study-plan/today" className="inline-flex items-center gap-1.5 rounded-lg border border-violet-200 bg-white px-3 py-2 text-[10px] font-extrabold text-[#594fb6] hover:bg-violet-50">Open practice plan <ArrowRight className="h-3 w-3" /></Link>
                  </div>
                </div>
                {replanMessage && <p role="status" className="mt-3 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-2 text-[10px] leading-5 text-emerald-800">{replanMessage}</p>}
                <div className="mt-4 space-y-2">
                  {revisionInsights.recommendations
                    .filter((item) => item.due)
                    .slice(0, 5)
                    .map((item) => (
                      <div key={item.topic_id} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-100 bg-amber-50/60 px-3.5 py-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-extrabold text-slate-900">{item.topic_name}</p>
                          <p className="mt-1 text-[10px] text-slate-500">{item.questions_attempted} questions · {item.days_since_practice ?? 0} days since practice · {item.confidence === "higher" ? "stronger evidence" : item.confidence === "limited" ? "limited evidence" : "early evidence"}</p>
                          <p className="mt-1 text-[10px] leading-4 text-slate-600">{item.reason}</p>
                        </div>
                        <div className="shrink-0 text-right">
                          <p className="text-sm font-black tabular-nums text-amber-800">{Math.round(item.interval_accuracy ?? item.latest_accuracy)}%</p>
                          <p className="text-[9px] font-bold uppercase tracking-wider text-slate-500">Recent accuracy</p>
                        </div>
                      </div>
                    ))}
                  {revisionInsights.topics_due === 0 && (
                    <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 px-4 py-4">
                      <p className="text-sm font-bold text-emerald-900">No topic is due for revision right now</p>
                      <p className="mt-1 text-xs leading-5 text-emerald-800">Keep following your scheduled sessions. Ofijan will update this list as you complete more topic quizzes and review intervals become due.</p>
                    </div>
                  )}
                </div>
                <p className="mt-3 text-[10px] leading-5 text-slate-400">{revisionInsights.method} This is a transparent review heuristic, not a prediction of forgetting.</p>
                <Link href="/student/study-plan/today" className="mt-3 inline-flex items-center gap-1.5 text-xs font-extrabold text-[#594fb6] hover:underline">Open today&apos;s plan <ArrowRight className="h-3.5 w-3.5" /></Link>
              </>
            )}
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
            {recentTasks.length ? <div className="mt-4 divide-y divide-slate-100">{recentTasks.map((task) => <div key={task.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="min-w-0"><p className="truncate text-xs font-extrabold text-slate-800">{task.title || "Study session"}</p><p className="mt-1 text-[10px] text-slate-400">{task.status === "unscheduled" ? "Needs a time slot" : task.scheduled_date ? formatStudyDate(task.scheduled_date, { weekday: "short", day: "numeric", month: "short" }) : "Date not set"} · {groupLabel(task)}</p></div><span className={`rounded-full px-2.5 py-1 text-[9px] font-extrabold uppercase tracking-wider ${task.status === "completed" ? "bg-emerald-50 text-emerald-700" : task.status === "skipped" ? "bg-slate-100 text-slate-500" : task.status === "unscheduled" ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{task.status || "pending"}</span></div>)}</div> : <div className="mt-4 rounded-xl border border-dashed border-slate-200 px-4 py-8 text-center"><p className="text-sm font-bold text-slate-700">No scheduled sessions found</p><p className="mt-1 text-xs text-slate-500">This plan has not generated any tasks yet. Check the daily plan or update your schedule.</p></div>}
          </section>
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#17143f] px-5 py-4 text-white"><div><p className="text-sm font-extrabold">Keep building momentum.</p><p className="mt-1 text-xs text-white/60">Your next best step is to complete the next scheduled session.</p></div><Link href="/student/study-plan/today" className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-[#30266f]">Go to today&apos;s plan <ArrowRight className="h-3.5 w-3.5" /></Link></div>
        </>
      )}
    </div>
  );
}
