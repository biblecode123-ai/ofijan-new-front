"use client";

import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle, Loader2, RefreshCw, Target } from 'lucide-react';
import { insightsApi } from '@shared/lib/insightsApi';
import { PanelHeading, formatCount } from './performanceParts';

const LEVELS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'] as const;
type Level = typeof LEVELS[number];
type CourseStats = { course_id: number | null; course_name: string; answered: number; correct: number; accuracy: number };
type LevelStats = {
  available: number; answered: number; correct: number; accuracy: number | null;
  status: string; enough_data: boolean; practice_balance: number;
  latest_answer_at: string | null; latest_answer_correct: boolean | null;
  by_course: CourseStats[]; missed_question_ids: number[];
};
type Report = {
  levels: Record<Level, LevelStats>;
  monthly_trend: Array<Record<string, number | string | null>>;
  unassigned_available: number;
  unassigned_note: string | null;
  minimum_answers_for_status: number;
};

const STUDY_TIPS: Record<Level, string> = {
  Remember: 'Use flashcards and short self-tests. Try recalling facts before looking at the answer.',
  Understand: 'Explain each idea in your own words, as if teaching a classmate.',
  Apply: 'Study one worked problem, then solve a similar problem independently.',
  Analyze: 'Compare related concepts and practise breaking down real cases into parts.',
  Evaluate: 'Justify your choices and explain why alternative answers are less suitable.',
  Create: 'Use what you know to design a solution, outline, plan, or original example.',
};

function dateLabel(value: string | null) {
  if (!value) return 'No answer yet';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? 'Recorded' : date.toLocaleDateString();
}

function accuracyLabel(stats: { answered: number; correct: number; accuracy?: number | null; enough_data?: boolean }) {
  return stats.enough_data && stats.accuracy !== null && stats.accuracy !== undefined
    ? `${stats.accuracy}%`
    : `${formatCount(stats.correct)} of ${formatCount(stats.answered)} correct · Not enough data`;
}

