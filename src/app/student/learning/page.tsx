"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AlertTriangle, BookOpen, Loader2, RefreshCcw, Target, TrendingUp, X } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import { fetchAPI } from "@shared/lib/apiClient";

/* ---------- API shapes (GET /v1/student/learning/summary and /history) ---------- */

type AreaState = "not_enough_data" | "needs_work" | "improving" | "on_track" | "strong";
type Level = "course" | "chapter" | "topic" | "subtopic";
type PlaceIds = { course_id: number | null; chapter_id: number | null; topic_id: number | null; sub_topic_id: number | null };

interface Stats {
  questions: number;
  answered: number;
  correct: number;
  incorrect: number;
  unanswered: number;
  accuracy: number | null;
  first_try_accuracy: number | null;
  repeated_mistakes: number;
  improved: number;
  slipped: number;
  state: AreaState;
}
interface AreaRow extends Stats {
  key: string;
  level: Level;
  id: number;
  name: string | null;
  label: string | null;
  place: PlaceIds;
}
interface ExamRow {
  exam_id: number;
  exam_title: string | null;
  attempts: number;
  first_score_percent: number | null;
  latest_score_percent: number | null;
  best_score_percent: number | null;
  latest_attempt_id: number;
}
interface Recommendation {
  key: string;
  level: Level;
  label: string | null;
  place: PlaceIds;
  reason: "repeated_mistakes" | "low_accuracy";
  answered: number;
  incorrect: number;
  accuracy: number | null;
  repeated_mistakes: number;
  practice_question_ids: number[];
  notes: Array<{ id: number; title: string; match_level: string }>;
}
interface Summary {
  overall: Stats;
  progress: {
    retried_questions: number;
    improved: number;
    slipped: number;
    still_wrong: number;
    repeated_mistakes: number;
    first_try_accuracy: number | null;
    latest_accuracy: number | null;
  };
  by_level: Record<Level, AreaRow[]>;
  by_exam: ExamRow[];
  recommendations: Recommendation[];
}
interface HistoryRow {
  question_id: number;
  question_excerpt: string | null;
  latest_status: "correct" | "incorrect" | "unanswered";
  times_seen: number;
  times_answered: number;
  times_wrong: number;
  last_seen_at: string | null;
  last_attempt_id: number;
  places: Array<{ role: string; label: string }>;
}
interface History {
  items: HistoryRow[];
  total: number;
  current_page: number;
  last_page: number;
}

type Filters = { course_id?: number; chapter_id?: number; topic_id?: number; sub_topic_id?: number; exam_id?: number; from?: string; to?: string };

const LEVELS: Array<{ key: Level; label: string }> = [
  { key: "course", label: "Courses" },
  { key: "chapter", label: "Chapters" },
  { key: "topic", label: "Topics" },
  { key: "subtopic", label: "Subtopics" },
];

const STATE_TEXT: Record<AreaState, { label: string; cls: string }> = {
  needs_work: { label: "Needs work", cls: "bg-red-50 text-red-700" },
  improving: { label: "Improving", cls: "bg-amber-50 text-amber-800" },
  on_track: { label: "On track", cls: "bg-sky-50 text-sky-700" },
  strong: { label: "Strong", cls: "bg-emerald-50 text-emerald-700" },
  not_enough_data: { label: "Too few questions yet", cls: "bg-gray-100 text-gray-500" },
};

const HISTORY_TABS = [
  { key: "", label: "All" },
  { key: "incorrect", label: "Wrong now" },
  { key: "repeated", label: "Missed more than once" },
  { key: "improved", label: "Fixed" },
  { key: "unanswered", label: "Never answered" },
  { key: "correct", label: "Right" },
];

