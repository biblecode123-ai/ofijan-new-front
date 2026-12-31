"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { ElementType, ReactNode } from "react";
import Link from "next/link";
import {
  Activity, AlertCircle, ArrowRight, BookOpen, Brain, RefreshCw,
  Target, TrendingUp, Trophy,
} from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import Loader from "@shared/components/Loader";
import { insightsApi } from "@shared/lib/insightsApi";

type AnyRecord = Record<string, any>;

function unwrap(value: any): any {
  return value && typeof value === "object" && "data" in value ? value.data : value;
}
function number(value: unknown): number | null {
  const parsed = Number(value);
  return value === null || value === undefined || value === "" || !Number.isFinite(parsed) ? null : parsed;
}
function percent(value: unknown): string {
  const n = number(value);
  return n === null ? "—" : `${Math.round(n)}%`;
}
function count(value: unknown): string {
  const n = number(value);
  return n === null ? "—" : new Intl.NumberFormat().format(n);
}

function Panel({ title, description, icon: Icon, children }: {
  title: string; description?: string; icon: ElementType; children: ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5 shadow-sm sm:p-6">
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-bold text-ink">{title}</h2>
          {description && <p className="mt-1 text-sm leading-relaxed text-ink-soft">{description}</p>}
        </div>
      </div>
      {children}
    </section>
  );
}

