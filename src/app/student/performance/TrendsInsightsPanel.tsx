"use client";

import React, { useState } from 'react';
import {
  LEDGER, LEDGER_ROW, PanelHeading, PanelLoading, EmptyNote, ProgressBar, accuracyText, accuracyBar,
  type PerformanceData, type PerformanceTabId
} from './performanceParts';
import { normalizeCoursePerformance, normalizeTopicPerformance, topicsForCourse, type CoursePerformanceRow, type TopicPerformanceRow } from '@shared/lib/performanceInsights';

export function TrendsPanel({ trendsData, error, onRetry }: { trendsData: any; error: string | null; onRetry: () => void }) {
  if (!trendsData && error) {
    return <div className="border border-line bg-white p-5 text-sm" role="alert"><p className="text-rose-700">{error}</p><button type="button" onClick={onRetry} className="mt-3 font-semibold text-primary underline underline-offset-4">Try again</button></div>;
  }
  if (!trendsData) return <PanelLoading>Loading your trends…</PanelLoading>;

  const monthly = Array.isArray(trendsData.trends) ? trendsData.trends : [];
  const weekly = Array.isArray(trendsData.weekly_trends) ? trendsData.weekly_trends : [];
  const hasTrendHistory = monthly.length > 0 || weekly.length > 0;
  if (!hasTrendHistory) {
    return <EmptyNote>There is not enough practice history to calculate trends yet. Complete and submit practice exams to build a useful progress history.</EmptyNote>;
  }

  const summary = trendsData.summary ?? {};
  const change = Number(summary.overall_change);
  const hasChange = Number.isFinite(change);
  const activeWeeks = weekly.filter((week: any) => Number(week.total_attempts) > 0).length;
  const figures = [
    { value: Number(summary.total_months) || 0, label: 'Months with practice' },
    { value: Number(summary.current_streak) || 0, label: 'Current monthly streak' },
    { value: activeWeeks, label: 'Weeks with exams' },
  ];

  const subjectEntries = Object.entries(trendsData.subject_trends ?? {})
    .map(([subject, raw]: [string, any]) => ({ subject, data: raw ?? {} }))
    .filter(({ subject }) => !/^(unknown|unmapped|unclassified)( subject)?$/i.test(subject.trim()))
    .sort((a, b) => Number(b.data.accuracy ?? 0) - Number(a.data.accuracy ?? 0));
  const unclassifiedEntries = Object.entries(trendsData.subject_trends ?? {})
    .filter(([subject]) => /^(unknown|unmapped|unclassified)( subject)?$/i.test(subject.trim()))
    .map(([, raw]: [string, any]) => raw ?? {});
  const unclassifiedTotal = unclassifiedEntries.reduce((sum: number, item: any) => sum + (Number(item.total) || 0), 0);
  const unclassifiedCorrect = unclassifiedEntries.reduce((sum: number, item: any) => sum + (Number(item.correct) || 0), 0);
  const unclassifiedAccuracy = unclassifiedTotal > 0 ? Math.round((unclassifiedCorrect / unclassifiedTotal) * 1000) / 10 : null;
  const subjectsWithEvidence = subjectEntries.filter(({ data }: { data: any }) => Number(data.total) >= 5);
  const strongestSubject = [...subjectsWithEvidence].sort((a, b) => Number(b.data.accuracy ?? 0) - Number(a.data.accuracy ?? 0))[0];
  const focusSubject = [...subjectsWithEvidence].sort((a, b) => Number(a.data.accuracy ?? 0) - Number(b.data.accuracy ?? 0))[0];
  const latestActiveWeek = [...weekly].reverse().find((week: any) => Number(week.total_attempts) > 0);
  const insightItems: string[] = [];
  if (hasChange) insightItems.push(change > 0
    ? `Your overall accuracy improved by ${change.toFixed(1)} percentage points compared with the previous period.`
    : change < 0
      ? `Your overall accuracy fell by ${Math.abs(change).toFixed(1)} percentage points. Review recent incorrect answers and revisit the topics you missed.`
      : 'Your overall accuracy stayed the same as the previous period.');
  if (strongestSubject) insightItems.push(`${strongestSubject.subject} is your strongest subject in this trend period, with ${Number(strongestSubject.data.accuracy).toFixed(1)}% accuracy across ${Number(strongestSubject.data.total)} answered questions.`);
  if (focusSubject && focusSubject.subject !== strongestSubject?.subject) insightItems.push(`${focusSubject.subject} is the subject to focus on next, with ${Number(focusSubject.data.accuracy).toFixed(1)}% accuracy across ${Number(focusSubject.data.total)} answered questions.`);
  if (latestActiveWeek) insightItems.push(`Your latest active week recorded ${Number(latestActiveWeek.total_attempts)} completed ${Number(latestActiveWeek.total_attempts) === 1 ? 'exam' : 'exams'} at ${Number(latestActiveWeek.accuracy || 0).toFixed(1)}% accuracy.`);
  if (!insightItems.length) insightItems.push('Complete more practice exams to build enough history for meaningful overall insights. Subject rankings require at least five answered questions.');

  return (
    <div className="space-y-10">
      <section className="grid border border-line bg-white md:grid-cols-[1.2fr_2fr]" aria-label="Accuracy change compared with the previous period">
        <div className="border-b border-line p-5 sm:p-6 md:border-b-0 md:border-r">
          <p className="text-sm text-ink-soft">Accuracy change vs previous period</p>
          {hasChange ? (
            <>
              <p className={`font-display mt-1 text-4xl font-bold leading-none tabular-nums ${change > 0 ? 'text-emerald-700' : change < 0 ? 'text-rose-600' : 'text-ink'}`}>
                {change > 0 ? '+' : ''}{change.toFixed(2)} <span className="text-lg font-semibold">pp</span>
              </p>
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                {change > 0 ? 'Your accuracy increased compared with the previous period.' : change < 0 ? 'Your accuracy decreased compared with the previous period. Review recent mistakes and practise those topics.' : 'Your accuracy is unchanged compared with the previous period.'}
              </p>
              <p className="mt-2 text-xs text-ink-soft">pp = percentage points, not percent growth.</p>
            </>
          ) : (
            <p className="mt-2 text-sm text-ink-soft">Not enough comparable results to calculate a change yet.</p>
          )}
        </div>
        <dl className="grid grid-cols-3">
          {figures.map((f) => (
            <div key={f.label} className="border-l border-line p-4 first:border-l-0 sm:p-6">
              <dt className="text-xs leading-snug text-ink-soft">{f.label}</dt>
              <dd className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="border border-line bg-white p-5 sm:p-6" aria-labelledby="overall-trend-insights">
        <PanelHeading title="Overall insights" hint="A summary of your recorded practice trends" />
        <ul id="overall-trend-insights" className="space-y-3">
          {insightItems.map((item, index) => (
            <li key={index} className="flex gap-3 text-sm leading-relaxed text-ink">
              <span aria-hidden="true" className="mt-1 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-mist text-xs font-bold text-primary">{index + 1}</span>
              <span>{item}</span>
            </li>
          ))}
        </ul>
        <p className="mt-4 border-t border-line pt-3 text-xs leading-relaxed text-ink-soft">
          Insights use submitted practice results only. Subject rankings require at least five answered questions; smaller samples are not labelled as strengths or weaknesses.
        </p>
      </section>

      <section>
        <PanelHeading title="Accuracy by month" hint="Based on submitted exams" />
        {monthly.length > 0 ? (
          <ul className={LEDGER}>
            {monthly.map((trend: any, idx: number) => (
              <li key={idx} className={`${LEDGER_ROW} flex items-center gap-3 px-4 py-3.5 sm:gap-4 sm:px-6`}>
                <span className="w-20 shrink-0 text-sm text-ink-soft">{trend.month_label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                  <span className={`block h-full rounded-full ${accuracyBar(Number(trend.accuracy) || 0)}`} style={{ width: `${Math.min(100, Math.max(0, Number(trend.accuracy) || 0))}%` }} />
                </span>
                <span className={`font-display w-16 shrink-0 text-right text-lg font-bold tabular-nums ${accuracyText(Number(trend.accuracy) || 0)}`}>{Number(trend.accuracy || 0).toFixed(1)}%</span>
                <span className="w-20 shrink-0 text-right text-xs text-ink-soft">
                  {Number(trend.total_attempts) || 0} {Number(trend.total_attempts) === 1 ? 'exam' : 'exams'}
                </span>
              </li>
            ))}
          </ul>
        ) : <EmptyNote>No monthly results yet.</EmptyNote>}
      </section>

      {weekly.length > 0 && (
        <section>
          <PanelHeading title="Weekly practice" hint="Weeks without an exam are not scored as 0%" />
          <ul className="grid grid-cols-2 border-l border-t border-line bg-white sm:grid-cols-3 lg:grid-cols-4">
            {weekly.map((week: any, idx: number) => {
              const attempts = Number(week.total_attempts) || 0;
              return (
                <li key={idx} className="border-b border-r border-line p-4 sm:p-5">
                  <p className="text-xs text-ink-soft">{week.week}</p>
                  {attempts > 0 ? (
                    <>
                      <p className={`font-display mt-1 text-2xl font-bold tabular-nums ${accuracyText(Number(week.accuracy) || 0)}`}>{Number(week.accuracy || 0).toFixed(1)}%</p>
                      <p className="mt-0.5 text-xs text-ink-soft">{attempts} {attempts === 1 ? 'exam' : 'exams'} completed</p>
                    </>
                  ) : (
                    <>
                      <p className="mt-2 text-sm font-semibold text-ink">No exams</p>
                      <p className="mt-0.5 text-xs text-ink-soft">No accuracy score for this week</p>
                    </>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {(subjectEntries.length > 0 || unclassifiedTotal > 0 || unclassifiedEntries.length > 0) && (
        <section>
          <PanelHeading title="Subject performance" hint="Last 3 months · highest accuracy first" />
          {subjectEntries.length > 0 ? (
            <ul className={LEDGER}>
              {subjectEntries.map(({ subject, data }: { subject: string; data: any }) => {
                const total = Number(data.total) || 0;
                const correct = Number(data.correct) || 0;
                const accuracy = Number(data.accuracy) || 0;
                return (
                  <li key={subject} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center sm:gap-6 sm:px-6`}>
                    <span className="min-w-0">
                      <span className="block font-semibold text-ink">{subject}</span>
                      {total > 0 && <span className="mt-0.5 block text-xs text-ink-soft">{correct} correct out of {total} answered</span>}
                      {total > 0 && total < 5 && <span className="mt-1 inline-block text-[11px] font-medium text-amber-700">Early signal · small sample</span>}
                    </span>
                    <span className="flex items-center gap-3">
                      <ProgressBar value={accuracy} />
                      <span className={`w-14 shrink-0 text-right text-sm font-bold tabular-nums ${accuracyText(accuracy)}`}>{accuracy.toFixed(1)}%</span>
                    </span>
                  </li>
                );
              })}
            </ul>
          ) : <EmptyNote>Subject names are not available for these results yet.</EmptyNote>}
          {unclassifiedEntries.length > 0 && (
            <div className="mt-3 border border-line bg-white p-4">
              <p className="text-sm font-semibold text-ink">Unclassified subject results</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                {unclassifiedTotal > 0
                  ? `${unclassifiedCorrect} of ${unclassifiedTotal} questions were correct (${unclassifiedAccuracy}%). These questions do not have a reliable subject label, so they are kept separate from the subject ranking.`
                  : 'Some questions could not be matched to a subject. They are excluded from the named subject ranking.'}
              </p>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

function CourseInsightList({
  courses,
  topics,
  tone,
  expandedCourse,
  setExpandedCourse,
  hasCourseEvidence,
}: {
  courses: CoursePerformanceRow[];
  topics: TopicPerformanceRow[];
  tone: 'strong' | 'focus' | 'developing';
  expandedCourse: string | null;
  setExpandedCourse: (value: string | null) => void;
  hasCourseEvidence: boolean;
}) {
  if (!courses.length) {
    if (!hasCourseEvidence) {
      return <EmptyNote>Course insights will appear after you have at least five recorded questions in a course.</EmptyNote>;
    }
    const message = tone === 'strong'
      ? 'No course has reached 80% yet.'
      : tone === 'focus'
        ? 'No course is below 60%.'
        : 'No course currently falls in the developing range.';
    return <EmptyNote>{message}</EmptyNote>;
  }

  return (
    <ul className={LEDGER}>
      {courses.map((course) => {
        const key = `${tone}:${course.course_id ?? course.course_name}`;
        const open = expandedCourse === key;
        const relatedTopics = topicsForCourse(course.course_id, course.course_name, topics).slice(0, 5);
        return (
          <li key={key} className={LEDGER_ROW}>
            <div className="px-4 py-4 sm:px-5">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className="break-words font-semibold text-ink">{course.course_name}</p>
                  <p className="mt-1 text-xs text-ink-soft">{course.correct} of {course.total} recorded questions correct</p>
                </div>
                <div className="shrink-0 text-right">
                  <p className={`font-display text-xl font-bold tabular-nums ${accuracyText(course.accuracy)}`}>{course.accuracy}%</p>
                  <button
                    type="button"
                    aria-expanded={open}
                    onClick={() => setExpandedCourse(open ? null : key)}
                    className="mt-1 text-xs font-semibold text-primary underline underline-offset-4 hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    {open ? 'Hide topics' : 'View topics'}
                  </button>
                </div>
              </div>
              <div className="mt-3"><ProgressBar value={course.accuracy} /></div>
              {open && (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">Topic performance in this course</p>
                  {relatedTopics.length ? (
                    <ul className="space-y-3">
                      {relatedTopics.map((topic) => (
                        <li key={topic.topic_id ?? topic.topic_name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
                          <div className="min-w-0">
                            <p className="break-words text-sm font-medium text-ink">{topic.topic_name}</p>
                            <p className="text-[11px] text-ink-soft">{topic.correct}/{topic.total} recorded questions correct</p>
                            <div className="mt-1.5"><ProgressBar value={topic.accuracy} size="h-1" /></div>
                          </div>
                          <span className={`text-sm font-bold tabular-nums ${accuracyText(topic.accuracy)}`}>{topic.accuracy}%</span>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-ink-soft">Topic-level results are not available yet for this course.</p>
                  )}
                </div>
              )}
            </div>
          </li>
        );
      })}
    </ul>
  );
}


export function CoursePerformancePanel({ perfData }: { perfData: PerformanceData }) {
  const courses = normalizeCoursePerformance(perfData.by_course).filter((course) => course.total >= 5).sort((a, b) => a.accuracy - b.accuracy);
  const topics = normalizeTopicPerformance(perfData.by_topic);
  if (!courses.length) return <EmptyNote>Course performance will appear after at least five recorded answers in a course. Smaller samples are not ranked.</EmptyNote>;
  return <section>
    <PanelHeading title="Your course performance" hint="Completed practice answers · minimum 5 per course" />
    <ul className={LEDGER}>
      {courses.map((course) => <li key={course.course_id ?? course.course_name} className={LEDGER_ROW + ' px-4 py-4 sm:px-6'}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><p className="font-semibold text-ink">{course.course_name}</p><p className="mt-1 text-xs text-ink-soft">{course.correct} correct out of {course.total} recorded answers</p></div>
          <span className={'font-display text-xl font-bold tabular-nums ' + accuracyText(course.accuracy)}>{course.accuracy}%</span>
        </div>
        <div className="mt-3"><ProgressBar value={course.accuracy} /></div>
        <p className="mt-2 text-xs text-ink-soft">{course.accuracy < 60 ? 'Priority: review this course, then practise a fresh question set.' : course.accuracy < 80 ? 'Keep building accuracy with regular mixed practice.' : 'Maintain this strength with spaced revision.'}</p>
        {topicsForCourse(course.course_id, course.course_name, topics).filter((topic) => topic.total >= 5).slice(0, 3).map((topic) => <div key={topic.topic_name} className="mt-2 flex items-center justify-between gap-3 border-t border-line pt-2 text-sm"><span className="text-ink-soft">{topic.topic_name}</span><span className={'font-semibold tabular-nums ' + accuracyText(topic.accuracy)}>{topic.accuracy}%</span></div>)}
      </li>)}
    </ul>
  </section>;
}

export function TopicPerformancePanel({ perfData }: { perfData: PerformanceData }) {
  const topics = normalizeTopicPerformance(perfData.by_topic).filter((topic) => topic.total >= 5).sort((a, b) => a.accuracy - b.accuracy || b.total - a.total);
  if (!topics.length) return <EmptyNote>Topic performance will appear after at least five recorded answers in a topic. Smaller samples are not ranked as weaknesses.</EmptyNote>;
  return <section>
    <PanelHeading title="Your topic performance" hint="Lowest accuracy first · minimum 5 recorded answers" />
    <ul className={LEDGER}>
      {topics.map((topic) => <li key={`${topic.course_id ?? topic.course_name}:${topic.topic_id ?? topic.topic_name}`} className={LEDGER_ROW + ' px-4 py-4 sm:px-6'}>
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0"><p className="font-semibold text-ink">{topic.topic_name}</p><p className="mt-1 text-xs text-ink-soft">{topic.course_name} · {topic.correct} of {topic.total} correct</p></div>
          <span className={'font-display text-lg font-bold tabular-nums ' + accuracyText(topic.accuracy)}>{topic.accuracy}%</span>
        </div>
        <div className="mt-3"><ProgressBar value={topic.accuracy} /></div>
        <p className="mt-2 text-xs text-ink-soft">{topic.accuracy < 60 ? 'Review the explanations for missed questions, then practise this topic again.' : topic.accuracy < 80 ? 'Strengthen this topic with another practice set.' : 'Revisit later to retain this knowledge.'}</p>
      </li>)}
    </ul>
  </section>;
}

export function PracticeCoveragePanel({
  data, loading, error, onRetry,
}: {
  data: any;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) return <PanelLoading>Calculating question-bank practice coverage…</PanelLoading>;
  if (error) return <div className="border border-line bg-white p-5 text-sm text-rose-700" role="alert">{error} <button type="button" onClick={onRetry} className="ml-2 font-semibold underline">Retry</button></div>;
  if (data?.reason) {
    return <EmptyNote>{String(data.reason)}</EmptyNote>;
  }
  if (!data || Number(data.available) <= 0 || data.coverage === null || data.coverage === undefined) {
    return <EmptyNote>Coverage is not available yet. Ofijan needs eligible published questions in your department and valid answer history to calculate this measure.</EmptyNote>;
  }
  const attempted = Number(data.attempted) || 0;
  const available = Number(data.available) || 0;
  const coverage = Number(data.coverage);
  return (
    <section className="space-y-5">
      <div>
        <PanelHeading title="Question-bank practice coverage" hint="Distinct questions answered at least once ÷ eligible published questions" />
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="border border-line bg-white p-4"><p className="text-xs text-ink-soft">Practice coverage</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{coverage.toFixed(1)}%</p></div>
          <div className="border border-line bg-white p-4"><p className="text-xs text-ink-soft">Distinct questions attempted</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{attempted.toLocaleString()}</p></div>
          <div className="border border-line bg-white p-4"><p className="text-xs text-ink-soft">Eligible published questions</p><p className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{available.toLocaleString()}</p></div>
        </div>
        <div className="mt-4 h-2 overflow-hidden bg-mist"><div className="h-full bg-primary" style={{ width: Math.max(0, Math.min(100, coverage)) + '%' }} /></div>
      </div>
      <p className="text-xs leading-relaxed text-ink-soft">This measures your exposure to eligible published questions in your assigned department, not topic mastery or official Exit Exam blueprint coverage. A question counts once even if you answer it multiple times. Questions from other departments are excluded.</p>
    </section>
  );
}

export function RecommendationsPanel({
  data, loading, error, onRetry,
}: {
  data: any[] | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  if (loading) return <PanelLoading>Finding your highest-priority study actions…</PanelLoading>;
  if (error) return <div className="border border-line bg-white p-5 text-sm text-rose-700" role="alert">{error} <button type="button" onClick={onRetry} className="ml-2 font-semibold underline">Retry</button></div>;
  if (!data?.length) return <EmptyNote>No priority actions are available from your current recorded evidence. Keep practising and check this section again after more completed work.</EmptyNote>;
  return (
    <section>
      <PanelHeading title="Your next study actions" hint="Ranked from your recorded mistakes and study-plan evidence" />
      <ol className={LEDGER}>
        {data.map((item, index) => (
          <li key={item.type + ':' + index} className={LEDGER_ROW + ' flex gap-4 px-4 py-4 sm:px-6'}>
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mist text-sm font-semibold text-ink">{index + 1}</span>
            <div className="min-w-0">
              <p className="font-semibold text-ink">{item.action || 'Review this area'}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.reason || 'Based on your recorded study activity.'}</p>
              {item.evidence?.count ? <p className="mt-1 text-xs text-ink-soft">{Number(item.evidence.count).toLocaleString()} repeated-mistake questions identified</p> : null}
            </div>
          </li>
        ))}
      </ol>
      <p className="mt-3 text-xs text-ink-soft">Recommendations use the currently available backend rules. They are study prompts, not predictions of your exam result.</p>
    </section>
  );
}


export function InsightsPanel({
  perfData, setActiveTab,
}: {
  perfData: PerformanceData;
  setActiveTab: (tab: PerformanceTabId) => void;
}) {
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const courses = normalizeCoursePerformance(perfData.by_course);
  const strongCourses = courses.filter((course) => course.total >= 5 && course.accuracy >= 80).sort((a, b) => b.accuracy - a.accuracy);
  const weakCourses = courses.filter((course) => course.total >= 5 && course.accuracy < 60);
  const developingCourses = courses.filter((course) => course.total >= 5 && course.accuracy >= 60 && course.accuracy < 80).sort((a, b) => a.accuracy - b.accuracy);
  const topics = normalizeTopicPerformance(perfData.by_topic);
  const priorityTopics = topics.filter((topic) => topic.total >= 5 && topic.accuracy < 60).slice(0, 4);

  return (
    <div className="space-y-8">
      <section className="border border-line bg-white p-4 sm:p-5">
        <PanelHeading title="What to work on first" hint="Your lowest-scoring topics first" />
        <p className="mb-4 max-w-3xl text-sm leading-relaxed text-ink-soft">
          These priorities come from your recorded practice answers across exams. Course results need at least five recorded questions; topic priorities need at least three. They describe your practice performance, not a permanent measure of ability.
        </p>
        {priorityTopics.length ? (
          <ol className="divide-y divide-line border-y border-line">
            {priorityTopics.map((topic, index) => (
              <li key={`${topic.course_id ?? topic.course_name}:${topic.topic_id ?? topic.topic_name}`} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-ink">{index + 1}. {topic.topic_name}</p>
                  <p className="mt-0.5 text-xs text-ink-soft">{topic.course_name} · {topic.correct} of {topic.total} recorded questions correct</p>
                </div>
                <span className={`font-display text-lg font-bold tabular-nums ${accuracyText(topic.accuracy)}`}>{topic.accuracy}%</span>
              </li>
            ))}
          </ol>
        ) : weakCourses.length ? (
          <p className="text-sm text-ink">Start by reviewing <strong>{weakCourses[0].course_name}</strong> ({weakCourses[0].accuracy}% across {weakCourses[0].total} recorded questions). Topic-level evidence is not yet sufficient to identify a narrower focus.</p>
        ) : courses.length ? (
          <EmptyNote>No topic currently meets the attention threshold. Keep practising; new results will update these priorities.</EmptyNote>
        ) : (
          <EmptyNote>Complete at least five questions in a course to start receiving reliable course guidance here.</EmptyNote>
        )}
      </section>

      <div className="grid gap-8 md:grid-cols-2">
        <section>
          <PanelHeading title="Strong courses" hint="80% or higher" />
          <CourseInsightList
            courses={strongCourses}
            topics={topics}
            tone="strong"
            expandedCourse={expandedCourse}
            setExpandedCourse={setExpandedCourse}
            hasCourseEvidence={courses.length > 0}
          />
        </section>
        <section>
          <PanelHeading title="Courses to improve" hint="Below 60%" />
          <CourseInsightList
            courses={weakCourses}
            topics={topics}
            tone="focus"
            expandedCourse={expandedCourse}
            setExpandedCourse={setExpandedCourse}
            hasCourseEvidence={courses.length > 0}
          />
        </section>
      </div>

      {developingCourses.length > 0 && (
        <section>
          <PanelHeading title="Courses you're building" hint="60–79.9%" />
          <CourseInsightList
            courses={developingCourses}
            topics={topics}
            tone="developing"
            expandedCourse={expandedCourse}
            setExpandedCourse={setExpandedCourse}
            hasCourseEvidence={courses.length > 0}
          />
        </section>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-5">
        <p className="max-w-2xl text-xs leading-relaxed text-ink-soft">
          Course and topic percentages are calculated from recorded questions in your practice history. Areas with too little evidence are left unclassified rather than labelled strong or weak.
        </p>
        <button
          type="button"
          onClick={() => setActiveTab('overview')}
          className="inline-flex shrink-0 items-center gap-2 border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
        >
          View attempt history
        </button>
      </div>
    </div>
  );
}
