"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertTriangle, ChevronLeft, ChevronRight, History as HistoryIcon, CheckCircle2,
} from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";
import type { QuizEngineHistoryResponse } from "@shared/lib/apiTypes";

/** Quiz History — paginated list of the student's finalised attempts. */
export default function QuizHistoryPage() {
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();
  const [data, setData] = useState<QuizEngineHistoryResponse | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Monotonic request id — stale pagination responses never overwrite newer ones.
  const requestSeq = useRef(0);

  // Auth guard — history is student-only data.
  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.replace(`/login?redirect=${encodeURIComponent("/quizzes/history")}`);
    }
  }, [isLoading, isLoggedIn, router]);

  const load = useCallback(async (pageNum: number) => {
    const seq = ++requestSeq.current;
    setLoading(true);
    setError(null);
    try {
      const res = (await quizEngineApi.history({ page: pageNum, per_page: 15 })) as { data?: QuizEngineHistoryResponse };
      if (seq !== requestSeq.current) return; // a newer request has superseded this one
      const d = res?.data ?? (res as unknown as QuizEngineHistoryResponse);
      setData(d);
      setPage(d?.meta?.current_page ?? pageNum);
    } catch (e) {
      if (seq !== requestSeq.current) return;
      setError(e instanceof Error ? e.message : "Failed to load history");
    } finally {
      if (seq === requestSeq.current) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoggedIn) return;
    void load(page);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isLoggedIn]);

  const goTo = (p: number) => {
    if (p < 1 || (data && p > data.meta.last_page)) return;
    void load(p);
  };

  if (loading && !data) {
    return (
      <main className="min-h-screen bg-mist">
        <div className="max-w-4xl mx-auto px-4 py-10">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink mb-8">Quiz History</h1>
          <div className="space-y-3">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="bg-white rounded-2xl p-5 border border-line animate-pulse">
                <div className="h-4 w-1/3 bg-mist rounded mb-3" />
                <div className="h-3 w-1/2 bg-mist rounded" />
              </div>
            ))}
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-mist">
      <div className="max-w-4xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-2">
          <h1 className="font-display text-2xl md:text-3xl font-bold text-ink flex items-center gap-2">
            <HistoryIcon className="w-7 h-7 text-primary" /> Quiz History
          </h1>
          <Link
            href="/quizzes"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-ink-soft hover:text-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back to Quizzes
          </Link>
        </div>
        <p className="text-sm text-ink-soft mb-8">Every completed quiz attempt, newest first.</p>

        {error && (
          <div className="mb-6 px-4 py-3 bg-destructive/5 border border-destructive/20 text-destructive text-sm rounded-xl flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 flex-shrink-0" /> {error}
          </div>
        )}

        {!data || data.history.length === 0 ? (
          <div className="bg-white rounded-2xl p-12 border border-dashed border-line text-center">
            <HistoryIcon className="w-12 h-12 text-line mx-auto mb-3" />
            <p className="text-ink font-medium mb-1">No quiz history yet</p>
            <p className="text-sm text-ink-soft mb-5">Complete a quiz and it will show up here.</p>
            <Link
              href="/quizzes"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
            >
              Browse Quizzes
            </Link>
          </div>
        ) : (
          <>
            <div className="bg-white rounded-2xl border border-line overflow-hidden">
              {/* Desktop table */}
              <table className="hidden md:table w-full">
                <thead>
                  <tr className="text-left text-xs text-ink-soft border-b border-line bg-mist">
                    <th className="px-5 py-3.5 font-semibold">Quiz</th>
                    <th className="px-4 py-3.5 font-semibold text-right">Score</th>
                    <th className="px-4 py-3.5 font-semibold text-right">Accuracy</th>
                    <th className="px-4 py-3.5 font-semibold text-right">Time</th>
                    <th className="px-4 py-3.5 font-semibold text-right">Date</th>
                    <th className="px-5 py-3.5 font-semibold text-right">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {data.history.map(row => (
                    <tr key={row.attempt_id} className="border-b border-line last:border-0 hover:bg-mist transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-bold text-ink text-sm truncate max-w-[220px]">{row.quiz_title || "Quiz"}</div>
                        <div className="text-[11px] text-ink-soft mt-0.5">{row.total_questions} questions</div>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className="font-bold text-ink tabular-nums">{row.score}</span>
                        <span className="text-ink-soft text-xs"> / {row.total_questions}</span>
                      </td>
                      <td className="px-4 py-4 text-right">
                        <span className={`inline-flex items-center gap-1 font-bold text-sm tabular-nums ${
                          row.percentage >= 50 ? "text-primary" : "text-destructive"
                        }`}>
                          <CheckCircle2 className="w-3.5 h-3.5" /> {row.percentage}%
                        </span>
                      </td>
                      <td className="px-4 py-4 text-right text-sm text-ink-soft tabular-nums">
                        {formatDuration(row.time_used_seconds)}
                      </td>
                      <td className="px-4 py-4 text-right text-sm text-ink-soft whitespace-nowrap">
                        {formatDate(row.submitted_at)}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <Link
                          href={`/attempts/${row.attempt_id}/result`}
                          className="inline-flex items-center gap-1 text-sm font-bold text-primary hover:text-primary-dark transition-colors"
                        >
                          View <ChevronRight className="w-3.5 h-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              {/* Mobile cards */}
              <div className="md:hidden divide-y divide-line">
                {data.history.map(row => (
                  <Link key={row.attempt_id} href={`/attempts/${row.attempt_id}/result`} className="block p-5 hover:bg-mist transition-colors">
                    <div className="flex items-center justify-between gap-3 mb-2">
                      <p className="font-bold text-ink text-sm truncate">{row.quiz_title || "Quiz"}</p>
                      <ChevronRight className="w-4 h-4 text-line flex-shrink-0" />
                    </div>
                    <div className="flex items-center gap-3 text-xs text-ink-soft">
                      <span className="font-bold text-ink">{row.score} / {row.total_questions}</span>
                      <span className={row.percentage >= 50 ? "text-primary font-bold" : "text-destructive font-bold"}>{row.percentage}%</span>
                      <span className="tabular-nums">{formatDuration(row.time_used_seconds)}</span>
                      <span className="ml-auto whitespace-nowrap">{formatDate(row.submitted_at)}</span>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Pagination */}
            {data.meta.last_page > 1 && (
              <div className="mt-6 flex items-center justify-between">
                <button
                  onClick={() => goTo(data.meta.current_page - 1)}
                  disabled={data.meta.current_page <= 1}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-line text-ink text-sm font-bold rounded-xl hover:border-primary/40 hover:text-primary transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-xs font-semibold text-ink-soft tabular-nums">
                  Page {data.meta.current_page} of {data.meta.last_page} · {data.meta.total} attempts
                </span>
                <button
                  onClick={() => goTo(data.meta.current_page + 1)}
                  disabled={data.meta.current_page >= data.meta.last_page}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-white border border-line text-ink text-sm font-bold rounded-xl hover:border-primary/40 hover:text-primary transition-all disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function formatDuration(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  if (m === 0) return `${sec}s`;
  return `${m}m ${String(sec).padStart(2, "0")}s`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
