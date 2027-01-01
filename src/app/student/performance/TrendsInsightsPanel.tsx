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
        const key = `${tone}:${course.course_name}`;
        const open = expandedCourse === key;
        const relatedTopics = topicsForCourse(course.course_name, topics).slice(0, 5);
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
                        <li key={topic.topic_name} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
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

export function InsightsPanel({
  perfData, setActiveTab,
}: {
  perfData: PerformanceData;
  setActiveTab: (tab: PerformanceTabId) => void;
}) {
  const [expandedCourse, setExpandedCourse] = useState<string | null>(null);
  const courses = normalizeCoursePerformance(perfData.by_course);
  const strongCourses = courses.filter((course) => course.accuracy >= 80).sort((a, b) => b.accuracy - a.accuracy);
  const weakCourses = courses.filter((course) => course.accuracy < 60);
  const developingCourses = courses.filter((course) => course.accuracy >= 60 && course.accuracy < 80).sort((a, b) => a.accuracy - b.accuracy);
  const topics = normalizeTopicPerformance(perfData.by_topic);
  const priorityTopics = topics.filter((topic) => topic.accuracy < 60).slice(0, 4);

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
              <li key={`${topic.course_name}:${topic.topic_name}`} className="grid gap-2 py-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center">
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