function Metric({ label, value, hint }: { label: string; value: string; hint?: string }) {
  return (
    <div className="rounded-xl bg-mist p-4">
      <p className="text-xs font-medium text-ink-soft">{label}</p>
      <p className="mt-1 text-2xl font-bold tracking-tight text-ink">{value}</p>
      {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

function Progress({ value }: { value: number | null }) {
  const safe = value === null ? 0 : Math.max(0, Math.min(100, value));
  return (
    <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={value ?? 0}>
      <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${safe}%` }} />
    </div>
  );
}

export default function InsightsPage() {
  const [data, setData] = useState<{
    overview: AnyRecord | null; mastery: AnyRecord | null; coverage: AnyRecord | null;
    readiness: AnyRecord | null; difficulty: AnyRecord | null; bloom: AnyRecord | null;
    recommendations: AnyRecord[]; mistakes: AnyRecord | null; learningGaps: AnyRecord | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const [overview, mastery, coverage, readiness, difficulty, bloom, recommendations, mistakes, learningInsights] =
      await Promise.allSettled([
        insightsApi.overview(), insightsApi.mastery(), insightsApi.coverage(),
        insightsApi.readiness(), insightsApi.difficulty(), insightsApi.bloom(),
        insightsApi.recommendations(), insightsApi.mistakes(), insightsApi.learningInsights(),
      ]);
    const value = (result: PromiseSettledResult<any>) => result.status === "fulfilled" ? unwrap(result.value) : null;
    const next = {
      overview: value(overview), mastery: value(mastery), coverage: value(coverage),
      readiness: value(readiness), difficulty: value(difficulty), bloom: value(bloom),
      recommendations: Array.isArray(value(recommendations)) ? value(recommendations) : [],
      mistakes: value(mistakes),
      learningGaps: value(learningInsights)?.learning_gaps ?? null,
    };
    const succeeded = [overview, mastery, coverage, readiness, difficulty, bloom, recommendations, mistakes, learningInsights]
      .some((result) => result.status === "fulfilled");
    if (!succeeded) {
      setError("Your learning insights could not be loaded. Check your connection and try again.");
      setData(null);
    } else {
      setData(next);
      if ([overview, mastery, coverage, readiness, difficulty, bloom, recommendations, mistakes, learningInsights]
        .some((result) => result.status === "rejected")) {
        setError("Some insight sections are temporarily unavailable. The sections that loaded are shown below.");
      }
    }
    setLoading(false);
  }, []);

  useEffect(() => { void load(); }, [load]);

  const mastery = data?.mastery ?? data?.overview?.mastery ?? {};
  const coverage = data?.coverage ?? data?.overview?.coverage ?? {};
  const readiness = data?.readiness ?? data?.overview?.readiness ?? {};
  const studentDifficulty = data?.difficulty?.student ?? {};
  const bloomRows = useMemo(() => {
    const source = data?.bloom;
    if (Array.isArray(source)) return source;
    if (source && typeof source === "object") {
      const nested = (source as AnyRecord).levels ?? (source as AnyRecord).by_level ?? source;
      if (Array.isArray(nested)) return nested;
      return Object.entries(nested).map(([level, stats]) => ({ level, ...(stats as AnyRecord) }));
    }
    return [];
  }, [data?.bloom]);

  if (loading) {
    return <StudentLayout><div className="flex min-h-[60vh] items-center justify-center"><Loader /></div></StudentLayout>;
  }

  const hasEvidence = Boolean(number(mastery?.answered) && Number(mastery.answered) > 0);
  const masteryValue = number(mastery?.mastery);
  const coverageValue = number(coverage?.coverage);
  const readinessValue = readiness?.available ? number(readiness?.readiness) : null;
  const recommendations = data?.recommendations ?? [];
  const mistakeCount = (data?.mistakes?.repeated_mistake_question_ids ?? []).length;

  return (
    <StudentLayout>
      <div className="min-h-screen bg-mist pb-14">
        <header className="bg-ink text-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
            <p className="text-sm font-semibold text-white/65">Your learning dashboard</p>
            <div className="mt-2 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
              <div>
                <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">Understand your progress</h1>
                <p className="mt-3 max-w-2xl text-sm leading-relaxed text-white/70 sm:text-base">
                  See what you have learned, where you need more practice, and the next steps that can improve your Exit Exam preparation.
                </p>
              </div>
              <button onClick={() => void load()} className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-white/20 px-4 py-2.5 text-sm font-semibold text-white hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
                <RefreshCw className="h-4 w-4" /> Refresh insights
              </button>
            </div>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          {error && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900" role="status">
              <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
              <p>{error}</p>
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <Metric label="Mastery" value={masteryValue === null ? "Building" : percent(masteryValue)} hint={mastery?.status ?? "Based on your latest answers"} />
            <Metric label="Question coverage" value={percent(coverageValue)} hint={coverage?.available ? `${count(coverage.attempted)} of ${count(coverage.available)} questions` : "Coverage data unavailable"} />
            <Metric label="Exam readiness" value={readinessValue === null ? "Not ready to estimate" : percent(readinessValue)} hint={readiness?.reason ?? "Blueprint-weighted estimate"} />
            <Metric label="Repeated mistakes" value={count(mistakeCount)} hint="Questions missed more than once" />
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Your mastery" description="Mastery uses your latest valid answer per question. At least 10 answered questions are needed for a reliable overall estimate." icon={Target}>
              {masteryValue === null ? (
                <div className="rounded-xl bg-mist p-4">
                  <p className="font-semibold text-ink">More practice needed before we estimate mastery.</p>
                  <p className="mt-1 text-sm text-ink-soft">{count(mastery?.answered)} questions answered so far. Keep practising to build enough evidence.</p>
                </div>
              ) : (
                <>
                  <div className="mb-2 flex items-end justify-between">
                    <span className="text-3xl font-bold text-ink">{percent(masteryValue)}</span>
                    <span className="text-sm text-ink-soft">{count(mastery?.correct)} correct of {count(mastery?.answered)} answered</span>
                  </div>
                  <Progress value={masteryValue} />
                  <p className="mt-3 text-sm text-ink-soft">Current level: <strong className="text-ink">{mastery?.status ?? "In progress"}</strong></p>
                </>
              )}
            </Panel>

            <Panel title="Exam readiness" description="A blueprint-weighted estimate across your department's courses. Unpractised courses are not treated as mastered." icon={Trophy}>
              {!readiness?.available || readinessValue === null ? (
                <div className="rounded-xl bg-mist p-4">
                  <p className="font-semibold text-ink">Readiness is not available yet.</p>
                  <p className="mt-1 text-sm text-ink-soft">{readiness?.reason ?? "Your department blueprint may not have the required course weights."}</p>
                </div>
              ) : (
                <>
                  <div className="mb-2 flex items-end justify-between">
                    <span className="text-3xl font-bold text-ink">{percent(readinessValue)}</span>
                    <span className="text-sm text-ink-soft">Blueprint-weighted</span>
                  </div>
                  <Progress value={readinessValue} />
                  <p className="mt-3 text-sm text-ink-soft">Course coverage: {percent(readiness?.coverage)}</p>
                  {(readiness?.insufficient_evidence_courses ?? []).length > 0 && (
                    <p className="mt-2 text-xs text-amber-700">{readiness.insufficient_evidence_courses.length} courses still need more answered questions.</p>
                  )}
                </>
              )}
            </Panel>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            <Panel title="Performance by question difficulty" description="This describes how you perform on questions labelled by their current difficulty level. It is not the platform's empirical difficulty rating." icon={Brain}>
              {Object.keys(studentDifficulty).length === 0 ? (
                <p className="rounded-xl bg-mist p-4 text-sm text-ink-soft">No difficulty-tagged answers are available yet.</p>
              ) : (
                <div className="space-y-4">
                  {Object.entries(studentDifficulty).map(([level, stats]: [string, any]) => (
                    <div key={level}>
                      <div className="mb-1.5 flex items-center justify-between text-sm">
                        <span className="font-semibold capitalize text-ink">{level}</span>
                        <span className="text-ink-soft">{percent(stats?.mastery)} · {count(stats?.answered)} questions</span>
                      </div>
                      <Progress value={number(stats?.mastery)} />
                    </div>
                  ))}
                </div>
              )}
            </Panel>

            <Panel title="Thinking skills (Bloom levels)" description="Compare your answers across remembering, understanding, applying and higher-order thinking." icon={Activity}>
              {bloomRows.length === 0 ? (
                <p className="rounded-xl bg-mist p-4 text-sm text-ink-soft">Bloom-level results will appear after you answer tagged questions.</p>
              ) : (
                <div className="space-y-4">
                  {bloomRows.map((row: AnyRecord, index: number) => {
                    const level = row.level ?? row.bloom_level ?? `Level ${index + 1}`;
                    const accuracy = number(row.accuracy ?? row.mastery ?? (number(row.total) ? (Number(row.correct ?? 0) / Number(row.total)) * 100 : null));
                    return (
                      <div key={String(level)}>
                        <div className="mb-1.5 flex items-center justify-between text-sm">
                          <span className="font-semibold text-ink">{String(level)}</span>
                          <span className="text-ink-soft">{percent(accuracy)} · {count(row.total ?? row.answered)} questions</span>
                        </div>
                        <Progress value={accuracy} />
                      </div>
                    );
                  })}
                </div>
              )}
            </Panel>
          </div>

          <Panel title="Learning gaps" description="Topics that need attention, based on your graded answers. A gap is only marked fixed after new-question practice and a later confirmation." icon={Brain}>
            {!data?.learningGaps || data.learningGaps.gaps?.length === 0 ? (
              <div className="rounded-xl bg-mist p-4">
                <p className="font-semibold text-ink">No confirmed learning gaps yet.</p>
                <p className="mt-1 text-sm text-ink-soft">More graded answers across tagged topics will help us identify where you need focused practice.</p>
              </div>
            ) : (
              <div className="space-y-3">
                {(data.learningGaps.gaps as AnyRecord[]).map((gap, index) => (
                  <div key={`${gap.objective_type}-${gap.objective_id}-${index}`} className="rounded-xl border border-line p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="font-semibold text-ink">{gap.objective_name}</h3>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${gap.status === "fixed" ? "bg-emerald-50 text-emerald-700" : gap.status === "practising" ? "bg-blue-50 text-blue-700" : "bg-amber-50 text-amber-800"}`}>{gap.status}</span>
                    </div>
                    <p className="mt-2 text-sm text-ink-soft">
                      Initial evidence: {gap.evidence?.detection_correct ?? 0} correct out of {gap.evidence?.detection_questions ?? 0} new questions ({percent(gap.evidence?.detection_accuracy_percentage)}).
                    </p>
                    <p className="mt-1 text-sm text-ink-soft">
                      Practice: {count(gap.practice?.new_questions_answered)} new questions answered; {count(gap.recommended_question_ids?.length ?? 0)} unused questions available.
                    </p>
                    {gap.practice?.confirmation_due_at && gap.status !== "fixed" && (
                      <p className="mt-1 text-xs text-ink-soft">Confirmation can begin after {new Date(gap.practice.confirmation_due_at).toLocaleDateString()}.</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </Panel>

          <Panel title="Your next best actions" description="A short list of priorities based on your study activity—not generic study advice." icon={TrendingUp}>
            {recommendations.length === 0 ? (
              <div className="rounded-xl bg-mist p-4">
                <p className="font-semibold text-ink">No urgent actions detected.</p>
                <p className="mt-1 text-sm text-ink-soft">Keep practising consistently. New recommendations appear as more learning evidence is recorded.</p>
              </div>
            ) : (
              <ol className="space-y-3">
                {recommendations.slice(0, 3).map((item, index) => (
                  <li key={item.type ?? index} className="flex gap-3 rounded-xl border border-line p-4">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-bold text-primary">{index + 1}</span>
                    <div className="min-w-0">
                      <p className="font-semibold text-ink">{item.action ?? "Review this recommendation"}</p>
                      <p className="mt-1 text-sm text-ink-soft">{item.reason ?? "Based on your recent study activity."}</p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Panel>

          <div className="grid gap-4 sm:grid-cols-2">
            <Link href="/student/performance" className="group flex items-center justify-between rounded-2xl border border-line bg-white p-5 hover:border-primary/40 hover:shadow-sm">
              <span className="flex items-center gap-3"><Activity className="h-5 w-5 text-primary" /><span><strong className="block text-sm text-ink">Detailed performance</strong><span className="text-xs text-ink-soft">Explore attempts, courses and trends</span></span></span>
              <ArrowRight className="h-4 w-4 text-ink-soft transition group-hover:translate-x-1" />
            </Link>
            <Link href="/student/study-plan" className="group flex items-center justify-between rounded-2xl border border-line bg-white p-5 hover:border-primary/40 hover:shadow-sm">
              <span className="flex items-center gap-3"><BookOpen className="h-5 w-5 text-primary" /><span><strong className="block text-sm text-ink">Your study plan</strong><span className="text-xs text-ink-soft">Turn priorities into a study routine</span></span></span>
              <ArrowRight className="h-4 w-4 text-ink-soft transition group-hover:translate-x-1" />
            </Link>
          </div>

          <p className="text-center text-xs text-ink-soft">
            Insights update as your answers are recorded. Estimates are hidden when there is not enough evidence.
          </p>
        </main>
      </div>
    </StudentLayout>
  );
}
