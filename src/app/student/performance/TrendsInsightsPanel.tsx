"use client";

import React from 'react';
import { BookOpen, ChevronRight, Lightbulb, TrendingUp } from 'lucide-react';
import Loader from '@shared/components/Loader';
import {
  PanelHeading, EmptyNote, accuracyText, accuracyBar, type PerformanceData, type PerformanceTabId
} from './performanceParts';

export function TrendsPanel({ trendsData }: { trendsData: any }) {
  if (!trendsData) {
    return (
      <div className="text-center py-10">
        <Loader />
        <p className="mt-4 text-ink-soft">Loading trends data...</p>
      </div>
    );
  }

  const summaryTiles = [
    { v: trendsData.summary?.total_months || 0, l: 'Months Active' },
    { v: trendsData.summary?.current_streak || 0, l: 'Month Streak' },
    { v: trendsData.weekly_trends?.length || 0, l: 'Weeks Tracked' },
  ];

  return (
    <div className="space-y-6">
      <div className="relative overflow-hidden rounded-2xl bg-ink p-6 text-white sm:p-7">
        <span aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary/50 blur-3xl" />
        <span aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-gold via-gold/40 to-transparent" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="font-display text-xl font-bold mb-1.5">Performance Trend</h3>
            <p className="text-white/70 text-sm">
              {trendsData.summary?.improving ? "You're improving — keep the momentum." : 'Keep practicing to improve your score.'}
            </p>
          </div>
          <div className="text-right">
            <div className="font-display text-3xl font-bold text-gold">
              {trendsData.summary?.overall_change > 0 ? '+' : ''}{trendsData.summary?.overall_change}%
            </div>
            <div className="text-white/60 text-xs uppercase tracking-wide">Overall Change</div>
          </div>
        </div>
        <div className="relative mt-5 grid grid-cols-3 gap-3">
          {summaryTiles.map((s) => (
            <div key={s.l} className="rounded-xl border border-white/10 bg-white/5 p-3.5">
              <div className="font-display text-2xl font-bold">{s.v}</div>
              <div className="text-white/65 text-xs sm:text-sm">{s.l}</div>
            </div>
          ))}
        </div>
      </div>

      <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
        <PanelHeading title="Monthly Accuracy" />
        {trendsData.trends?.length > 0 ? (
          <div className="space-y-3">
            {trendsData.trends.map((trend: any, idx: number) => (
              <div key={idx} className="flex items-center gap-3 sm:gap-4">
                <div className="w-20 shrink-0 text-sm text-ink-soft">{trend.month_label}</div>
                <div className="flex-1 bg-mist border border-line/60 rounded-full h-3.5">
                  <div className={`h-full rounded-full transition-all duration-500 ${accuracyBar(trend.accuracy)}`} style={{ width: `${Math.min(trend.accuracy, 100)}%` }} />
                </div>
                <div className="w-12 shrink-0 text-right font-semibold text-ink">{trend.accuracy}%</div>
                <div className="hidden w-20 shrink-0 text-right text-sm text-ink-soft sm:block">{trend.total_attempts} exams</div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyNote>No monthly trend data yet.</EmptyNote>
        )}
      </div>

      {trendsData.weekly_trends && trendsData.weekly_trends.length > 0 && (
        <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <PanelHeading title="Weekly Activity" />
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
            {trendsData.weekly_trends.map((week: any, idx: number) => (
              <div key={idx} className="rounded-xl border border-line bg-mist/50 p-4 text-center">
                <div className="text-xs font-medium text-ink-soft mb-1">{week.week}</div>
                <div className={`font-display text-2xl font-bold ${accuracyText(week.accuracy)}`}>{week.accuracy}%</div>
                <div className="text-xs text-ink-soft mt-0.5">{week.total_attempts} exams</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {trendsData.subject_trends && Object.keys(trendsData.subject_trends).length > 0 && (
        <div className="rounded-2xl border border-line bg-white p-5 sm:p-6">
          <PanelHeading title="Subject Trends (Last 3 Months)" hint="Sorted by accuracy" />
          <div className="space-y-2.5">
            {Object.entries(trendsData.subject_trends)
              .sort(([, a]: [string, any], [, b]: [string, any]) => b.accuracy - a.accuracy)
              .map(([subject, subjectData]: [string, any]) => (
                <div key={subject} className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-line bg-white p-3.5">
                  <div className="font-semibold text-ink">{subject}</div>
                  <div className="flex items-center gap-3">
                    <div className="w-32 bg-mist border border-line/60 rounded-full h-2">
                      <div className={`h-full rounded-full ${accuracyBar(subjectData.accuracy)}`} style={{ width: `${subjectData.accuracy}%` }} />
                    </div>
                    <span className="w-12 text-right text-sm font-semibold text-ink">{subjectData.accuracy}%</span>
                  </div>
                </div>
              ))}
          </div>
        </div>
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
    <div className="space-y-7">
      {perfData.recommendations.length > 0 && (
        <div>
          <PanelHeading title="Study Recommendations" />
          <div className="space-y-3">
            {perfData.recommendations.map((rec, idx) => {
              const high = rec.priority === 'high';
              const medium = rec.priority === 'medium';
              return (
                <div
                  key={idx}
                  className={`rounded-xl border border-l-4 p-4 ${
                    high ? 'border-rose-200 border-l-rose-500 bg-rose-50/60'
                      : medium ? 'border-gold/30 border-l-gold bg-gold/8'
                        : 'border-primary/20 border-l-primary bg-primary/5'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                      high ? 'bg-rose-100 text-rose-600' : medium ? 'bg-gold/20 text-gold-deep' : 'bg-primary/10 text-primary'
                    }`}>
                      <Lightbulb className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div>
                      <p className="text-ink">{rec.message}</p>
                      <p className="mt-1 text-sm text-ink-soft">
                        Current: <span className="font-semibold text-ink">{rec.metric}%</span>
                        <span className="mx-1.5 text-line">•</span>
                        Target: <span className="font-semibold text-ink">70%</span>
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid md:grid-cols-2 gap-6">
        <div>
          <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-emerald-700">
            <TrendingUp className="h-5 w-5" aria-hidden="true" />
            Strong Areas
          </h3>
          {perfData.insights.strong_courses.length > 0 ? (
            <div className="space-y-2">
              {perfData.insights.strong_courses.map((course, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
                  <div className="font-semibold text-emerald-900">{course.course_name || 'Course'}</div>
                  <div className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-emerald-700">{course.accuracy}%</div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyNote>Keep practicing to build strong areas!</EmptyNote>
          )}
        </div>
        <div>
          <h3 className="mb-4 flex items-center gap-2 font-display text-lg font-bold text-gold-deep">
            <BookOpen className="h-5 w-5" aria-hidden="true" />
            Areas to Improve
          </h3>
          {perfData.insights.weak_courses.length > 0 ? (
            <div className="space-y-2">
              {perfData.insights.weak_courses.map((course, idx) => (
                <div key={idx} className="flex items-center justify-between gap-3 rounded-xl border border-gold/30 bg-gold/10 p-3.5">
                  <div className="font-semibold text-ink">{course.course_name || 'Course'}</div>
                  <div className="shrink-0 rounded-lg bg-white px-2.5 py-1 text-sm font-bold text-gold-deep">{course.accuracy}%</div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyNote>Great job! No weak areas detected.</EmptyNote>
          )}
        </div>
      </div>

      <div className="flex justify-end">
        <button
          onClick={() => setActiveTab('complete_history')}
          className="inline-flex items-center gap-1.5 rounded-xl border border-primary px-5 py-2 text-sm font-semibold text-primary transition hover:bg-primary/5"
        >
          Complete History
          <ChevronRight className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