export default function BloomAnalysisTab() {
  const [report, setReport] = useState<Report | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [courseId, setCourseId] = useState('all');
  const [startingLevel, setStartingLevel] = useState<Level | null>(null);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const router = useRouter();

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const response: any = await insightsApi.bloom();
      const payload = response?.data?.levels ? response.data : response?.levels ? response : null;
      if (!payload?.levels) throw new Error(response?.message || 'Bloom skills insights are unavailable.');
      setReport(payload as Report);
    } catch (err: any) {
      setError(err?.message || 'Bloom skills could not be loaded.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { void load(); }, []);

  const courses = useMemo(() => {
    const map = new Map<string, string>();
    LEVELS.forEach((level) => (report?.levels?.[level]?.by_course || []).forEach((course) => {
      if (course.course_id !== null) map.set(String(course.course_id), course.course_name);
    }));
    return Array.from(map.entries()).map(([id, name]) => ({ id, name })).sort((a, b) => a.name.localeCompare(b.name));
  }, [report]);

  const startRetry = async (level: Level, ids: number[]) => {
    if (!ids.length || startingLevel) return;
    setStartingLevel(level);
    setPracticeError(null);
    try {
      const verified: any = await insightsApi.bloomPractice(level, ids);
      const questions = verified?.data?.questions ?? verified?.questions ?? [];
      if (!Array.isArray(questions) || questions.length === 0) {
        throw new Error('There are no eligible missed questions to retry at this level.');
      }
      const token = localStorage.getItem('token');
      if (!token) throw new Error('Please sign in again to start practice.');
      const response = await fetch('/api/practice/custom', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ level, questionIds: questions.map((question: any) => question.id) }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok || !payload?.success || !payload?.sessionId) {
        throw new Error(payload?.message || 'Could not prepare your practice set.');
      }
      router.push(`/practice/custom?session=${encodeURIComponent(payload.sessionId)}`);
    } catch (err: any) {
      setPracticeError(err?.message || 'Could not start practice. Please try again.');
    } finally {
      setStartingLevel(null);
    }
  };

  if (loading) return <section className="border border-line bg-white p-5 sm:p-6" aria-busy="true"><PanelHeading title="Your Bloom skills" hint="Based on your latest answer to each question" /><p className="text-sm text-ink-soft" role="status">Loading your Bloom skills…</p><div className="mt-4 h-2 animate-pulse bg-mist" /></section>;

  if (error || !report) return <section className="border border-line bg-white p-5 sm:p-6"><PanelHeading title="Your Bloom skills" hint="Your personal results" /><div className="flex flex-wrap items-center gap-3 text-sm text-rose-700" role="alert"><AlertCircle size={17}/>{error || 'No Bloom report available.'}<button type="button" onClick={() => void load()} className="inline-flex items-center gap-1 font-semibold underline"><RefreshCw size={14}/> Try again</button></div></section>;

  const selectedCourse = courseId === 'all' ? null : Number(courseId);
  const hasAnswers = LEVELS.some((level) => report.levels[level]?.answered > 0);

  return (
    <div className="space-y-7" data-testid="bloom-skills-analysis">
      <section>
        <PanelHeading title="Your Bloom skills" hint="Six thinking skills · your latest answer to each unique question" />
        {!hasAnswers && <div className="mb-4 border border-line bg-white p-4 text-sm text-ink-soft">You have not answered any questions with a Bloom level yet. Your results will appear here as you practise.</div>}
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[680px] text-left text-sm">
            <thead className="bg-mist text-xs uppercase tracking-wide text-ink-soft"><tr><th className="px-3 py-3">Thinking skill</th><th className="px-3 py-3">Available</th><th className="px-3 py-3">Answered (unique)</th><th className="px-3 py-3">Correct</th><th className="px-3 py-3">Accuracy / status</th><th className="px-3 py-3">Latest answer</th></tr></thead>
            <tbody>{LEVELS.map((level) => {
              const stats = report.levels[level];
              const noQuestions = stats.available === 0;
              return <tr key={level} className="border-t border-line align-top">
                <th className="px-3 py-3 font-semibold text-ink">{level}</th>
                <td className="px-3 py-3 tabular-nums">{formatCount(stats.available)}</td>
                <td className="px-3 py-3 tabular-nums">{formatCount(stats.answered)}</td>
                <td className="px-3 py-3 tabular-nums">{formatCount(stats.correct)} of {formatCount(stats.answered)}</td>
                <td className="px-3 py-3"><span className="font-semibold">{noQuestions ? 'No questions yet' : stats.enough_data ? `${stats.accuracy}% · ${stats.status}` : `${stats.correct} of ${stats.answered} correct · Not enough data`}</span></td>
                <td className="px-3 py-3 text-ink-soft">{stats.latest_answer_at ? <>{dateLabel(stats.latest_answer_at)} · {stats.latest_answer_correct ? 'Correct' : 'Incorrect'}</> : 'No answer yet'}</td>
              </tr>;
            })}</tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-ink-soft">Accuracy status is shown after 10 unique answered questions: Needs work below 50%, Fair from 50% to 69%, and Good at 70% or higher.</p>
        {report.unassigned_note && <p className="mt-2 text-xs text-ink-soft">{report.unassigned_note} They are excluded from Bloom performance calculations.</p>}
      </section>

      <section className="border border-line bg-white p-4 sm:p-5">
        <PanelHeading title="Practice balance" hint="How your answered, Bloom-tagged questions are distributed across thinking skills." />
        <div className="space-y-4">{LEVELS.map((level) => {
          const stats = report.levels[level];
          return <div key={level}>
            <div className="mb-1 flex justify-between gap-3 text-sm"><span className="font-semibold text-ink">{level}</span><span className="tabular-nums text-ink-soft">{stats.practice_balance}% · {formatCount(stats.answered)} questions</span></div>
            <div className="h-2.5 overflow-hidden bg-mist"><div className="h-full bg-primary" style={{ width: `${Math.max(0, Math.min(100, stats.practice_balance))}%` }}/></div>
          </div>;
        })}</div>
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <PanelHeading title="Accuracy by course and thinking skill" hint="The course filter changes the course results below." />
          <label className="flex items-center gap-2 text-sm text-ink-soft">Course
            <select value={courseId} onChange={(event) => setCourseId(event.target.value)} className="max-w-[230px] rounded border border-line bg-white px-3 py-2 text-sm text-ink"><option value="all">All courses</option>{courses.map((course) => <option key={course.id} value={course.id}>{course.name}</option>)}</select>
          </label>
        </div>
        <div className="overflow-x-auto border border-line bg-white">
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="bg-mist text-xs uppercase tracking-wide text-ink-soft"><tr><th className="px-3 py-3">Course</th>{LEVELS.map((level) => <th key={level} className="px-3 py-3">{level}</th>)}</tr></thead>
            <tbody>{courses.filter((course) => !selectedCourse || Number(course.id) === selectedCourse).map((course) => <tr key={course.id} className="border-t border-line"><th className="px-3 py-3 font-semibold text-ink">{course.name}</th>{LEVELS.map((level) => {
              const stats = report.levels[level].by_course.find((item) => String(item.course_id) === course.id);
              return <td key={level} className="px-3 py-3 tabular-nums">{!stats ? '—' : stats.answered < 10 ? `${stats.correct} of ${stats.answered} correct · Not enough data` : `${stats.accuracy}% · ${stats.correct}/${stats.answered}`}</td>;
            })}</tr>)}
              {courses.length === 0 && <tr><td colSpan={7} className="px-4 py-6 text-center text-ink-soft">Course-level results will appear after you answer Bloom-tagged questions.</td></tr>}
            </tbody>
          </table>
        </div>
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {LEVELS.map((level) => {
          const stats = report.levels[level];
          return <article key={level} className="flex min-w-0 flex-col border border-line bg-white p-4">
            <h3 className="font-semibold text-ink">{level}</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-ink-soft">{STUDY_TIPS[level]}</p>
            <p className="mt-3 text-xs text-ink-soft">{formatCount(stats.missed_question_ids.length)} missed questions available to retry</p>
            {stats.missed_question_ids.length > 0 && <button type="button" disabled={!!startingLevel} onClick={() => void startRetry(level, stats.missed_question_ids)} className="mt-3 inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary-dark disabled:opacity-60">{startingLevel === level && <Loader2 size={15} className="animate-spin"/>}Retry {level.toLowerCase()} questions</button>}
          </article>;
        })}
      </section>
      {practiceError && <p className="text-sm text-rose-700" role="alert">{practiceError}</p>}

      <section className="border border-line bg-white p-4 sm:p-5">
        <PanelHeading title="Monthly accuracy trend" hint="Latest unique answers grouped by the month they were submitted." />
        {report.monthly_trend.length === 0 ? <p className="text-sm text-ink-soft">Monthly trends will appear after you answer Bloom-tagged questions.</p> : <div className="space-y-4">
          {report.monthly_trend.map((month) => <div key={String(month.month)}>
            <h3 className="mb-2 text-sm font-semibold text-ink">{String(month.month)}</h3>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{LEVELS.map((level) => {
              const value = month[level] as number | null;
              return <div key={level}><div className="flex justify-between gap-2 text-xs"><span className="text-ink-soft">{level}</span><span className="font-semibold tabular-nums text-ink">{value === null ? 'No answers' : `${value}%`}</span></div><div className="mt-1 h-2 overflow-hidden bg-mist"><div className="h-full bg-primary" style={{ width: `${value === null ? 0 : Math.max(0, Math.min(100, value))}%` }}/></div></div>;
            })}</div>
          </div>)}
        </div>}
      </section>

      <section className="border border-line bg-mist p-4 sm:p-5">
        <h3 className="flex items-center gap-2 font-semibold text-ink"><Target size={17}/> How to use this report</h3>
        <p className="mt-2 text-sm text-ink-soft">Available is the number of eligible questions in your department. Answered is the number of different questions you have answered; repeated attempts count once, using your latest answer. Only questions with one of the six Bloom levels are included in these insights.</p>
      </section>
    </div>
  );
}
