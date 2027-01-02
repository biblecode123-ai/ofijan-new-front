"use client";

import React from 'react';
import {
  BarChart3, TrendingUp, Target, BookOpen, Brain, AlertCircle, Activity
} from 'lucide-react';
import { masteryLabel } from '@shared/lib/performanceSummary';

export interface PerformanceData {
  overview: {
    total_attempts: number;
    total_questions_attempted: number;
    total_correct: number;
    total_incorrect: number;
    total_skipped?: number;
    overall_accuracy: number;
    average_time_per_question: number;
    average_time_per_question_source?: 'measured' | 'estimated' | 'unavailable';
    total_study_time_seconds: number;
    mastery: string;
  };
  by_course: Record<string, { total: number; correct: number; accuracy: number; mastery: string; avg_time_seconds?: number }>;
  by_topic: Array<{ course: string; topic: string; total: number; correct: number; accuracy: number; mastery: string }>;
  by_bloom_level: Record<string, { total: number; correct: number; accuracy: number }>;
  by_difficulty: Record<string, { total: number; correct: number; accuracy: number }>;
  insights: { weak_courses: any[]; strong_courses: any[]; weak_topics: any[]; strong_topics: any[] };
  recent_activity: Array<{ date: string; exam_title: string; category: string; score: number; correct: number; total: number }>;
  recommendations: Array<{ type: string; priority: string; message: string; metric: number; target: string; target_name: string }>;
}

export type PerformanceTabId = 'overview' | 'courses' | 'topics' | 'difficulty' | 'bloom' | 'coverage' | 'insights' | 'trends' | 'study';
export type StudyPeriod = '7d' | '30d' | '90d';

export const STUDY_PERIODS: Array<{ value: StudyPeriod; label: string }> = [
  { value: '7d', label: '7 days' }, { value: '30d', label: '30 days' }, { value: '90d', label: '90 days' },
];
export const STUDY_PERIOD_LABELS: Record<StudyPeriod, string> = {
  '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days',
};

export const PERFORMANCE_TABS: { id: PerformanceTabId; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'courses', label: 'Course performance', icon: BookOpen },
  { id: 'topics', label: 'Topic performance', icon: Target },
  { id: 'difficulty', label: 'Difficulty', icon: Target },
  { id: 'bloom', label: 'Bloom skills', icon: Brain },
  { id: 'coverage', label: 'Practice coverage', icon: Target },
  { id: 'trends', label: 'Trends', icon: TrendingUp },
  { id: 'study', label: 'Study time', icon: Activity },
  { id: 'insights', label: 'What to work on', icon: AlertCircle },
];

/** A plain white panel with a hairline border, square like the Quiz Hub. */
export const CARD = 'border border-line bg-white';
/** A list whose rows are separated by hairlines. */
export const LEDGER = 'border-y border-line bg-white sm:border-x';
export const LEDGER_ROW = 'border-b border-line last:border-b-0';

export const masteryPill = (mastery: string) => {
  switch (mastery) {
    case 'mastery': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'proficient': return 'text-primary bg-accent border-primary/20';
    case 'developing': return 'text-gold-deep bg-gold/12 border-gold/30';
    case 'emerging': return 'text-orange-700 bg-orange-50 border-orange-200';
    case 'insufficient': return 'text-rose-700 bg-rose-50 border-rose-200';
    default: return 'text-ink-soft bg-mist border-line';
  }
};
const masteryDot = (mastery: string) => {
  switch (mastery) {
    case 'mastery': return 'bg-emerald-500';
    case 'proficient': return 'bg-primary';
    case 'developing': return 'bg-gold';
    case 'emerging': return 'bg-orange-500';
    case 'insufficient': return 'bg-rose-500';
    default: return 'bg-ink-soft/40';
  }
};
export const accuracyText = (a: number) => (a >= 80 ? 'text-emerald-700' : a >= 60 ? 'text-gold-deep' : 'text-rose-600');
export const accuracyBar = (a: number) => (a >= 80 ? 'bg-emerald-500' : a >= 60 ? 'bg-gold' : 'bg-rose-500');

export const formatTime = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
};

export const formatCount = (n: number) => (Number(n) || 0).toLocaleString('en-US');