function query(filters: Filters, extra: Record<string, string | number | undefined> = {}) {
  const p = new URLSearchParams();
  Object.entries({ ...filters, ...extra }).forEach(([k, v]) => {
    if (v !== undefined && v !== "" && v !== null) p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : "";
}

const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${Math.round(v)}%`);

/** My Learning Improvement: where the student stands, what changed, what to study next. */
export default function MyLearningPage() {
  const [filters, setFilters] = useState<Filters>({});
  const [crumb, setCrumb] = useState<string | null>(null);
  const [level, setLevel] = useState<Level>("topic");
  const [summary, setSummary] = useState<Summary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [historyTab, setHistoryTab] = useState("incorrect");
  const [historyPage, setHistoryPage] = useState(1);
  const [history, setHistory] = useState<History | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);

  const loadSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchAPI<{ data?: Summary }>(`/student/learning/summary${query(filters)}`);
      setSummary(res?.data ?? null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load your results.");
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetchAPI<{ data?: History }>(
        `/student/learning/history${query(filters, { status: historyTab || undefined, page: historyPage, per_page: 15 })}`
      );
      setHistory(res?.data ?? null);
    } catch {
      setHistory(null);
    } finally {
      setHistoryLoading(false);
    }
  }, [filters, historyTab, historyPage]);

  useEffect(() => {
    loadSummary();
  }, [loadSummary]);
  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const focusOn = (row: AreaRow | Recommendation) => {
    const next: Filters = { exam_id: filters.exam_id, from: filters.from, to: filters.to };
    if (row.place.sub_topic_id) next.sub_topic_id = row.place.sub_topic_id;
    else if (row.place.topic_id) next.topic_id = row.place.topic_id;
    else if (row.place.chapter_id) next.chapter_id = row.place.chapter_id;
    else if (row.place.course_id) next.course_id = row.place.course_id;
    setFilters(next);
    setCrumb(row.label);
    setHistoryPage(1);
    const deeper: Record<Level, Level> = { course: "chapter", chapter: "topic", topic: "subtopic", subtopic: "subtopic" };
    setLevel(deeper[row.level]);
  };

  const clearPlace = () => {
    setFilters({ exam_id: filters.exam_id, from: filters.from, to: filters.to });
    setCrumb(null);
    setHistoryPage(1);
  };

  const areas = summary?.by_level[level] ?? [];
  const exams = summary?.by_exam ?? [];
  const examName = useMemo(() => exams.find((e) => e.exam_id === filters.exam_id)?.exam_title, [exams, filters.exam_id]);

  return (
    <StudentLayout>
      <div className="max-w-6xl mx-auto px-4 py-8 space-y-6">
        <header>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900">My Learning Improvement</h1>
          <p className="text-sm text-gray-500 mt-1">
            Each question counts once, by your latest answer. A question that belongs to two topics counts in both topics.
          </p>
        </header>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <select
            className="border border-gray-200 rounded-xl px-3 py-2 bg-white"
            value={filters.exam_id ?? ""}
            onChange={(e) => {
              setFilters({ ...filters, exam_id: e.target.value ? Number(e.target.value) : undefined });
              setHistoryPage(1);
            }}
          >
            <option value="">All exams</option>
            {exams.map((e) => (
              <option key={e.exam_id} value={e.exam_id}>
                {e.exam_title ?? `Exam ${e.exam_id}`}
              </option>
            ))}
            {filters.exam_id && !examName && <option value={filters.exam_id}>Selected exam</option>}
          </select>
          <label className="flex items-center gap-1 text-gray-500">
            From
            <input
              type="date"
              className="border border-gray-200 rounded-xl px-2 py-1.5 bg-white"
              value={filters.from ?? ""}
              onChange={(e) => setFilters({ ...filters, from: e.target.value || undefined })}
            />
          </label>
          <label className="flex items-center gap-1 text-gray-500">
            To
            <input
              type="date"
              className="border border-gray-200 rounded-xl px-2 py-1.5 bg-white"
              value={filters.to ?? ""}
              onChange={(e) => setFilters({ ...filters, to: e.target.value || undefined })}
            />
          </label>
          {crumb && (
            <button onClick={clearPlace} className="inline-flex items-center gap-1 rounded-full bg-primary/10 text-primary font-semibold px-3 py-1.5">
              {crumb} <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <Loader2 className="w-8 h-8 animate-spin text-primary" />
          </div>
        ) : error || !summary ? (
          <div className="bg-white rounded-2xl p-8 border border-gray-100 text-center">
            <AlertTriangle className="w-8 h-8 text-red-500 mx-auto mb-2" />
            <p className="text-sm text-gray-600 mb-4">{error ?? "Could not load your results."}</p>
            <button onClick={loadSummary} className="inline-flex items-center gap-1.5 px-4 py-2 bg-primary text-white text-sm font-bold rounded-xl">
              <RefreshCcw className="w-4 h-4" /> Try again
            </button>
          </div>
        ) : summary.overall.questions === 0 ? (
          <div className="bg-white rounded-2xl p-8 border border-dashed border-gray-300 text-center">
            <p className="font-semibold text-gray-700">No finished exams match these filters yet.</p>
            <p className="text-sm text-gray-500 mt-1">
              Finish a practice exam or quiz and your results show up here. <Link href="/exams/exit-exam" className="text-primary font-semibold">Find an exam</Link>
            </p>
          </div>
        ) : (
          <>
            {/* Overall */}
            <section className="grid grid-cols-2 md:grid-cols-5 gap-3">
              <Stat label="Accuracy now" value={pct(summary.overall.accuracy)} hint={`First try: ${pct(summary.progress.first_try_accuracy)}`} />
              <Stat label="Questions" value={String(summary.overall.questions)} hint="each counted once" />
              <Stat label="Right" value={String(summary.overall.correct)} tone="good" />
              <Stat label="Wrong" value={String(summary.overall.incorrect)} tone="bad" />
              <Stat label="Never answered" value={String(summary.overall.unanswered)} />
            </section>

            {/* Progress */}
            <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-900 flex items-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-primary" /> First try compared with your latest answer
              </h2>
              {summary.progress.retried_questions === 0 ? (
                <p className="text-sm text-gray-500">Retake an exam to see which answers you fixed.</p>
              ) : (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                  <Mini label="Fixed" value={summary.progress.improved} tone="good" />
                  <Mini label="Still wrong" value={summary.progress.still_wrong} tone="bad" />
                  <Mini label="Right before, wrong now" value={summary.progress.slipped} tone="bad" />
                  <Mini label="Missed more than once" value={summary.progress.repeated_mistakes} />
                </div>
              )}
            </section>

            {/* Recommendations */}
            <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
              <h2 className="font-bold text-gray-900 flex items-center gap-2 mb-1">
                <Target className="w-5 h-5 text-primary" /> What to study next
              </h2>
              <p className="text-xs text-gray-500 mb-4">
                An area shows here only after at least 3 answered questions, or after you miss the same questions in more than one attempt. One wrong answer is not enough.
              </p>
              {summary.recommendations.length === 0 ? (
                <p className="text-sm text-gray-500">Nothing stands out yet. Keep practising and this list will fill in.</p>
              ) : (
                <div className="space-y-3">
                  {summary.recommendations.map((r) => (
                    <div key={r.key} className="rounded-2xl border border-gray-100 bg-gray-50 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-gray-900">{r.label}</p>
                          <p className="text-xs text-gray-600 mt-0.5">
                            {r.reason === "repeated_mistakes"
                              ? `${r.repeated_mistakes} questions missed in more than one attempt.`
                              : `${r.incorrect} of ${r.answered} answered questions wrong (${pct(r.accuracy)} right).`}
                          </p>
                        </div>
                        <button onClick={() => focusOn(r)} className="text-xs font-bold text-primary hover:underline">
                          See these questions
                        </button>
                      </div>
                      {r.notes.length > 0 && (
                        <div className="flex flex-wrap gap-2 mt-3">
                          <span className="inline-flex items-center gap-1 text-xs font-semibold text-gray-700">
                            <BookOpen className="w-3.5 h-3.5 text-primary" /> Read:
                          </span>
                          {r.notes.map((n) => (
                            <Link
                              key={n.id}
                              href={`/short-notes/${n.id}`}
                              className="text-xs font-semibold text-primary bg-white border border-primary/15 rounded-full px-2.5 py-1 hover:bg-primary/5"
                            >
                              {n.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* By curriculum level */}
            <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <h2 className="font-bold text-gray-900">By curriculum</h2>
                <div className="flex gap-1">
                  {LEVELS.map((l) => (
                    <button
                      key={l.key}
                      onClick={() => setLevel(l.key)}
                      className={`text-xs font-bold rounded-full px-3 py-1.5 ${level === l.key ? "bg-primary text-white" : "bg-gray-100 text-gray-600"}`}
                    >
                      {l.label}
                    </button>
                  ))}
                </div>
              </div>
              {areas.length === 0 ? (
                <p className="text-sm text-gray-500">No questions are filed at this level yet.</p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-400 border-b">
                        <th className="py-2 pr-2">Area</th>
                        <th className="pr-2">Questions</th>
                        <th className="pr-2">Right now</th>
                        <th className="pr-2">First try</th>
                        <th>State</th>
                      </tr>
                    </thead>
                    <tbody>
                      {areas.map((a) => (
                        <tr key={a.key} className="border-b last:border-0">
                          <td className="py-2 pr-2">
                            <button onClick={() => focusOn(a)} className="text-left hover:text-primary">
                              <span className="font-semibold text-gray-800">{a.name ?? a.label}</span>
                              {a.label && a.name !== a.label && <span className="block text-xs text-gray-400">{a.label}</span>}
                            </button>
                          </td>
                          <td className="pr-2 tabular-nums">
                            {a.answered}/{a.questions}
                          </td>
                          <td className="pr-2 tabular-nums">{pct(a.accuracy)}</td>
                          <td className="pr-2 tabular-nums">{pct(a.first_try_accuracy)}</td>
                          <td>
                            <StatePill state={a.state} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* By exam */}
            {exams.length > 0 && (
              <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
                <h2 className="font-bold text-gray-900 mb-3">By exam</h2>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="text-left text-xs text-gray-400 border-b">
                        <th className="py-2 pr-2">Exam</th>
                        <th className="pr-2">Attempts</th>
                        <th className="pr-2">First</th>
                        <th className="pr-2">Latest</th>
                        <th className="pr-2">Best</th>
                        <th />
                      </tr>
                    </thead>
                    <tbody>
                      {exams.map((e) => (
                        <tr key={e.exam_id} className="border-b last:border-0">
                          <td className="py-2 pr-2 font-semibold text-gray-800">{e.exam_title ?? `Exam ${e.exam_id}`}</td>
                          <td className="pr-2 tabular-nums">{e.attempts}</td>
                          <td className="pr-2 tabular-nums">{pct(e.first_score_percent)}</td>
                          <td className="pr-2 tabular-nums">{pct(e.latest_score_percent)}</td>
                          <td className="pr-2 tabular-nums">{pct(e.best_score_percent)}</td>
                          <td>
                            <Link href={`/attempts/${e.latest_attempt_id}/review`} className="text-xs font-bold text-primary hover:underline">
                              Review latest
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            )}
          </>
        )}

        {/* Question history */}
        {!loading && summary && summary.overall.questions > 0 && (
          <section className="bg-white rounded-3xl p-5 border border-gray-100 shadow-sm">
            <h2 className="font-bold text-gray-900 mb-3">Question history</h2>
            <div className="flex flex-wrap gap-1 mb-4">
              {HISTORY_TABS.map((t) => (
                <button
                  key={t.key}
                  onClick={() => {
                    setHistoryTab(t.key);
                    setHistoryPage(1);
                  }}
                  className={`text-xs font-bold rounded-full px-3 py-1.5 ${historyTab === t.key ? "bg-primary text-white" : "bg-gray-100 text-gray-600"}`}
                >
                  {t.label}
                </button>
              ))}
            </div>
            {historyLoading ? (
              <Loader2 className="w-5 h-5 animate-spin text-primary" />
            ) : !history || history.items.length === 0 ? (
              <p className="text-sm text-gray-500">No questions here.</p>
            ) : (
              <>
                <ul className="divide-y divide-gray-100">
                  {history.items.map((h) => (
                    <li key={h.question_id} className="py-3 flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm text-gray-800">{h.question_excerpt ?? `Question ${h.question_id}`}</p>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {h.places.find((p) => p.role === "primary")?.label ?? h.places[0]?.label ?? ""}
                          {h.places.length > 1 ? ` (and ${h.places.length - 1} more)` : ""}
                        </p>
                        <p className="text-xs text-gray-400 mt-0.5">
                          Seen {h.times_seen} {h.times_seen === 1 ? "time" : "times"}
                          {h.times_wrong > 0 ? `, wrong ${h.times_wrong} ${h.times_wrong === 1 ? "time" : "times"}` : ""}
                        </p>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <StatusPill status={h.latest_status} />
                        <Link href={`/attempts/${h.last_attempt_id}/review`} className="text-xs font-semibold text-primary hover:underline">
                          Review
                        </Link>
                      </div>
                    </li>
                  ))}
                </ul>
                {history.last_page > 1 && (
                  <div className="flex items-center gap-3 mt-4 text-sm">
                    <button
                      disabled={historyPage <= 1}
                      onClick={() => setHistoryPage((p) => p - 1)}
                      className="px-3 py-1.5 rounded-xl border border-gray-200 disabled:opacity-40"
                    >
                      Previous
                    </button>
                    <span className="text-gray-500">
                      Page {history.current_page} of {history.last_page}
                    </span>
                    <button
                      disabled={historyPage >= history.last_page}
                      onClick={() => setHistoryPage((p) => p + 1)}
                      className="px-3 py-1.5 rounded-xl border border-gray-200 disabled:opacity-40"
                    >
                      Next
                    </button>
                  </div>
                )}
              </>
            )}
          </section>
        )}
      </div>
    </StudentLayout>
  );
}

function Stat({ label, value, hint, tone }: { label: string; value: string; hint?: string; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-600" : "text-gray-900";
  return (
    <div className="bg-white rounded-2xl p-4 border border-gray-100 shadow-sm">
      <div className="text-[10px] uppercase tracking-wide text-gray-400 font-semibold mb-1">{label}</div>
      <div className={`text-2xl font-black tabular-nums ${color}`}>{value}</div>
      {hint && <div className="text-xs text-gray-400 mt-0.5">{hint}</div>}
    </div>
  );
}

function Mini({ label, value, tone }: { label: string; value: number; tone?: "good" | "bad" }) {
  const color = tone === "good" ? "text-emerald-700" : tone === "bad" ? "text-red-600" : "text-gray-900";
  return (
    <div className="rounded-xl bg-gray-50 px-3 py-2">
      <div className={`text-lg font-bold tabular-nums ${color}`}>{value}</div>
      <div className="text-xs text-gray-500">{label}</div>
    </div>
  );
}

function StatePill({ state }: { state: AreaState }) {
  const s = STATE_TEXT[state as AreaState] ?? STATE_TEXT.not_enough_data;
  return <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${s.cls}`}>{s.label}</span>;
}

function StatusPill({ status }: { status: "correct" | "incorrect" | "unanswered" }) {
  const map = {
    correct: { t: "Right", c: "bg-emerald-50 text-emerald-700" },
    incorrect: { t: "Wrong", c: "bg-red-50 text-red-600" },
    unanswered: { t: "Not answered", c: "bg-gray-100 text-gray-500" },
  }[status];
  return <span className={`text-xs font-bold rounded-full px-2.5 py-1 ${map.c}`}>{map.t}</span>;
}
