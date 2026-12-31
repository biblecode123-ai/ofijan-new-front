"use client";

import React, { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Download, FileText, RefreshCw } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import Loader from "@shared/components/Loader";
import { apiClient } from "@shared/lib/apiClient";

type WeeklyReport = {
  id: number;
  period_start: string;
  period_end: string;
  generated_at?: string;
  generation_status?: string;
  pdf_status?: string;
  payload?: any;
  questions?: any[];
  question_count?: number;
};

const number = (v: unknown) => Number(v || 0).toLocaleString();
const percent = (v: unknown) => v === null || v === undefined ? "—" : `${Number(v).toFixed(1)}%`;
const duration = (seconds: unknown) => { const value = Math.max(0, Number(seconds || 0)); const hours = Math.floor(value / 3600); const minutes = Math.floor((value % 3600) / 60); return hours ? `${hours}h ${minutes}m` : `${minutes}m`; };
const dateLabel = (v: string) => new Date(`${v}T00:00:00`).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

export default function WeeklyReportsPage() {
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [selected, setSelected] = useState<WeeklyReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [detailLoading, setDetailLoading] = useState(false);
  const [downloading, setDownloading] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [response, recommendationResponse]: any[] = await Promise.all([
        apiClient.student.getWeeklyReports(),
        apiClient.student.getWeeklyRecommendations(),
      ]);
      const root = response?.data ?? response;
      const rows = Array.isArray(root?.data) ? root.data : Array.isArray(root) ? root : [];
      const recommendationRoot = recommendationResponse?.data ?? recommendationResponse;
      setReports(rows);
      setRecommendations(Array.isArray(recommendationRoot?.data) ? recommendationRoot.data : Array.isArray(recommendationRoot) ? recommendationRoot : []);
    } catch (e: any) {
      setError(e?.message || "Your weekly reports could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const openReport = async (id: number) => {
    setDetailLoading(true);
    try {
      const response: any = await apiClient.student.getWeeklyReport(id);
      const report = response?.data ?? response;
      setSelected(report);
    } catch (e: any) {
      setError(e?.message || "Could not open this report.");
    } finally {
      setDetailLoading(false);
    }
  };

  const markRecommendation = async (id: number, status: "opened" | "completed") => {
    try {
      const response: any = await apiClient.student.updateWeeklyRecommendationStatus(id, status);
      const updated = response?.data ?? response;
      setRecommendations((current) => current.map((item) => item.id === id ? { ...item, ...updated } : item));
    } catch (e: any) {
      setError(e?.message || "Could not update recommendation status.");
    }
  };

  const download = async (id: number) => {
    setDownloading(id);
    try {
      const result = await apiClient.student.downloadWeeklyReportPdf(id);
      if (!result.ready) {
        setError("Your PDF is being prepared. Please try again in a moment.");
      } else {
        setError(null);
      }
    } catch (e: any) {
      setError(e?.message || "PDF download failed.");
    } finally {
      setDownloading(null);
    }
  };

  const performance = selected?.payload?.performance_report;
  const summary = performance?.summary;

  return (
    <StudentLayout>
      <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#766ebd]">Your progress</p>
            <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">Weekly performance reports</h1>
            <p className="mt-2 max-w-2xl text-sm text-slate-600">A weekly record of your exam performance, question-level progress and areas to improve.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link href="/student/performance" className="rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50">Performance insights</Link>
            <button onClick={() => void load()} className="inline-flex items-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"><RefreshCw size={15}/> Refresh</button>
          </div>
        </div>

        {error && <div role="status" className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">{error}</div>}

        {loading ? <div className="flex justify-center py-16"><Loader /></div> : reports.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white px-6 py-12 text-center">
            <FileText className="mx-auto text-[#766ebd]" size={34}/>
            <h2 className="mt-4 text-lg font-semibold text-slate-900">No weekly reports yet</h2>
            <p className="mx-auto mt-2 max-w-md text-sm text-slate-600">Once a weekly report has been generated from your recorded exam activity, it will appear here.</p>
            <Link href="/student/performance" className="mt-5 inline-flex rounded-lg bg-[#594fb6] px-4 py-2.5 text-sm font-semibold text-white">View performance</Link>
          </section>
        ) : (
          <section className="grid gap-3 md:grid-cols-2">
            {reports.map((report) => {
              const data = report.payload?.performance_report?.summary;
              return (
                <article key={report.id} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="font-semibold text-slate-900">{dateLabel(report.period_start)} – {dateLabel(report.period_end)}</h2>
                      <p className="mt-1 text-xs text-slate-500">Generated {report.generated_at ? new Date(report.generated_at).toLocaleString() : "—"}</p>
                    </div>
                    <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${report.generation_status === "failed" ? "bg-red-50 text-red-700" : "bg-violet-50 text-violet-700"}`}>{report.generation_status || "completed"}</span>
                  </div>
                  <div className="mt-5 grid grid-cols-3 gap-3">
                    <div><p className="text-xs text-slate-500">Exams</p><p className="mt-1 text-xl font-bold text-slate-900">{number(data?.exams_attempted)}</p></div>
                    <div><p className="text-xs text-slate-500">Questions</p><p className="mt-1 text-xl font-bold text-slate-900">{number(data?.questions_shown)}</p></div>
                    <div><p className="text-xs text-slate-500">Score</p><p className="mt-1 text-xl font-bold text-[#594fb6]">{percent(data?.score)}</p></div>
                  </div>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button onClick={() => void openReport(report.id)} className="rounded-lg bg-[#594fb6] px-4 py-2 text-sm font-semibold text-white hover:bg-[#4b42a2]">View report</button>
                    <button onClick={() => void download(report.id)} disabled={downloading === report.id} className="inline-flex items-center gap-2 rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-50"><Download size={15}/>{downloading === report.id ? "Preparing…" : "Download PDF"}</button>
                  </div>
                </article>
              );
            })}
          </section>
        )}

        {detailLoading && <div className="py-8 text-center text-sm text-slate-500">Loading report…</div>}

        {selected && !detailLoading && (
          <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-7">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div><p className="text-xs font-semibold uppercase tracking-wide text-[#766ebd]">Report details</p><h2 className="mt-1 text-xl font-bold text-slate-900">{dateLabel(selected.period_start)} – {dateLabel(selected.period_end)}</h2></div>
              <button onClick={() => setSelected(null)} className="rounded-lg border px-3 py-1.5 text-sm text-slate-600">Close</button>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                ["Exams", summary?.exams_attempted], ["Questions shown", summary?.questions_shown],
                ["Answered", summary?.answered], ["Score", percent(summary?.score)],
                ["Correct", summary?.correct], ["Incorrect", summary?.incorrect],
                ["Not answered", summary?.unanswered], ["Retakes excluded", summary?.retakes_excluded], ["Study time", duration(summary?.total_study_seconds)],
              ].map(([label, value]) => <div key={String(label)} className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="mt-1 text-lg font-bold text-slate-900">{value ?? "—"}</p></div>)}
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
              <h3 className="font-semibold text-slate-900">Compared with last week</h3>
              {summary?.change?.label === "New" ? <p className="mt-1 text-sm text-slate-600">New report — there is no previous weekly report to compare.</p> : (
                <p className="mt-1 text-sm text-slate-600">
                  {summary?.change?.questions_shown > 0 ? "+" : ""}{summary?.change?.questions_shown ?? 0} questions shown ·
                  {" "}{summary?.change?.score_points > 0 ? "+" : ""}{summary?.change?.score_points ?? "—"} percentage points in score.
                </p>
              )}
            </div>

            <div>
              <h3 className="font-semibold text-slate-900">Practice activity (separate from exam scores)</h3>
              <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Practice answers</p><p className="mt-1 text-lg font-bold">{number(performance?.practice_activity?.questions_answered)}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Correct</p><p className="mt-1 text-lg font-bold">{number(performance?.practice_activity?.correct)}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Accuracy</p><p className="mt-1 text-lg font-bold">{percent(performance?.practice_activity?.accuracy)}</p></div>
                <div className="rounded-lg bg-slate-50 p-3"><p className="text-xs text-slate-500">Recorded practice time</p><p className="mt-1 text-lg font-bold">{duration(performance?.practice_activity?.recorded_answer_seconds)}</p></div>
              </div>
            </div>

            <div><h3 className="font-semibold text-slate-900">Exam results</h3><div className="mt-2 overflow-x-auto"><table className="w-full min-w-[680px] text-sm"><thead><tr className="border-b text-left text-slate-500"><th className="py-2">Exam</th><th>Date</th><th>Questions</th><th>Correct</th><th>Incorrect</th><th>Not answered</th><th>Score</th></tr></thead><tbody>{(performance?.exams || []).map((exam: any) => <tr key={exam.attempt_id} className="border-b last:border-0"><td className="py-2 font-medium">{exam.name}</td><td>{exam.date}</td><td>{exam.questions}</td><td>{exam.correct}</td><td>{exam.incorrect}</td><td>{exam.unanswered}</td><td>{percent(exam.score)}</td></tr>)}</tbody></table></div></div>

            {(performance?.retakes || []).length > 0 && (
              <div>
                <h3 className="font-semibold text-slate-900">Retakes excluded from primary scores</h3>
                <div className="mt-2 overflow-x-auto rounded-lg border">
                  <table className="w-full min-w-[560px] text-sm"><thead><tr className="bg-slate-50 text-left text-slate-500"><th className="p-2">Exam</th><th>Date</th><th>Questions</th><th>Correct</th><th>Score</th></tr></thead><tbody>
                    {performance.retakes.map((retake: any) => <tr key={retake.attempt_id} className="border-t"><td className="p-2">{retake.name}</td><td>{retake.date}</td><td>{retake.questions}</td><td>{retake.correct}</td><td>{percent(retake.score)}</td></tr>)}
                  </tbody></table>
                </div>
              </div>
            )}

            <div><h3 className="font-semibold text-slate-900">Three weakest chapters</h3>{(performance?.weakest_chapters || []).length ? <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-slate-700">{performance.weakest_chapters.map((chapter: any) => <li key={chapter.id}>{chapter.label}: {percent(chapter.score)} ({chapter.total} questions)</li>)}</ul> : <p className="mt-2 text-sm text-slate-500">No chapter has at least five recorded questions this week.</p>}</div>

            <div>
              <h3 className="font-semibold text-slate-900">Your recommendations</h3>
              <div className="mt-2 space-y-3">
                {recommendations.filter((item) => Number(item.weekly_report_id) === Number(selected.id)).map((item) => {
                  const action = item.numbers_used?.action || {};
                  const message = item.numbers_used?.message || item.rule?.message_templates?.en || item.rule?.message_templates?.am || item.rule?.message_templates?.om || item.rule?.name || "Review this area.";
                  return (
                    <article key={item.id} className="rounded-lg border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold text-slate-900">{item.numbers_used?.area_label || item.area_type}</p>
                          <p className="mt-1 text-sm text-slate-600">{message}</p>
                          <p className="mt-1 text-xs text-slate-500">{item.numbers_used?.observed_score ?? "—"}% accuracy · {item.numbers_used?.questions ?? 0} questions · {item.numbers_used?.missed_questions ?? 0} missed</p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">{item.status}</span>
                      </div>
                      <div className="mt-3 flex flex-wrap gap-2">
                        {item.status !== "completed" && action.available && action.type === "short_note" && action.url && (
                          <Link href={action.url} onClick={() => void markRecommendation(item.id, "opened")} className="rounded-lg bg-[#594fb6] px-3 py-2 text-sm font-semibold text-white">Read {action.title || "short note"}</Link>
                        )}
                        {item.status !== "completed" && action.available && action.type === "practice_set" && action.url && (
                          <Link href={action.url} onClick={() => void markRecommendation(item.id, "opened")} className="rounded-lg bg-[#594fb6] px-3 py-2 text-sm font-semibold text-white">Start 15-question practice</Link>
                        )}
                        {item.status !== "completed" && <button onClick={() => void markRecommendation(item.id, "completed")} className="rounded-lg border px-3 py-2 text-sm font-semibold text-slate-700">Mark completed</button>}
                        {!action.available && <span className="self-center text-xs text-slate-500">{action.reason || "No action content is currently available."}</span>}
                      </div>
                    </article>
                  );
                })}
                {recommendations.filter((item) => Number(item.weekly_report_id) === Number(selected.id)).length === 0 && <p className="text-sm text-slate-500">No recommendation rules matched this week's activity.</p>}
              </div>
            </div>

            <div className="space-y-5">
              <h3 className="font-semibold text-slate-900">Performance breakdown</h3>
              {[
                ["course", "Course"], ["chapter", "Chapter"], ["topic", "Topic"],
                ["subtopic", "Subtopic"], ["bloom", "Bloom level"], ["difficulty", "Difficulty"],
              ].map(([key, label]) => {
                const rows = Object.values(performance?.breakdown?.[key] || {}) as any[];
                return (
                  <div key={key}>
                    <h4 className="mb-2 text-sm font-semibold text-slate-800">{label}</h4>
                    {rows.length === 0 ? <p className="text-sm text-slate-500">No data available.</p> : (
                      <div className="overflow-x-auto rounded-lg border">
                        <table className="w-full min-w-[720px] text-sm">
                          <thead><tr className="bg-slate-50 text-left text-slate-500"><th className="p-2">Area</th><th>Total</th><th>Answered</th><th>Correct</th><th>Incorrect</th><th>Unanswered</th><th>Score</th><th>Change</th></tr></thead>
                          <tbody>{rows.map((row: any, index: number) => <tr key={String(row.id ?? row.label ?? index)} className="border-t"><td className="p-2 font-medium text-slate-800">{row.label}</td><td>{row.total}</td><td>{row.answered}</td><td>{row.correct}</td><td>{row.incorrect}</td><td>{row.unanswered}</td><td>{percent(row.score)}</td><td>{row.change_vs_previous ?? "New"}</td></tr>)}</tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div><h3 className="font-semibold text-slate-900">Question appendix</h3><p className="mt-1 text-xs text-slate-500">{selected.question_count ?? selected.questions?.length ?? 0} question records preserved for this report.</p><div className="mt-2 space-y-2">{(selected.questions || []).slice(0, 30).map((question: any) => <details key={question.id} className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">{question.exam_name} · Question {question.question_order} · <span className={question.result === "correct" ? "text-emerald-700" : question.result === "incorrect" ? "text-red-700" : "text-slate-500"}>{question.result}</span></summary><p className="mt-2 text-sm text-slate-700">{question.question_snapshot?.question_text || "Historical question text unavailable."}</p><p className="mt-1 text-xs text-slate-500">Time: {question.time_spent_seconds || 0}s · Bloom: {question.tags?.bloom_level || "Unclassified"}</p></details>)}</div>{(selected.questions?.length || 0) > 30 && <p className="mt-2 text-xs text-slate-500">The PDF appendix contains all questions; the on-screen preview shows the first 30.</p>}</div>

            <div className="flex flex-wrap justify-end gap-2"><button onClick={() => void download(selected.id)} className="inline-flex items-center gap-2 rounded-lg bg-[#594fb6] px-4 py-2 text-sm font-semibold text-white"><Download size={15}/> Download complete PDF</button></div>
          </section>
        )}
      </main>
    </StudentLayout>
  );
}
