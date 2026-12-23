"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Clock3,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import Loader from "@shared/components/Loader";
import { apiClient } from "@shared/lib/apiClient";

interface GatSection {
  section_key: string;
  section_name: string;
  questions_attempted: number;
  correct_answers: number;
  accuracy: number | null;
  attempt_count: number;
}

interface GatReadinessData {
  attempt_count: number;
  timed_attempts: number;
  questions_attempted: number;
  correct_answers: number;
  accuracy: number | null;
  average_score: number | null;
  latest_score: number | null;
  score_trend: string;
  score_change: number | null;
  time_limit_adherence_percentage: number | null;
  average_time_used_percentage: number | null;
  sections: GatSection[];
  recent_attempts: Array<{
    attempt_id: number;
    exam_title: string;
    score: number | null;
    completed_at: string | null;
    time_taken_seconds: number | null;
    time_limit_seconds: number | null;
    within_time_limit: boolean | null;
  }>;
  readiness: {
    status: string;
    label: string;
    score: number | null;
    reason: string;
    minimum_timed_attempts: number;
    minimum_answered_questions: number;
    timed_attempts: number;
    questions_attempted: number;
  };
}

const percent = (value: number | null | undefined) =>
  value == null || !Number.isFinite(Number(value)) ? "—" : `${Number(value).toFixed(1)}%`;

const duration = (seconds: number | null | undefined) => {
  if (!seconds || seconds <= 0) return "Not recorded";
  const minutes = Math.round(seconds / 60);
  return minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
};

