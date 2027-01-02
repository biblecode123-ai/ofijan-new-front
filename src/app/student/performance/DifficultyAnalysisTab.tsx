"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, RefreshCw, Target, Loader2 } from 'lucide-react';
import { insightsApi } from '@shared/lib/insightsApi';
import { PanelHeading, formatCount } from './performanceParts';

type Level = 'Easy' | 'Medium' | 'Difficult';
type Stats = { answered: number; correct: number; accuracy: number | null; practice_balance_percentage?: number | null };
type Report = {
  summary: Record<Level, Stats>;
  practice_balance: Array<{ level: Level; answered: number; percentage: number | null }>;
  by_course: Array<{ course_id: number; course_name: string; levels: Record<Level, Stats> }>;
  monthly_trend: Array<{ month: string; levels: Record<Level, Stats> }>;
  easy_missed: { count: number; question_ids: number[] };
  difficult_solved: { count: number; question_ids: number[] };
  not_rated_answered: number;
  rated_answered: number;
  next_step: { level: Level; reason: string; question_ids: number[] };
  minimum_answers_for_accuracy: number;
};

const LEVELS: Level[] = ['Easy', 'Medium', 'Difficult'];

function accuracyText(stats?: Stats) {
  if (!stats) return '0 of 0 correct';
  return stats.accuracy === null || stats.accuracy === undefined
    ? `${formatCount(stats.correct)} of ${formatCount(stats.answered)} correct`
    : `${stats.accuracy}%`;
}

function percent(value: number | null | undefined) {
  return value === null || value === undefined ? 0 : Math.max(0, Math.min(100, value));
}

