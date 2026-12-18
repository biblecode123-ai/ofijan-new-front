"use client";

import React from 'react';
import {
  BarChart3, TrendingUp, Target, BookOpen, Brain, Clock, Award, AlertCircle, Activity
} from 'lucide-react';

export interface PerformanceData {
  overview: {
    total_attempts: number;
    total_questions_attempted: number;
    total_correct: number;
    total_incorrect: number;
    overall_accuracy: number;
    average_time_per_question: number;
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

export type PerformanceTabId = 'overview' | 'real_exams' | 'complete_history' | 'courses' | 'topics' | 'cognitive' | 'insights' | 'trends' | 'study';
export type StudyPeriod = '7d' | '30d' | '90d';

export const STUDY_PERIODS: Array<{ value: StudyPeriod; label: string }> = [
  { value: '7d', label: '7D' }, { value: '30d', label: '30D' }, { value: '90d', label: '90D' },
];
export const STUDY_PERIOD_LABELS: Record<StudyPeriod, string> = {
  '7d': 'Last 7 days', '30d': 'Last 30 days', '90d': 'Last 90 days',
};

export const PERFORMANCE_TABS: { id: PerformanceTabId; label: string; icon: typeof BarChart3 }[] = [
  { id: 'overview', label: 'Overview', icon: BarChart3 },
  { id: 'complete_history', label: 'Complete History', icon: BookOpen },
  { id: 'real_exams', label: 'Real Exam Results', icon: Award },
  { id: 'courses', label: 'By Course', icon: BookOpen },
  { id: 'topics', label: 'By Topic', icon: Target },
  { id: 'cognitive', label: 'Cognitive', icon: Brain },
  { id: 'trends', label: 'Trends', icon: TrendingUp },
  { id: 'study', label: 'Study Time', icon: Activity },
  { id: 'insights', label: 'Insights', icon: AlertCircle },
];

export const CARD = 'rounded-2xl border border-line bg-white';

export const masteryPill = (mastery: string) => {
  switch (mastery) {
    case 'mastery': return 'text-emerald-700 bg-emerald-50 border-emerald-200';
    case 'proficient': return 'text-primary bg-primary/8 border-primary/20';
    case 'developing': return 'text-gold-deep bg-gold/12 border-gold/30';
    case 'emerging': return 'text-orange-700 bg-orange-50 border-orange-200';
    case 'insufficient': return 'text-rose-700 bg-rose-50 border-rose-200';
    default: return 'text-ink-soft bg-mist border-line';
  }
};
export const accuracyText = (a: number) => (a >= 80 ? 'text-emerald-600' : a >= 60 ? 'text-gold-deep' : 'text-rose-600');
export const accuracyBar = (a: number) => (a >= 80 ? 'bg-emerald-500' : a >= 60 ? 'bg-gold' : 'bg-rose-500');

export const formatTime = (seconds: number) => {
  if (seconds < 60) return `${seconds}s`;
  if (seconds < 3600) return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  return `${Math.floor(seconds / 3600)}h ${Math.floor((seconds % 3600) / 60)}m`;
};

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
          className="transition-[stroke-dashoffset] duration-700"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold leading-none text-white">{safe}%</span>
        <span className="mt-1 text-[10px] uppercase tracking-[0.12em] text-white/60">Accuracy</span>
      </div>
    </div>
  );
}

export function PanelHeading({ title, hint }: { title: string; hint?: string }) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
      <h3 className="font-display text-lg font-bold tracking-[-0.01em] text-ink sm:text-xl">{title}</h3>
      {hint && <p className="text-xs text-ink-soft">{hint}</p>}
    </div>
  );
}

export function EmptyNote({ children }: { children: React.ReactNode }) {
  return <div className="rounded-xl border border-dashed border-line bg-mist/60 px-5 py-8 text-center text-sm text-ink-soft">{children}</div>;
}

export function ProgressBar({ value, size = 'h-2.5' }: { value: number; size?: string }) {
  return (
    <div className={`w-full bg-mist border border-line/60 rounded-full ${size}`}>
      <div className={`h-full rounded-full ${accuracyBar(value)}`} style={{ width: `${Math.min(Math.max(value, 0), 100)}%` }} />
    </div>
  );
}

export function AccuracyRow({ label, accuracy, detail }: { label: string; accuracy: number; detail?: string }) {
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <span className="font-semibold text-ink">{label}</span>
        <span className={`font-display font-bold ${accuracyText(accuracy)}`}>{accuracy}%</span>
      </div>
      <ProgressBar value={accuracy} />
      {detail && <div className="mt-1.5 text-sm text-ink-soft">{detail}</div>}
    </div>
  );
}
