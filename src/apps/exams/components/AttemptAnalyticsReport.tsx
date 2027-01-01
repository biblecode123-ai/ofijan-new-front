"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronRight, BookOpen, Target, Trophy, AlertCircle } from "lucide-react";

type Counts = { total: number; correct: number; incorrect: number; skipped: number; answered?: number; missed?: number; percent?: number };
type CurriculumReadiness = {
  status: "strong" | "developing" | "needs_focus" | "insufficient_data";
  label: string;
  accuracy: number | null;
  answered_accuracy?: number | null;
  answered: number;
  total: number;
  skipped: number;
  message: string;
  scope: string;
};
type CurriculumNode = Counts & { id: number | null; name: string; children: CurriculumNode[]; readiness?: CurriculumReadiness };
type Bucket = Counts & { name: string };
type Report = {
  attempt: { id: number; exam_title: string; type: string; completed_at: string | null; original_exam_question_count: number; attempt_question_count: number };
  summary: { total: number; answered: number; correct: number; incorrect: number; skipped: number; missed: number; percent: number };
  breakdowns: { bloom_level: Bucket[]; difficulty: Bucket[] };
  curriculum_tree: CurriculumNode[];
  most_missed_subtopics: Array<{ sub_topic_id: number | null; name: string; incorrect: number; skipped: number; missed: number }>;
  chapter_short_notes: Array<{ chapter_id: number; chapter_name: string; missed_questions: number; short_notes: Array<{ id: number; title: string }>; note_message: string | null }>;
  historical_metadata_available: boolean;
  metadata_notice: string | null;
  time_analysis?: {
    available: boolean;
    correct: { timed_questions: number; average_seconds: number | null };
    incorrect: { timed_questions: number; average_seconds: number | null };
    allocated_seconds_per_question: number | null;
    allocated_duration_minutes: number | null;
    notice: string | null;
    insights: Array<{ type: string; title: string; message: string; evidence: string }>;
  };
  classification_insights?: Array<{
    dimension: string;
    name: string;
    answered: number;
    correct: number;
    incorrect: number;
    accuracy: number;
  }>;
  historical_patterns?: {
    available: boolean;
    previous_attempts: number;
    attempts_with_snapshot_data?: number;
    previous_average_accuracy: number | null;
    latest_previous_accuracy: number | null;
    accuracy_change_points: number | null;
    average_correct_answer_seconds: number | null;
    average_incorrect_answer_seconds: number | null;
    timed_questions: number;
    recurring_weak_areas: Array<{
      dimension: string;
      name: string;
      attempts: number;
      answered: number;
      correct: number;
      incorrect: number;
      accuracy: number;
    }>;
    notice: string | null;
  };
  comparison: {
    is_retake: boolean;
    score_band: string;
    overall: { available?: boolean; students_count?: number; other_students?: number; average_percent?: number; students_scored_higher_than?: number; percentile?: number; message?: string };
    university: { available?: boolean; students_count?: number; other_students?: number; average_percent?: number; message?: string };
  };
};

function formatSeconds(value: number | null | undefined): string {
  if (value == null || !Number.isFinite(value) || value <= 0) return "Unavailable";
  const seconds = Math.round(value);
  const minutes = Math.floor(seconds / 60);
  const remainder = seconds % 60;
  if (minutes === 0) return `${remainder}s`;
  return remainder ? `${minutes}m ${remainder}s` : `${minutes}m`;
}

function CountBar({ item }: { item: Bucket }) {
  const percent = item.total > 0 ? (item.correct / item.total) * 100 : 0;
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-3 text-sm">
        <span className="font-medium text-ink">{item.name}</span>
        <span className="text-xs tabular-nums text-ink-soft">{item.correct}/{item.total} correct · {percent.toFixed(0)}%</span>
      </div>
      <div className="flex h-2 overflow-hidden rounded-full bg-mist">
        <span className="bg-emerald-500" style={{ width: `${percent}%` }} />
        <span className="bg-rose-400" style={{ width: `${item.total ? (item.incorrect / item.total) * 100 : 0}%` }} />
        <span className="bg-amber-400" style={{ width: `${item.total ? (item.skipped / item.total) * 100 : 0}%` }} />
      </div>
      <p className="text-[11px] text-ink-soft">{item.incorrect} incorrect · {item.skipped} skipped</p>
    </div>
  );
}