export default function DifficultyAnalysisTab() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courseId, setCourseId] = useState('all');
  const [startingPractice, setStartingPractice] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const router = useRouter();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await insightsApi.difficulty();
      const payload = response?.data?.student ?? response?.student ?? response?.data;
      if (!payload?.summary) throw new Error(response?.message || 'Difficulty insights are unavailable.');
      setReport(payload as Report);
    } catch (err: any) {
      setError(err?.message || 'Difficulty insights could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const selectedCourse = useMemo(
    () => courseId === 'all' ? null : report?.by_course.find((course) => String(course.course_id) === courseId) ?? null,
    [courseId, report]
  );

  const startPractice = async (level: Level, questionIds: number[]) => {
    if (startingPractice || questionIds.length === 0) return;
    setStartingPractice(true);
    setPracticeError(null);
    try {
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please sign in again to start practice.');
      const response = await fetch('/api/practice/custom', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ level, questionIds }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.success || !payload?.sessionId) {
        throw new Error(payload?.message || 'Could not prepare your practice set.');
      }
      router.push(`/practice/custom?session=${encodeURIComponent(payload.sessionId)}`);
    } catch (err: any) {
      setPracticeError(err?.message || 'Could not start practice. Please try again.');
    } finally {
      setStartingPractice(false);
    }
  };

  if (loading) {
    return <section className="border border-line bg-white p-5 sm:p-6" aria-busy="true"><PanelHeading title="Question difficulty" hint="Calculating from your answered questions" /><p className="text-sm text-ink-soft" role="status">Loading your difficulty insights…</p><div className="mt-4 h-2 animate-pulse bg-mist" /></section>;
  }

  if (error || !report) {
    return <section className="border border-line bg-white p-5 sm:p-6"><PanelHeading title="Question difficulty" hint="Your personal results" /><div className="flex flex-wrap items-center gap-3 text-sm text-rose-700" role="alert"><AlertCircle size={17}/>{error || 'No difficulty data available.'}<button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 font-semibold underline"><RefreshCw size={14}/> Try again</button></div></section>;
  }

  const ratedAnswered = report.rated_answered || 0;
  const hasAnswers = ratedAnswered + (report.not_rated_answered || 0) > 0;

  return (
    <div className="space-y-7" data-testid="empirical-difficulty-analysis">
      <section>
        <PanelHeading title="Your question difficulty" hint="Question levels are calculated from students' first attempts. Your results use your latest answer to each question." />
        {!hasAnswers ? (
          <div className="border border-line bg-white p-5 text-sm text-ink-soft">You have not answered any questions with a rated difficulty yet. Keep practising and your results will appear here.</div>
        ) : (
          <>
            <div className="overflow-x-auto border border-line bg-white">
              <table className="w-full min-w-[540px] text-left text-sm">
                <thead className="bg-mist text-xs uppercase tracking-wide text-ink-soft"><tr><th className="px-4 py-3">Difficulty</th><th className="px-4 py-3">Answered (unique)</th><th className="px-4 py-3">Correct</th><th className="px-4 py-3">Accuracy</th></tr></thead>
                <tbody>
                  {LEVELS.map((level) => {
                    const stats = report.summary[level];
                    return <tr key={level} className="border-t border-line"><th className="px-4 py-3 font-semibold text-ink">{level}</th><td className="px-4 py-3 tabular-nums">{formatCount(stats.answered)}</td><td className="px-4 py-3 tabular-nums">{formatCount(stats.correct)} of {formatCount(stats.answered)}</td><td className="px-4 py-3 font-semibold tabular-nums">{accuracyText(stats)}</td></tr>;
                  })}
                </tbody>
              </table>
            </div>
            <p className="mt-2 text-xs text-ink-soft">{formatCount(report.not_rated_answered)} answered question{report.not_rated_answered === 1 ? '' : 's'} left out because fewer than 30 students have a first attempt.</p>
          </>
        )}
      </section>

      <section className="border border-line bg-white p-4 sm:p-5">
        <PanelHeading title="Practice balance" hint="Share of your rated answered questions at each difficulty." />
        <div className="space-y-4">
          {report.practice_balance.map((item) => (
            <div key={item.level}>
              <div className="mb-1 flex justify-between gap-3 text-sm"><span className="font-semibold text-ink">{item.level}</span><span className="tabular-nums text-ink-soft">{item.percentage === null ? '—' : `${item.percentage}%`} · {formatCount(item.answered)} questions</span></div>
              <div className="h-2.5 overflow-hidden bg-mist"><div className="h-full bg-primary" style={{ width: `${percent(item.percentage)}%` }}/></div>
            </div>
          ))}
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2">
        <article className="border border-line bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Easy questions missed</p><p className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">{formatCount(report.easy_missed.count)}</p><p className="mt-1 text-sm text-ink-soft">Questions you can revisit to secure easy marks.</p>{report.easy_missed.question_ids.length > 0 && <button type="button" disabled={startingPractice} onClick={() => void startPractice('Easy', report.easy_missed.question_ids)} className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">{startingPractice && <Loader2 size={15} className="animate-spin"/>}Retry easy questions</button>}</article>
        <article className="border border-line bg-white p-4"><p className="text-xs font-semibold uppercase tracking-wide text-ink-soft">Difficult questions solved</p><p className="mt-2 font-display text-3xl font-bold tabular-nums text-ink">{formatCount(report.difficult_solved.count)}</p><p className="mt-1 text-sm text-ink-soft">Difficult questions you answered correctly. Keep it up.</p></article>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div><PanelHeading title="Accuracy by course" hint="Accuracy appears after at least 10 answered questions at that level." /></div>
          <label className="flex items-center gap-2 text-sm text-ink-soft">Course
            <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="max-w-[220px] rounded border border-line bg-white px-3 py-2 text-sm text-ink">
              <option value="all">All courses</option>
              {report.by_course.map((course) => <option key={course.course_id} value={course.course_id}>{course.course_name}</option>)}
            </select>
          </label>
        </div>
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="bg-mist text-xs uppercase tracking-wide text-ink-soft"><tr><th className="px-4 py-3">Course</th>{LEVELS.map((level) => <th key={level} className="px-4 py-3">{level}</th>)}</tr></thead>
            <tbody>
              {(selectedCourse ? [selectedCourse] : report.by_course).map((course) => <tr key={course.course_id} className="border-t border-line"><th className="max-w-[220px] px-4 py-3 font-semibold text-ink">{course.course_name}</th>{LEVELS.map((level) => <td key={level} className="px-4 py-3 tabular-nums">{accuracyText(course.levels[level])}</td>)}</tr>)}
              {report.by_course.length === 0 && <tr><td colSpan={4} className="px-4 py-6 text-center text-ink-soft">No course-level answers are available yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="border border-line bg-white p-4 sm:p-5">
        <PanelHeading title="Monthly accuracy trend" hint="Your latest answer for each question is grouped by the month it was answered." />
        {report.monthly_trend.length === 0 ? <p className="text-sm text-ink-soft">Monthly trends will appear after you answer rated questions.</p> : (
          <div className="space-y-5">
            {report.monthly_trend.map((month) => <div key={month.month}>
              <h3 className="mb-2 text-sm font-semibold text-ink">{month.month}</h3>
              <div className="grid gap-3 sm:grid-cols-3">{LEVELS.map((level) => <div key={level} className="min-w-0"><div className="flex justify-between gap-2 text-xs"><span className="text-ink-soft">{level}</span><span className="font-semibold tabular-nums text-ink">{accuracyText(month.levels[level])}</span></div><div className="mt-1 h-2 overflow-hidden bg-mist"><div className="h-full bg-primary" style={{ width: `${percent(month.levels[level].accuracy)}%` }}/></div></div>)}</div>
            </div>)}
          </div>
        )}
      </section>

      <section className="border border-line bg-mist p-4 sm:p-5" data-testid="difficulty-next-step">
        <h3 className="flex items-center gap-2 font-semibold text-ink"><Target size={17}/> Your next step</h3>
        <p className="mt-2 text-sm text-ink-soft">{report.next_step.reason}</p>
        <p className="mt-1 text-sm font-semibold text-ink">Focus: {report.next_step.level} questions</p>
        {report.next_step.question_ids.length > 0 ? <button type="button" disabled={startingPractice} onClick={() => void startPractice(report.next_step.level, report.next_step.question_ids)} className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">{startingPractice && <Loader2 size={15} className="animate-spin"/>}Practice {report.next_step.level.toLowerCase()} questions</button> : <p className="mt-3 text-xs text-ink-soft">Answer more {report.next_step.level.toLowerCase()} questions to build a targeted practice set.</p>}
        {practiceError && <p className="text-sm text-rose-700" role="alert">{practiceError}</p>}
      </section>
    </div>
  );
}