/** The mastery level as a coloured dot and a word, with no box around it. */
export function MasteryTag({ mastery, className = '' }: { mastery: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-medium text-ink-soft ${className}`}>
      <span aria-hidden="true" className={`h-2 w-2 rounded-full ${masteryDot(mastery)}`} />
      {masteryLabel(mastery)}
    </span>
  );
}

/** Kept for other pages that may still draw the old ring. */
export function AccuracyRing({ value }: { value: number }) {
  const safe = Math.max(0, Math.min(100, Number(value) || 0));
  const radius = 34;
  const circumference = 2 * Math.PI * radius;
  return (
    <div className="relative h-24 w-24 shrink-0">
      <svg viewBox="0 0 80 80" className="h-24 w-24 -rotate-90" aria-hidden="true">
        <circle cx="40" cy="40" r={radius} fill="none" stroke="rgba(255,255,255,0.14)" strokeWidth="7" />
        <circle
          cx="40" cy="40" r={radius} fill="none" stroke="#f0b429" strokeWidth="7" strokeLinecap="round"
          strokeDasharray={circumference} strokeDashoffset={circumference - (safe / 100) * circumference}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold leading-none text-white">{safe}%</span>
        <span className="mt-1 text-[10px] text-white/60">Accuracy</span>
      </div>
    </div>
  );
}

export function PanelHeading({ title, hint, as: Tag = 'h3' }: { title: string; hint?: string; as?: 'h2' | 'h3' }) {
  return (
    <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
      <Tag className="font-display text-2xl font-bold tracking-tight text-ink">{title}</Tag>
      {hint && <p className="text-sm text-ink-soft">{hint}</p>}
    </div>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <div className="border border-dashed border-line bg-white px-5 py-8 text-sm leading-relaxed text-ink-soft">{children}</div>;
}

export function ProgressBar({ value, size = 'h-1.5' }: { value: number; size?: string }) {
  return (
    <div className={`w-full overflow-hidden rounded-full bg-line ${size}`}>
      <div className={`h-full rounded-full ${accuracyBar(value)}`} style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }} />
    </div>
  );
}

/** A label, its accuracy as a figure, a thin bar and an optional detail line. */
export function AccuracyRow({ label, accuracy, detail }: { label: string; accuracy: number; detail?: string }) {
  return (
    <div>
      <div className="mb-2 flex items-baseline justify-between gap-3">
        <span className="font-semibold text-ink">{label}</span>
        <span className={`font-display text-lg font-bold tabular-nums ${accuracyText(accuracy)}`}>{accuracy}%</span>
      </div>
      <ProgressBar value={accuracy} />
      {detail && <div className="mt-1.5 text-sm text-ink-soft">{detail}</div>}
    </div>
  );
}

/** A loading line in the page's voice, used while a tab fetches its data. */
export function PanelLoading({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex items-center gap-3 py-10 text-sm text-ink-soft" role="status">
      <span aria-hidden="true" className="h-4 w-4 rounded-full border-2 border-primary border-t-transparent motion-safe:animate-spin" />
      {children}
    </div>
  );
}


const BLOOM_ORDER = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

export function BloomAnalysisTab({ data }: { data: PerformanceData['by_bloom_level'] }) {
  const rows = Object.entries(data || {}).map(([level, stats]) => ({
    level,
    // The insights API's canonical fields are answered/mastery. Accept the
    // older total/accuracy aliases too while older cached responses expire.
    total: Math.max(0, Number(stats.total ?? (stats as any).answered) || 0),
    correct: Math.max(0, Number(stats.correct) || 0),
    accuracy: Math.max(0, Math.min(100, Number(stats.accuracy ?? (stats as any).mastery) || 0)),
  })).sort((a, b) => {
    const ai = BLOOM_ORDER.indexOf(a.level);
    const bi = BLOOM_ORDER.indexOf(b.level);
    return (ai < 0 ? 99 : ai) - (bi < 0 ? 99 : bi);
  });

  if (!rows.length) {
    return <EmptyNote>No Bloom-level results are available yet. Complete practice questions with Bloom tags to see your cognitive-skill profile.</EmptyNote>;
  }

  const eligible = rows.filter((row) => row.total >= 5 && BLOOM_ORDER.includes(row.level));
  const weakest = eligible.length ? [...eligible].sort((a, b) => a.accuracy - b.accuracy)[0] : null;
  const strongest = eligible.length ? [...eligible].sort((a, b) => b.accuracy - a.accuracy)[0] : null;

  return (
    <section className="space-y-6">
      <div>
        <PanelHeading title="Performance by Bloom level" hint="Based on your recorded answers" />
        <p className="mb-5 max-w-3xl text-sm leading-relaxed text-ink-soft">
          Bloom levels describe the thinking skill tested by a question, from remembering facts to creating new solutions.
          Compare your accuracy across levels to identify which kinds of thinking need more practice.
        </p>
        {strongest && weakest && strongest.level !== weakest.level && (
          <div className="mb-5 grid gap-3 sm:grid-cols-2">
            <div className="border border-line bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Strongest level</p>
              <p className="mt-1 text-lg font-bold text-ink">{strongest.level}</p>
              <p className="text-sm text-ink-soft">{strongest.accuracy}% accuracy · {formatCount(strongest.total)} questions</p>
            </div>
            <div className="border border-line bg-white p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Needs attention</p>
              <p className="mt-1 text-lg font-bold text-ink">{weakest.level}</p>
              <p className="text-sm text-ink-soft">{weakest.accuracy}% accuracy · {formatCount(weakest.total)} questions</p>
            </div>
          </div>
        )}
      </div>
      <div className="space-y-5 border-y border-line bg-white px-4 py-5 sm:border-x sm:px-5">
        {rows.map((row) => (
          <div key={row.level}>
            <div className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <span className="font-semibold text-ink">{row.level}</span>
                <span className="ml-2 text-xs text-ink-soft">{formatCount(row.total)} recorded answers</span>
              </div>
              <span className={`font-display text-lg font-bold tabular-nums ${accuracyText(row.accuracy)}`}>{row.accuracy}%</span>
            </div>
            <ProgressBar value={row.accuracy} />
            {row.total < 5 && <p className="mt-1 text-xs text-ink-soft">Not enough questions for a reliable insight (minimum 5).</p>}
          </div>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-ink-soft">
        Unclassified questions are shown separately when their Bloom tag is missing. Accuracy here reflects recorded answers; unanswered questions are included in the weekly report once its question-level tracking is available.
      </p>
    </section>
  );
}
