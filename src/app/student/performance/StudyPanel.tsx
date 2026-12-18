"use client";

import React from 'react';
import { BookOpen, Brain, Clock, Activity } from 'lucide-react';
import Loader from '@shared/components/Loader';
import { StudyTimeSparkline, StudyHeatmap, formatDayLabel, type HeatmapDay, type StudyDay } from './performanceCharts';
import {
  STUDY_PERIODS, STUDY_PERIOD_LABELS, PanelHeading, EmptyNote, formatTime, type StudyPeriod
} from './performanceParts';

interface StudyPanelProps {
  studyAnalytics: any;
  studyPeriod: StudyPeriod;
  setStudyPeriod: (period: StudyPeriod) => void;
  studyAnalyticsLoading: boolean;
  heatmapData: HeatmapDay[] | null;
}

export default function StudyPanel({
  studyAnalytics, studyPeriod, setStudyPeriod, studyAnalyticsLoading, heatmapData,
}: StudyPanelProps) {
  if (!studyAnalytics) {
    return (
      <div className="text-center py-10">
        <Loader />
        <p className="mt-4 text-ink-soft">Loading study analytics...</p>
      </div>
    );
  }

  const daily: StudyDay[] = studyAnalytics.daily ?? [];
  const maxSeconds = Math.max(1, ...daily.map((d) => d.active_seconds ?? 0));
  const summaryTiles = [
    { label: 'Total Active Time', value: formatTime(studyAnalytics.summary.total_active_seconds), Icon: Clock, tone: 'text-primary' },
    { label: 'Reading Sessions', value: studyAnalytics.summary.total_sessions, Icon: BookOpen, tone: 'text-primary' },
    { label: 'Notes Completed', value: studyAnalytics.summary.total_notes_completed, Icon: Brain, tone: 'text-gold-deep' },
    { label: 'Avg. Session', value: formatTime(Math.round(studyAnalytics.summary.average_session_duration)), Icon: Activity, tone: 'text-gold-deep' },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {summaryTiles.map(({ label, value, Icon, tone }) => (
          <div key={label} className="rounded-2xl border border-line bg-mist/60 p-5">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">
              <Icon className={`h-3.5 w-3.5 ${tone}`} aria-hidden="true" />
              {label}
            </div>
            <div className="mt-2 font-display text-2xl font-bold text-ink">{value}</div>
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-display text-lg font-bold text-ink">Daily Trend — {STUDY_PERIOD_LABELS[studyPeriod]}</h3>
          <div className="inline-flex rounded-xl border border-line bg-mist p-1">
            {STUDY_PERIODS.map((p) => (
              <button
                key={p.value}
                onClick={() => setStudyPeriod(p.value)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                  studyPeriod === p.value ? 'bg-primary text-white shadow-sm' : 'text-ink-soft hover:text-ink'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>
        {studyAnalyticsLoading ? (
          <div className="h-28 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : daily.length > 0 ? (
          <StudyTimeSparkline days={daily} formatValue={formatTime} />
        ) : (
          <div className="h-28 flex items-center justify-center text-sm text-ink-soft">No study-time data for this period</div>
        )}
        {daily.length > 0 && !studyAnalyticsLoading && (
          <div className="mt-6 max-h-56 overflow-y-auto space-y-2.5 pr-1">
            {daily.map((day: StudyDay, idx: number) => (
              <div key={idx} className="flex items-center gap-4">
                <div className="w-20 shrink-0 text-sm text-ink-soft">{formatDayLabel(day.date)}</div>
                <div className="flex-1 flex items-center gap-3">
                  <div className="flex-1 bg-mist rounded-full h-2 border border-line/60">
                    <div className="h-full rounded-full bg-primary" style={{ width: `${Math.min(((day.active_seconds ?? 0) / maxSeconds) * 100, 100)}%` }} />
                  </div>
                  <div className="w-20 shrink-0 text-right text-sm font-semibold text-ink">{formatTime(day.active_seconds ?? 0)}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <PanelHeading title="Study Activity (Last 12 Weeks)" />
        {heatmapData === null ? (
          <div className="h-28 flex items-center justify-center">
            <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          </div>
        ) : heatmapData.length > 0 ? (
          <StudyHeatmap days={heatmapData} formatValue={formatTime} />
        ) : (
          <EmptyNote>No study activity recorded in the last 12 weeks.</EmptyNote>
        )}
      </div>
    </div>
  );
}