const dateLabel = (value: string | null) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export default function GatReadinessPage() {
  const [data, setData] = useState<GatReadinessData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiClient.student.getGatReadiness();
      if (!response?.success || !response?.data) {
        throw new Error(response?.message || response?.error || "Your GAT preparation report could not be loaded.");
      }
      setData(response.data as GatReadinessData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your GAT preparation report could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return <StudentLayout><div className="flex min-h-[55vh] items-center justify-center"><Loader /></div></StudentLayout>;
  }

  return (
    <StudentLayout>
      <main className="min-h-screen bg-slate-50 pb-16">
        <header className="bg-[#241d4b] text-white">
          <div className="mx-auto max-w-6xl px-4 py-9 sm:px-6 lg:px-8">
            <p className="text-xs font-extrabold uppercase tracking-[0.18em] text-violet-200">Ofijan Exam Intelligence</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">Your NGAT / GAT preparation</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-violet-100">
              Understand your timed practice, see which reasoning sections need attention, and choose your next preparation step.
            </p>
            <Link href="/student/mistake-notebook" className="mt-4 inline-flex items-center gap-2 rounded-xl border border-violet-300/40 bg-white/10 px-4 py-2.5 text-xs font-bold text-white hover:bg-white/20">
              Open my Mistake Notebook <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </header>

        <div className="mx-auto max-w-6xl space-y-6 px-4 py-7 sm:px-6 lg:px-8">
          {error ? (
            <section className="rounded-2xl border border-rose-200 bg-white p-5" role="alert">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600" />
                <div className="min-w-0 flex-1">
                  <h2 className="font-bold text-slate-900">Unable to load your GAT report</h2>
                  <p className="mt-1 text-sm leading-6 text-slate-600">{error}</p>
                  <button type="button" onClick={() => void load()} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-2.5 text-sm font-bold text-white hover:bg-violet-800">
                    <RefreshCw className="h-4 w-4" /> Try again
                  </button>
                </div>
              </div>
            </section>
          ) : data ? (
            <>
              <section className="grid gap-4 lg:grid-cols-[1.3fr_2fr]">
                <div className="rounded-2xl border border-violet-100 bg-white p-5 shadow-sm sm:p-6">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">Practice readiness</p>
                  <h2 className="mt-2 text-xl font-black text-slate-950">{data.readiness.label}</h2>
                  <p className="mt-4 text-4xl font-black tabular-nums text-[#594fb6]">{percent(data.readiness.score)}</p>
                  <p className="mt-2 text-xs leading-5 text-slate-600">{data.readiness.reason}</p>
                  <p className="mt-4 border-t border-slate-100 pt-3 text-[11px] leading-5 text-slate-400">
                    This is a measured practice signal, not an admission prediction or guaranteed result.
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {[
                    { label: "Timed tests", value: data.timed_attempts, icon: Clock3 },
                    { label: "Questions answered", value: data.questions_attempted, icon: BookOpen },
                    { label: "Answer accuracy", value: percent(data.accuracy), icon: Target },
                    { label: "Average test score", value: percent(data.average_score), icon: TrendingUp },
                  ].map((item) => {
                    const Icon = item.icon;
                    return (
                      <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                        <Icon className="h-5 w-5 text-[#594fb6]" />
                        <p className="mt-4 text-2xl font-black tabular-nums text-slate-950">{item.value}</p>
                        <p className="mt-1 text-[10px] font-semibold leading-4 text-slate-500">{item.label}</p>
                      </div>
                    );
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <p className="text-xs font-extrabold uppercase tracking-wider text-violet-700">Section diagnosis</p>
                    <h2 className="mt-1 text-xl font-black text-slate-950">Where to focus next</h2>
                  </div>
                  <p className="text-xs text-slate-500">Based on answers in your completed timed tests</p>
                </div>

                {data.sections.length ? (
                  <div className="mt-5 grid gap-3 md:grid-cols-3">
                    {data.sections.map((section) => (
                      <article key={section.section_key} className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                        <h3 className="font-extrabold text-slate-900">{section.section_name}</h3>
                        <p className="mt-3 text-2xl font-black tabular-nums text-[#594fb6]">{percent(section.accuracy)}</p>
                        <div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-100">
                          <div className="h-full rounded-full bg-[#594fb6]" style={{ width: `${Math.max(0, Math.min(100, Number(section.accuracy ?? 0)))}%` }} />
                        </div>
                        <p className="mt-3 text-[11px] leading-5 text-slate-500">
                          {section.correct_answers} correct from {section.questions_attempted} answered · {section.attempt_count} tests
                        </p>
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="mt-4 rounded-xl border border-dashed border-slate-200 p-5 text-sm leading-6 text-slate-500">
                    Section-level results will appear when your completed GAT tests contain section mappings.
                  </p>
                )}
              </section>

              <section className="grid gap-4 md:grid-cols-2">
                <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                  <h2 className="font-black text-slate-950">Time management</h2>
                  <div className="mt-4 grid grid-cols-2 gap-3">
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-2xl font-black tabular-nums text-slate-950">{percent(data.time_limit_adherence_percentage)}</p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-500">Tests within time limit</p>
                    </div>
                    <div className="rounded-xl bg-slate-50 p-4">
                      <p className="text-2xl font-black tabular-nums text-slate-950">{percent(data.average_time_used_percentage)}</p>
                      <p className="mt-1 text-[10px] font-semibold text-slate-500">Average time used</p>
                    </div>
                  </div>
                </div>

                <div className="rounded-2xl border border-violet-100 bg-violet-50 p-5">
                  <h2 className="font-black text-violet-950">Your next preparation step</h2>
                  <p className="mt-2 text-sm leading-6 text-violet-900">
                    {data.readiness.status === "insufficient_evidence"
                      ? "Complete more full timed GAT practice tests so Ofijan can measure your preparation with enough evidence."
                      : data.sections.length
                        ? `Prioritize ${data.sections[0].section_name}, your lowest measured section, then take another timed practice test to check improvement.`
                        : "Continue with timed practice and review the explanations for questions you missed."}
                  </p>
                  <Link href="/exams/gat" className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-3 text-sm font-bold text-white hover:bg-violet-800">
                    Practise GAT questions <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <h2 className="text-xl font-black text-slate-950">Recent timed tests</h2>
                {data.recent_attempts.length ? (
                  <div className="mt-4 divide-y divide-slate-100">
                    {data.recent_attempts.map((attempt) => (
                      <div key={attempt.attempt_id} className="flex flex-wrap items-center justify-between gap-3 py-3">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{attempt.exam_title}</p>
                          <p className="mt-1 text-[11px] text-slate-500">{dateLabel(attempt.completed_at)} · {duration(attempt.time_taken_seconds)}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-lg font-black tabular-nums text-[#594fb6]">{percent(attempt.score)}</p>
                          <p className="text-[10px] font-semibold text-slate-500">
                            {attempt.within_time_limit == null ? "Timing unavailable" : attempt.within_time_limit ? "Within time limit" : "Over time limit"}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-slate-500">No completed timed GAT tests have been recorded yet.</p>
                )}
              </section>
            </>
          ) : null}
        </div>
      </main>
    </StudentLayout>
  );
}
