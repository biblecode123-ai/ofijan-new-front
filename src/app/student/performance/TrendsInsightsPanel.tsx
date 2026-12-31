"use client";

import React from 'react';
import {
  LEDGER, LEDGER_ROW, PanelHeading, PanelLoading, EmptyNote, ProgressBar, accuracyText, accuracyBar,
  type PerformanceData, type PerformanceTabId
} from './performanceParts';

export function TrendsPanel({ trendsData, error, onRetry }: { trendsData: any; error: string | null; onRetry: () => void }) {
  if (!trendsData && error) {
    return <div className="border border-line bg-white p-5 text-sm" role="alert"><p className="text-rose-700">{error}</p><button type="button" onClick={onRetry} className="mt-3 font-semibold text-primary underline underline-offset-4">Try again</button></div>;
  }
  if (!trendsData) return <PanelLoading>Loading your trends…</PanelLoading>;

  const hasTrendHistory = Array.isArray(trendsData.trends) && trendsData.trends.length > 0;
  if (!hasTrendHistory && !(Array.isArray(trendsData.weekly_trends) && trendsData.weekly_trends.length > 0)) {
    return <EmptyNote>There is not enough practice history to calculate trends yet. Complete more practice exams and your progress will appear here.</EmptyNote>;
  }
  const change = Number(trendsData.summary?.overall_change) || 0;
  const figures = [
    { value: trendsData.summary?.total_months || 0, label: 'Months with practice' },
    { value: trendsData.summary?.current_streak || 0, label: 'Months in a row' },
    { value: trendsData.weekly_trends?.length || 0, label: 'Weeks tracked' },
  ];

  return (
    <div className="space-y-12">
      <section className="grid border border-line bg-white md:grid-cols-[1.2fr_2fr]" aria-label="Overall change in accuracy">
        <div className="border-b border-line p-5 sm:p-6 md:border-b-0 md:border-r">
          <p className="text-sm text-ink-soft">Change in accuracy</p>
          <p className={`font-display mt-1 text-5xl font-bold leading-none tabular-nums ${change > 0 ? 'text-emerald-700' : change < 0 ? 'text-rose-600' : 'text-ink'}`}>
            {change > 0 ? '+' : ''}{change}%
          </p>
          <p className="mt-3 text-sm leading-relaxed text-ink-soft">
            {trendsData.summary?.improving ? "You're getting more answers right than when you started." : 'Keep practising to raise your accuracy.'}
          </p>
        </div>
        <dl className="grid grid-cols-3">
          {figures.map((f) => (
            <div key={f.label} className="border-l border-line p-5 first:border-l-0 sm:p-6">
              <dt className="text-xs leading-snug text-ink-soft">{f.label}</dt>
              <dd className="font-display mt-1 text-3xl font-bold tabular-nums text-ink">{f.value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <PanelHeading title="Accuracy by month" />
        {trendsData.trends?.length > 0 ? (
          <ul className={LEDGER}>
            {trendsData.trends.map((trend: any, idx: number) => (
              <li key={idx} className={`${LEDGER_ROW} flex items-center gap-4 px-4 py-3.5 sm:px-6`}>
                <span className="w-20 shrink-0 text-sm text-ink-soft">{trend.month_label}</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-line">
                  <span className={`block h-full rounded-full ${accuracyBar(trend.accuracy)}`} style={{ width: `${Math.min(trend.accuracy, 100)}%` }} />
                </span>
                <span className={`font-display w-14 shrink-0 text-right text-lg font-bold tabular-nums ${accuracyText(trend.accuracy)}`}>{trend.accuracy}%</span>
                <span className="hidden w-20 shrink-0 text-right text-sm text-ink-soft sm:block">
                  {trend.total_attempts} {trend.total_attempts === 1 ? 'exam' : 'exams'}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyNote>No monthly results yet.</EmptyNote>
        )}
      </section>

      {trendsData.weekly_trends && trendsData.weekly_trends.length > 0 && (
        <section>
          <PanelHeading title="Accuracy by week" />
          <ul className="grid grid-cols-2 border-l border-t border-line bg-white sm:grid-cols-3 lg:grid-cols-4">
            {trendsData.weekly_trends.map((week: any, idx: number) => (
              <li key={idx} className="border-b border-r border-line p-4 sm:p-5">
                <p className="text-xs text-ink-soft">{week.week}</p>
                <p className={`font-display mt-1 text-2xl font-bold tabular-nums ${accuracyText(week.accuracy)}`}>{week.accuracy}%</p>
                <p className="mt-0.5 text-xs text-ink-soft">{week.total_attempts} {week.total_attempts === 1 ? 'exam' : 'exams'}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {trendsData.subject_trends && Object.keys(trendsData.subject_trends).length > 0 && (
        <section>
          <PanelHeading title="Subjects, last 3 months" hint="Highest first" />
          <ul className={LEDGER}>
            {Object.entries(trendsData.subject_trends)
              .sort(([, a]: [string, any], [, b]: [string, any]) => b.accuracy - a.accuracy)
              .map(([subject, subjectData]: [string, any]) => (
                <li key={subject} className={`${LEDGER_ROW} grid gap-2 px-4 py-3.5 sm:grid-cols-[minmax(0,1fr)_16rem] sm:items-center sm:gap-6 sm:px-6`}>
                  <span className="font-semibold text-ink">{subject}</span>
                  <span className="flex items-center gap-3">
                    <ProgressBar value={subjectData.accuracy} />
                    <span className={`w-12 shrink-0 text-right text-sm font-bold tabular-nums ${accuracyText(subjectData.accuracy)}`}>{subjectData.accuracy}%</span>
                  </span>
                </li>
              ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export function InsightsPanel({
  perfData, setActiveTab,
}: {
  perfData: PerformanceData;
  setActiveTab: (tab: PerformanceTabId) => void;
}) {
  return (
    <div className="space-y-12">
      {perfData.recommendations.length > 0 && (
        <section>
          <PanelHeading title="What to study next" hint="Most urgent first" />
          <ul className={LEDGER}>
            {[...perfData.recommendations]
              .sort((a, b) => priorityRank(a.priority) - priorityRank(b.priority))
              .map((rec, idx) => (
                <li key={idx} className={`${LEDGER_ROW} border-l-4 px-4 py-4 sm:px-6 ${priorityBorder(rec.priority)}`}>
                  <p className="leading-relaxed text-ink">{rec.message}</p>
                  <p className="mt-1.5 text-sm text-ink-soft">
                    You&apos;re at <span className="font-semibold tabular-nums text-ink">{rec.metric}%</span>, and the goal is{' '}
                    <span className="font-semibold tabular-nums text-ink">70%</span>.
                  </p>
                </li>
              ))}
          </ul>
        </section>
      )}

      <div className="grid gap-10 md:grid-cols-2">
        <section>
          <PanelHeading title="Strong courses" />
          {perfData.insights.strong_courses.length > 0 ? (
            <ul className={LEDGER}>
              {perfData.insights.strong_courses.map((course, idx) => (
                <li key={idx} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <span className="font-semibold text-ink">{course.course_name || 'Course'}</span>
                  <span className="font-display shrink-0 text-lg font-bold tabular-nums text-emerald-700">{course.accuracy}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>Courses where you score well will show here.</EmptyNote>
          )}
        </section>
        <section>
          <PanelHeading title="Courses to improve" />
          {perfData.insights.weak_courses.length > 0 ? (
            <ul className={LEDGER}>
              {perfData.insights.weak_courses.map((course, idx) => (
                <li key={idx} className={`${LEDGER_ROW} flex items-center justify-between gap-3 px-4 py-3.5 sm:px-5`}>
                  <span className="font-semibold text-ink">{course.course_name || 'Course'}</span>
                  <span className={`font-display shrink-0 text-lg font-bold tabular-nums ${accuracyText(Number(course.accuracy) || 0)}`}>{course.accuracy}%</span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>No weak courses right now.</EmptyNote>
          )}
        </section>
      </div>

      <button
        type="button"
        onClick={() => setActiveTab('overview')}
        className="inline-flex items-center gap-2 border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
      >
        View your attempt history in Overview
      </button>
    </div>
  );
}

const priorityRank = (priority: string) => (priority === 'high' ? 0 : priority === 'medium' ? 1 : 2);
const priorityBorder = (priority: string) =>
  priority === 'high' ? 'border-l-rose-500' : priority === 'medium' ? 'border-l-gold' : 'border-l-primary';
