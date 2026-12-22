"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, BookOpen, RefreshCw, Repeat2 } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import Loader from "@shared/components/Loader";
import { apiClient } from "@shared/lib/apiClient";

interface MistakeEntry {
  question_id: number;
  question_text: string;
  question_type?: string | null;
  explanation?: string | null;
  options: Array<{ option_label?: string | null; option_text: string; is_correct: boolean }>;
  selected_answer?: string | null;
  correct_answer?: string | null;
  topic_id?: number | null;
  topic_name?: string | null;
  exam_id?: number | null;
  exam_title?: string | null;
  attempt_id?: number | null;
  times_wrong: number;
  last_wrong_at?: string | null;
  review_priority: "high" | "normal";
}

interface NotebookResponse {
  data: MistakeEntry[];
  pagination: { current_page: number; last_page: number; total: number };
  repeat_only: boolean;
}

const dateLabel = (value?: string | null) => {
  if (!value) return "Date unavailable";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? "Date unavailable"
    : new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(date);
};

export default function MistakeNotebookPage() {
  const [result, setResult] = useState<NotebookResponse | null>(null);
  const [page, setPage] = useState(1);
  const [repeatOnly, setRepeatOnly] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await apiClient.student.getMistakeNotebook(page, repeatOnly);
      if (!response?.success || !response?.data) {
        throw new Error(response?.message || response?.error || "Your mistake notebook could not be loaded.");
      }
      setResult(response.data as NotebookResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your mistake notebook could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, [page, repeatOnly]);

  useEffect(() => {
    void load();
  }, [load]);

  return (
    <StudentLayout>
      <main className="min-h-screen bg-slate-50 pb-16">
        <header className="bg-[#241d4b] text-white">
          <div className="mx-auto max-w-5xl px-4 py-9 sm:px-6 lg:px-8">
            <Link href="/student/performance" className="inline-flex items-center gap-2 text-xs font-bold text-violet-200 hover:text-white">
              <ArrowLeft className="h-4 w-4" /> Back to performance
            </Link>
            <p className="mt-5 text-xs font-extrabold uppercase tracking-[0.18em] text-violet-200">Learn from every attempt</p>
            <h1 className="mt-2 text-3xl font-black tracking-tight sm:text-4xl">My Mistake Notebook</h1>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-violet-100">
              Review questions you answered incorrectly, understand the correct answer, and identify mistakes that keep repeating.
            </p>
          </div>
        </header>

        <div className="mx-auto max-w-5xl space-y-5 px-4 py-7 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-violet-100 p-2.5 text-[#594fb6]"><BookOpen className="h-5 w-5" /></div>
              <div>
                <p className="text-sm font-extrabold text-slate-900">Your incorrect-answer history</p>
                <p className="text-xs text-slate-500">{result?.pagination.total ?? 0} unique questions in this view</p>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Link href="/student/study-plan" className="rounded-xl border border-violet-200 px-3 py-2 text-xs font-bold text-violet-800 hover:bg-violet-50">
                Open revision plan
              </Link>
              <button
                type="button"
                onClick={() => { setRepeatOnly(false); setPage(1); }}
                aria-pressed={!repeatOnly}
                className={`rounded-xl px-3 py-2 text-xs font-bold ${!repeatOnly ? "bg-[#594fb6] text-white" : "bg-slate-100 text-slate-600"}`}
              >
                All mistakes
              </button>
              <button
                type="button"
                onClick={() => { setRepeatOnly(true); setPage(1); }}
                aria-pressed={repeatOnly}
                className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${repeatOnly ? "bg-[#594fb6] text-white" : "bg-slate-100 text-slate-600"}`}
              >
                <Repeat2 className="h-3.5 w-3.5" /> Repeated mistakes
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex min-h-[35vh] items-center justify-center"><Loader /></div>
          ) : error ? (
            <div className="rounded-2xl border border-rose-200 bg-white p-5" role="alert">
              <div className="flex items-start gap-3">
                <AlertCircle className="mt-0.5 h-5 w-5 text-rose-600" />
                <div className="flex-1">
                  <p className="font-bold text-slate-900">Unable to load your notebook</p>
                  <p className="mt-1 text-sm text-slate-600">{error}</p>
                  <button type="button" onClick={() => void load()} className="mt-3 inline-flex items-center gap-2 rounded-lg bg-[#594fb6] px-3 py-2 text-xs font-bold text-white">
                    <RefreshCw className="h-3.5 w-3.5" /> Try again
                  </button>
                </div>
              </div>
            </div>
          ) : result?.data.length ? (
            <div className="space-y-4">
              {result.data.map((item) => (
                <article key={item.question_id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50 px-4 py-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-violet-100 px-2.5 py-1 text-[10px] font-extrabold text-violet-800">{item.topic_name || item.question_type || "Question"}</span>
                      {item.times_wrong >= 2 && <span className="rounded-lg bg-rose-100 px-2.5 py-1 text-[10px] font-extrabold text-rose-700">{item.review_priority === "high" ? "Frequent mistake" : "Repeated mistake"}</span>}
                    </div>
                    <span className="text-[10px] font-semibold text-slate-500">Missed {item.times_wrong} {item.times_wrong === 1 ? "time" : "times"} · {dateLabel(item.last_wrong_at)}</span>
                  </div>

                  <div className="space-y-4 p-4 sm:p-5">
                    <div>
                      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">Question {item.question_id}</p>
                      <h2 className="mt-1 whitespace-pre-wrap text-sm font-bold leading-6 text-slate-950">{item.question_text}</h2>
                    </div>

                    {item.options?.length ? (
                      <div className="grid gap-2 sm:grid-cols-2">
                        {item.options.map((option, index) => {
                          const selected = item.selected_answer === option.option_text;
                          return (
                            <div key={`${item.question_id}-${index}`} className={`rounded-xl border px-3 py-2.5 text-xs leading-5 ${option.is_correct ? "border-emerald-300 bg-emerald-50 text-emerald-950" : selected ? "border-rose-300 bg-rose-50 text-rose-950" : "border-slate-200 bg-white text-slate-700"}`}>
                              <span className="mr-2 font-black">{option.option_label || String.fromCharCode(65 + index)}.</span>
                              {option.option_text}
                              {option.is_correct && <span className="ml-2 font-extrabold">Correct answer</span>}
                              {selected && !option.is_correct && <span className="ml-2 font-extrabold">Your answer</span>}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                        Your answer: {item.selected_answer || "Not recorded"}
                        <br />
                        Correct answer: {item.correct_answer || "Review the explanation below"}
                      </div>
                    )}

                    {item.explanation && (
                      <div className="rounded-xl border border-violet-100 bg-violet-50 p-3">
                        <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-700">Explanation</p>
                        <p className="mt-1 whitespace-pre-wrap text-xs leading-6 text-violet-950">{item.explanation}</p>
                      </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <p className="text-[10px] text-slate-500">{item.exam_title || "Practice exam"}</p>
                      {item.exam_id && (
                        <Link href={`/student/exam/${item.exam_id}/select-mode`} className="inline-flex items-center gap-1.5 rounded-lg bg-[#594fb6] px-3 py-2 text-[11px] font-bold text-white hover:bg-violet-800">
                          Practise this exam <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      )}
                    </div>
                  </div>
                </article>
              ))}

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3">
                <p className="text-xs text-slate-500">Page {result.pagination.current_page} of {result.pagination.last_page}</p>
                <div className="flex gap-2">
                  <button type="button" disabled={page <= 1} onClick={() => setPage((value) => Math.max(1, value - 1))} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">Previous</button>
                  <button type="button" disabled={page >= result.pagination.last_page} onClick={() => setPage((value) => value + 1)} className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700 disabled:opacity-40">Next</button>
                </div>
              </div>
            </div>
          ) : (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
              <BookOpen className="mx-auto h-9 w-9 text-violet-400" />
              <h2 className="mt-3 text-lg font-black text-slate-900">{repeatOnly ? "No repeated mistakes found" : "Your notebook is clear"}</h2>
              <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-slate-500">
                {repeatOnly
                  ? "You have no questions answered incorrectly more than once in the completed attempts we have recorded."
                  : "When you answer a question incorrectly in a completed exam, it will appear here with its explanation so you can learn from it."}
              </p>
              <Link href="/exams" className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-4 py-3 text-sm font-bold text-white">
                Start practising <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </main>
    </StudentLayout>
  );
}
