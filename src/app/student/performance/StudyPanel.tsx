"use client";

import React from 'react';
import { StudyTimeSparkline, StudyHeatmap, formatDayLabel, type HeatmapDay, type StudyDay } from './performanceCharts';
import {
  STUDY_PERIODS, STUDY_PERIOD_LABELS, LEDGER, PanelHeading, PanelLoading, EmptyNote, formatTime, formatCount, type StudyPeriod
} from './performanceParts';

interface StudyPanelProps {
  studyAnalytics: any;
  studyPeriod: StudyPeriod;
  setStudyPeriod: (period: StudyPeriod) => void;
  studyAnalyticsLoading: boolean;
  heatmapData: HeatmapDay[] | null;
  studyAnalyticsError: string | null;
  heatmapError: string | null;
  onRetryStudy: () => void;
  onRetryHeatmap: () => void;
}

export default function StudyPanel({
  studyAnalytics, studyPeriod, setStudyPeriod, studyAnalyticsLoading, heatmapData,
  studyAnalyticsError, heatmapError, onRetryStudy, onRetryHeatmap,
}: StudyPanelProps) {
  if (!studyAnalytics && studyAnalyticsError) {
    return <div className="border border-line bg-white p-5 text-sm text-rose-700" role="alert">{studyAnalyticsError} <button type="button" onClick={onRetryStudy} className="ml-2 font-semibold underline underline-offset-4">Retry</button></div>;
  }
  if (!studyAnalytics) return <PanelLoading>Loading your study time…</PanelLoading>;

  const daily: StudyDay[] = studyAnalytics.daily ?? [];
  const maxSeconds = Math.max(1, ...daily.map((d) => d.active_seconds ?? 0));
  const summary = studyAnalytics.summary ?? {};
  const figures = [
    { label: 'Time spent reading', value: formatTime(summary.total_active_seconds ?? 0) },
    { label: 'Reading sessions', value: formatCount(summary.total_sessions ?? 0) },
    { label: 'Days with recorded activity', value: formatCount(daily.filter((day) => Number(day.active_seconds) > 0).length) },
    { label: 'Notes finished', value: formatCount(summary.total_notes_completed ?? 0) },
    { label: 'Average session', value: formatTime(Math.round(summary.average_session_duration ?? 0)) },
  ];

  return (
    <div className="space-y-12">
      <section aria-labelledby="study-trend">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-4">
          <h3 id="study-trend" className="font-display text-2xl font-bold tracking-tight text-ink">Study time, {STUDY_PERIOD_LABELS[studyPeriod].toLowerCase()}</h3>
          <div className="flex gap-5 border-b border-line text-sm" role="group" aria-label="Study time period">
            {STUDY_PERIODS.map((p) => (
              <button
                key={p.value}
                type="button"
                aria-pressed={studyPeriod === p.value}
                onClick={() => setStudyPeriod(p.value)}
                className={`-mb-px border-b-2 pb-2 font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${
                  studyPeriod === p.value ? 'border-gold text-ink' : 'border-transparent text-ink-soft hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <dl className="grid grid-cols-2 border-y border-line bg-white sm:border-x lg:grid-cols-5">
          {figures.map(({ label, value }, i) => (
            <div key={label} className={`px-4 py-4 sm:px-6 ${i % 2 === 1 ? 'border-l border-line' : ''} ${i >= 2 ? 'border-t border-line lg:border-t-0' : ''} ${i === 2 ? 'lg:border-l' : ''}`}>
              <dt className="text-xs text-ink-soft">{label}</dt>
              <dd className="font-display mt-1 text-2xl font-bold tabular-nums text-ink">{value}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-6 border border-line bg-white p-5 sm:p-6">
          {studyAnalyticsLoading ? (
            <PanelLoading>Loading this period…</PanelLoading>
          ) : studyAnalyticsError ? (
            <div className="py-8 text-sm text-rose-700" role="alert">{studyAnalyticsError} <button type="button" onClick={onRetryStudy} className="ml-2 font-semibold underline underline-offset-4">Retry</button></div>
          ) : daily.length > 0 ? (
            <StudyTimeSparkline days={daily} formatValue={formatTime} />
          ) : (
            <p className="py-10 text-sm text-ink-soft">No study time recorded in this period.</p>
          )}
          {daily.length > 0 && !studyAnalyticsLoading && (
            <ul className="mt-6 max-h-56 space-y-2.5 overflow-y-auto border-t border-line pr-1 pt-5">
              {daily.map((day: StudyDay, idx: number) => (
                <li key={idx} className="flex items-center gap-4 text-sm">
                  <span className="w-16 shrink-0 text-ink-soft">{formatDayLabel(day.date)}</span>
                  <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line">
                    <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(((day.active_seconds ?? 0) / maxSeconds) * 100, 100)}%` }} />
                  </span>
                  <span className="w-16 shrink-0 text-right font-semibold tabular-nums text-ink">{formatTime(day.active_seconds ?? 0)}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <section>
        <PanelHeading title="The last 12 weeks" hint="Each square is one day" />
        {heatmapData === null && !heatmapError ? (
          <PanelLoading>Loading your activity…</PanelLoading>
        ) : heatmapError ? (
          <div className="border border-line bg-white p-5 text-sm text-rose-700" role="alert">{heatmapError} <button type="button" onClick={onRetryHeatmap} className="ml-2 font-semibold underline underline-offset-4">Retry</button></div>
        ) : heatmapData && heatmapData.length > 0 ? (
          <div className={`${LEDGER} p-5 sm:p-6`}>
            <StudyHeatmap days={heatmapData} formatValue={formatTime} />
          </div>
        ) : (
          <EmptyNote>No study activity recorded in the last 12 weeks.</EmptyNote>
        )}
      </section>
    </div>
  );
}