function CurriculumBranch({ node, depth = 0 }: { node: CurriculumNode; depth?: number }) {
  const [open, setOpen] = useState(depth === 0);
  const hasChildren = node.children?.length > 0;
  const readiness = node.readiness;
  const readinessClass = readiness?.status === "strong"
    ? "bg-emerald-50 text-emerald-800"
    : readiness?.status === "developing"
    ? "bg-blue-50 text-blue-800"
    : readiness?.status === "needs_focus"
    ? "bg-rose-50 text-rose-800"
    : "bg-mist text-ink-soft";
  return (
    <div className={depth ? "ml-3 border-l border-line pl-3" : ""}>
      <button type="button" onClick={() => setOpen((value) => !value)} className="flex w-full items-center gap-2 py-2 text-left hover:bg-mist/70">
        {hasChildren ? (open ? <ChevronDown className="h-4 w-4 shrink-0" /> : <ChevronRight className="h-4 w-4 shrink-0" />) : <span className="w-4" />}
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-ink">{node.name}</span>
          <span className="text-[11px] text-ink-soft">{node.correct} correct · {node.incorrect} incorrect · {node.skipped} skipped · {node.total} questions</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className="text-xs tabular-nums font-semibold text-ink">{readiness?.accuracy == null ? "—" : `${readiness.accuracy}%`}</span>
          {readiness && <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${readinessClass}`}>{readiness.label}</span>}
        </span>
      </button>
      {readiness && (
        <p className="pb-2 pl-6 text-[11px] text-ink-soft">
          {readiness.message} {readiness.answered} answered · {readiness.skipped} skipped. Score rate uses all questions in this exam area, including skipped questions. {readiness.scope}
        </p>
      )}
      {open && hasChildren && <div>{node.children.map((child, index) => <CurriculumBranch key={`${child.id ?? "none"}-${child.name}-${index}`} node={child} depth={depth + 1} />)}</div>}
    </div>
  );
}

export default function AttemptAnalyticsReport({ report }: { report: Report }) {
  const s = report.summary;
  const comparison = report.comparison;
  const summaryCards: Array<{ label: string; value: number; className: string }> = [
    { label: "Total", value: s.total, className: "bg-mist text-ink" },
    { label: "Answered", value: s.answered, className: "bg-blue-50 text-blue-800" },
    { label: "Correct", value: s.correct, className: "bg-emerald-50 text-emerald-800" },
    { label: "Incorrect", value: s.incorrect, className: "bg-rose-50 text-rose-800" },
    { label: "Skipped", value: s.skipped, className: "bg-amber-50 text-amber-800" },
    { label: "Missed", value: s.missed, className: "bg-orange-50 text-orange-800" },
  ];
  return (
    <div className="space-y-6">
      <section className="border border-line bg-mist p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">{report.attempt.type} · {report.attempt.completed_at ? new Date(report.attempt.completed_at).toLocaleString() : "Date unavailable"}</p>
            <h4 className="mt-1 text-lg font-bold text-ink">{report.attempt.exam_title}</h4>
            {report.attempt.original_exam_question_count > report.attempt.attempt_question_count && (
              <p className="mt-1 text-xs text-amber-800">This attempt included {report.attempt.attempt_question_count} of {report.attempt.original_exam_question_count} exam questions (limited access).</p>
            )}
            {comparison?.is_retake && <p className="mt-1 text-xs font-semibold text-primary">Retake · this is not your first completed attempt.</p>}
          </div>
          <div className="text-right">
            <p className="text-3xl font-bold tabular-nums text-ink">{s.percent.toFixed(1)}%</p>
            <p className="text-xs text-ink-soft">Correct / total</p>
          </div>
        </div>
      </section>

      {!report.historical_metadata_available && (
        <div role="status" className="flex gap-2 border-l-4 border-amber-500 bg-amber-50 p-3 text-sm text-amber-900">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <p>{report.metadata_notice || "Historical question classification is unavailable for this older attempt."}</p>
        </div>
      )}

      <section>
        <h4 className="mb-3 text-sm font-bold text-ink">Attempt result</h4>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {summaryCards.map((card) => (
            <div key={card.label} className={`border border-line p-3 ${card.className}`}>
              <p className="text-[11px] font-semibold uppercase tracking-wide opacity-75">{card.label}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums">{card.value}</p>
            </div>
          ))}
        </div>
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-mist">
          <div className="flex h-full">
            <span className="bg-emerald-500" style={{ width: `${s.total ? (s.correct / s.total) * 100 : 0}%` }} />
            <span className="bg-rose-400" style={{ width: `${s.total ? (s.incorrect / s.total) * 100 : 0}%` }} />
            <span className="bg-amber-400" style={{ width: `${s.total ? (s.skipped / s.total) * 100 : 0}%` }} />
          </div>
        </div>
      </section>

      <section className="grid gap-5 md:grid-cols-2">
        <div className="border border-line bg-white p-4">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><Target className="h-4 w-4 text-primary" /> Time management</h4>
          {report.time_analysis?.available ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-emerald-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-emerald-800">Correct answers</p>
                  <p className="mt-1 text-xl font-bold text-emerald-900">{formatSeconds(report.time_analysis.correct.average_seconds)}</p>
                  <p className="text-[11px] text-emerald-800">{report.time_analysis.correct.timed_questions} timed questions</p>
                </div>
                <div className="bg-rose-50 p-3">
                  <p className="text-[11px] font-semibold uppercase text-rose-800">Incorrect</p>
                  <p className="mt-1 text-xl font-bold text-rose-900">{formatSeconds(report.time_analysis.incorrect.average_seconds)}</p>
                  <p className="text-[11px] text-rose-800">{report.time_analysis.incorrect.timed_questions} timed</p>
                </div>
              </div>
              <p className="mt-2 text-[11px] text-ink-soft">A difference in answering time is a signal to review, not proof that time pressure caused an incorrect answer.</p>
            </>
          ) : (
            <p className="text-sm text-ink-soft">{report.time_analysis?.notice || "Question-level timing is not available for this attempt."}</p>
          )}
          <div className="mt-3 rounded bg-mist p-3">
            <p className="text-xs text-ink-soft">Allocated average time per question</p>
            <p className="mt-1 text-lg font-bold text-ink">{formatSeconds(report.time_analysis?.allocated_seconds_per_question)}</p>
            {report.time_analysis?.allocated_duration_minutes != null && <p className="text-[11px] text-ink-soft">{report.time_analysis.allocated_duration_minutes} minutes for the full exam</p>}
          </div>
          {!!report.time_analysis?.insights?.length && (
            <div className="mt-3 space-y-2">
              {report.time_analysis.insights.map((insight) => (
                <div key={insight.type} className="rounded border border-amber-200 bg-amber-50 p-3">
                  <p className="text-sm font-semibold text-amber-900">{insight.title}</p>
                  <p className="mt-1 text-sm text-amber-900">{insight.message}</p>
                  <p className="mt-1 text-[11px] text-amber-800">{insight.evidence}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="border border-line bg-white p-4">
          <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><Trophy className="h-4 w-4 text-primary" /> Across your exams</h4>
          {report.historical_patterns?.available ? (
            <>
              {report.historical_patterns.previous_average_accuracy != null && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-mist p-3">
                    <p className="text-[11px] font-semibold uppercase text-ink-soft">Previous average</p>
                    <p className="mt-1 text-xl font-bold text-ink">{report.historical_patterns.previous_average_accuracy.toFixed(1)}%</p>
                  </div>
                  <div className="bg-mist p-3">
                    <p className="text-[11px] font-semibold uppercase text-ink-soft">This attempt change</p>
                    <p className={`mt-1 text-xl font-bold ${(report.historical_patterns.accuracy_change_points ?? 0) >= 0 ? "text-emerald-700" : "text-rose-700"}`}>
                      {report.historical_patterns.accuracy_change_points == null ? "—" : `${report.historical_patterns.accuracy_change_points > 0 ? "+" : ""}${report.historical_patterns.accuracy_change_points.toFixed(1)} pts`}
                    </p>
                  </div>
                </div>
              )}
              {report.historical_patterns.timed_questions > 0 && (
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <div className="border border-line p-3">
                    <p className="text-[11px] text-ink-soft">Previous correct time</p>
                    <p className="mt-1 font-semibold text-ink">{formatSeconds(report.historical_patterns.average_correct_answer_seconds)}</p>
                  </div>
                  <div className="border border-line p-3">
                    <p className="text-[11px] text-ink-soft">Previous incorrect time</p>
                    <p className="mt-1 font-semibold text-ink">{formatSeconds(report.historical_patterns.average_incorrect_answer_seconds)}</p>
                  </div>
                </div>
              )}
              <p className="mt-2 text-[11px] text-ink-soft">Compared with up to 30 previous completed attempts ({report.historical_patterns.attempts_with_snapshot_data ?? 0} with saved question snapshots; {report.historical_patterns.timed_questions} questions had recorded timing). Different exams may vary in difficulty and length, so treat this as a broad trend.</p>
              {report.historical_patterns.recurring_weak_areas.length > 0 ? (
                <div className="mt-3 space-y-2">
                  <p className="text-xs font-semibold text-ink">Repeated weak areas</p>
                  {report.historical_patterns.recurring_weak_areas.map((area, index) => (
                    <div key={`${area.dimension}-${area.name}-${index}`} className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-ink">{area.name}</p>
                        <p className="text-[11px] text-ink-soft">{area.dimension.replace("_", " ")} · {area.attempts} exams · {area.answered} answered</p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-rose-700">{area.accuracy}% accuracy</span>
                    </div>
                  ))}
                </div>
              ) : <p className="mt-3 text-sm text-ink-soft">No repeated weak area met the minimum evidence threshold across previous exams.</p>}
            </>
          ) : (
            <p className="text-sm text-ink-soft">{report.historical_patterns?.notice || "Cross-exam comparisons are not available yet."}</p>
          )}
        </div>
      </section>

      {!!report.classification_insights?.length && (
        <section className="border border-line bg-white p-4">
          <h4 className="mb-3 text-sm font-bold text-ink">Areas that need attention</h4>
          <p className="mb-3 text-xs text-ink-soft">These patterns are shown only when at least three answered questions support the signal.</p>
          <div className="space-y-2">
            {report.classification_insights.map((item, index) => (
              <div key={`${item.dimension}-${item.name}-${index}`} className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                  <p className="text-[11px] text-ink-soft">{item.dimension.replace("_", " ")} · {item.incorrect} incorrect of {item.answered} answered</p>
                </div>
                <span className="shrink-0 text-xs font-semibold text-rose-700">{item.accuracy}% accuracy</span>
              </div>
            ))}
          </div>
        </section>
      )}

      <section className="grid gap-5 md:grid-cols-2">
        <div className="border border-line bg-white p-4">
          <h4 className="mb-4 flex items-center gap-2 text-sm font-bold text-ink"><Target className="h-4 w-4 text-primary" /> Bloom level</h4>
          {report.breakdowns.bloom_level.length ? <div className="space-y-4">{report.breakdowns.bloom_level.map((item) => <CountBar key={item.name} item={item} />)}</div> : <p className="text-sm text-ink-soft">No Bloom-level data is available.</p>}
        </div>
        <div className="border border-line bg-white p-4">
          <h4 className="mb-4 flex items-center gap-2 text-sm font-bold text-ink"><Target className="h-4 w-4 text-primary" /> Difficulty</h4>
          {report.breakdowns.difficulty.length ? <div className="space-y-4">{report.breakdowns.difficulty.map((item) => <CountBar key={item.name} item={item} />)}</div> : <p className="text-sm text-ink-soft">No difficulty data is available.</p>}
        </div>
      </section>

      <section className="border border-line bg-white p-4">
        <h4 className="mb-2 text-sm font-bold text-ink">Course and curriculum readiness</h4>
        <p className="mb-2 text-xs text-ink-soft">Readiness is specific to this exam and is calculated from the questions mapped to each course, chapter, topic and subtopic. Skipped questions count in the score rate; at least 3 answered questions are required for a readiness label.</p>
        <p className="mb-3 text-[11px] text-ink-soft">Strong in this exam: 80% or higher · Developing: 60–79.9% · Needs attention: below 60% · Not enough evidence: fewer than 3 answered questions.</p>
        {report.curriculum_tree.length ? <div className="divide-y divide-line">{report.curriculum_tree.map((node, index) => <CurriculumBranch key={`${node.id ?? "none"}-${node.name}-${index}`} node={node} />)}</div> : <p className="text-sm text-ink-soft">No curriculum data is available for this attempt.</p>}
      </section>

      <section className="border border-line bg-white p-4">
        <h4 className="mb-3 text-sm font-bold text-ink">Subtopics to review first</h4>
        {report.most_missed_subtopics.length ? <div className="space-y-2">{report.most_missed_subtopics.slice(0, 8).map((item, index) => (
          <div key={`${item.sub_topic_id ?? "none"}-${item.name}`} className="flex items-center justify-between gap-3 border-b border-line py-2 last:border-0">
            <span className="text-sm text-ink"><span className="mr-2 text-xs text-ink-soft">{index + 1}.</span>{item.name}</span>
            <span className="shrink-0 text-xs font-semibold text-rose-700">{item.missed} missed</span>
          </div>
        ))}</div> : <p className="text-sm text-ink-soft">No missed subtopics in this attempt.</p>}
      </section>

      <section className="border border-line bg-white p-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><BookOpen className="h-4 w-4 text-primary" /> Chapters and short notes</h4>
        {report.chapter_short_notes.length ? <div className="space-y-3">{report.chapter_short_notes.map((chapter) => (
          <div key={chapter.chapter_id} className="border-b border-line pb-3 last:border-0 last:pb-0">
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-semibold text-ink">{chapter.chapter_name}</p>
              <span className="text-xs font-semibold text-rose-700">{chapter.missed_questions} missed</span>
            </div>
            {chapter.short_notes.length ? <ul className="mt-2 space-y-1">{chapter.short_notes.map((note) => <li key={note.id}><Link className="text-sm font-medium text-primary underline underline-offset-2 hover:text-primary-dark" href={`/short-notes/${note.id}`}>{note.title}</Link></li>)}</ul> : <p className="mt-2 text-xs text-ink-soft">No short note available yet</p>}
          </div>
        ))}</div> : <p className="text-sm text-ink-soft">No chapter-level missed questions to recommend notes for.</p>}
      </section>

      <section className="border border-line bg-white p-4">
        <h4 className="mb-3 flex items-center gap-2 text-sm font-bold text-ink"><Trophy className="h-4 w-4 text-primary" /> Student comparison</h4>
        <p className="mb-3 text-xs text-ink-soft">Score band: <strong>{comparison.score_band}</strong></p>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="bg-mist p-3">
            <p className="text-xs font-semibold text-ink-soft">Overall exam cohort</p>
            {comparison.overall.available === false ? <p className="mt-2 text-xs text-ink-soft">{comparison.overall.message}</p> : <>
              <p className="mt-1 text-2xl font-bold text-ink">{comparison.overall.average_percent}%</p>
              <p className="text-xs text-ink-soft">Average · {comparison.overall.students_count} students</p>
              <p className="mt-2 text-xs text-ink">Higher than {comparison.overall.students_scored_higher_than} other students · {comparison.overall.percentile}th percentile</p>
            </>}
          </div>
          <div className="bg-mist p-3">
            <p className="text-xs font-semibold text-ink-soft">Your university</p>
            {comparison.university.available === false ? <p className="mt-2 text-xs text-ink-soft">{comparison.university.message}</p> : <>
              <p className="mt-1 text-2xl font-bold text-ink">{comparison.university.average_percent}%</p>
              <p className="text-xs text-ink-soft">Average · {comparison.university.students_count} students</p>
            </>}
          </div>
        </div>
        <p className="mt-3 text-[11px] text-ink-soft">Comparison uses each other student's first completed attempt. Individual student identities and scores are never shown.</p>
      </section>
    </div>
  );
}
