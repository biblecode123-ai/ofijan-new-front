"use client";

import React, { useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw } from 'lucide-react';
import { EmptyNote, PanelHeading, formatCount } from './performanceParts';

type CountRow = { name: string; count: number };
type CourseRow = {
  id: number | null;
  name: string;
  total: number;
  by_difficulty: CountRow[];
  by_bloom_level: CountRow[];
};
export type QuestionBankData = {
  department: { id: number; name: string } | null;
  total: number;
  has_department: boolean;
  by_course: CourseRow[];
  by_difficulty: CountRow[];
  by_bloom_level: CountRow[];
};

type Tab = 'courses' | 'difficulty' | 'bloom';

export default function QuestionBankTabs({
  data,
  loading,
  error,
  onRetry,
}: {
  data: QuestionBankData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [tab, setTab] = useState<Tab>('courses');
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [coursePage, setCoursePage] = useState(1);
  const COURSES_PER_PAGE = 3;
  const coursePageCount = Math.max(1, Math.ceil((data?.by_course.length ?? 0) / COURSES_PER_PAGE));
  const visibleCourses = (data?.by_course ?? []).slice(
    (coursePage - 1) * COURSES_PER_PAGE,
    coursePage * COURSES_PER_PAGE,
  );

  React.useEffect(() => {
    setCoursePage(1);
    setExpandedCourse(null);
  }, [data?.department?.id, data?.by_course.length]);

  return (
    <section className="mb-10" aria-labelledby="question-bank-heading" data-testid="department-question-bank">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Your department</p>
          <PanelHeading title="Available question bank" hint={data?.department?.name} as="h2" />
        </div>
        {data && data.has_department && (
          <div className="border border-line bg-white px-4 py-2 text-right">
            <p className="text-xs text-ink-soft">Total questions</p>
            <p className="font-display text-2xl font-bold tabular-nums text-ink">{formatCount(data.total)}</p>
          </div>
        )}
      </div>

      {loading && (
        <div className="border border-line bg-white px-5 py-8 text-sm text-ink-soft" role="status">
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent align-[-3px]" />
          Loading department question counts…
        </div>
      )}

      {!loading && error && (
        <div className="flex flex-wrap items-center justify-between gap-3 border border-rose-200 bg-white p-4" role="alert">
          <p className="text-sm text-rose-700">{error}</p>
          <button type="button" onClick={onRetry} className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-ink">
            <RefreshCw className="h-4 w-4" /> Try again
          </button>
        </div>
      )}

      {!loading && !error && data && !data.has_department && (
        <EmptyNote>Your account has no department assigned yet. Select your department in your profile to see its question bank.</EmptyNote>
      )}

      {!loading && !error && data?.has_department && (
        <>
          <div className="overflow-x-auto border-b border-line">
            <div className="flex min-w-max gap-6" role="tablist" aria-label="Question bank counts">
              {([
                ['courses', 'Course'],
                ['difficulty', 'Difficulty'],
                ['bloom', 'Bloom Level'],
              ] as const).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={tab === id}
                  onClick={() => setTab(id)}
                  className={`-mb-px border-b-2 px-1 pb-3 pt-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tab === id ? 'border-gold text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="border-x border-b border-line bg-white" role="tabpanel">
            {tab === 'courses' && (
              data.by_course.length ? (
                <ul className="divide-y divide-line">
                  {visibleCourses.map((course, index) => {
                    const key = course.id ?? -1;
                    const isExpanded = expandedCourse === key;
                    return (
                      <li key={`${course.id ?? 'unassigned'}-${(coursePage - 1) * COURSES_PER_PAGE + index}`}>
                        <button
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => setExpandedCourse(isExpanded ? null : key)}
                          className="flex w-full min-w-0 items-center justify-between gap-3 px-4 py-4 text-left hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:px-6"
                        >
                          <span className="flex min-w-0 items-center gap-2">
                            {isExpanded ? <ChevronDown className="h-4 w-4 shrink-0 text-primary" /> : <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft" />}
                            <span className="truncate font-semibold text-ink">{course.name}</span>
                          </span>
                          <span className="shrink-0 font-display text-lg font-bold tabular-nums text-ink">{formatCount(course.total)}</span>
                        </button>
                        {isExpanded && (
                          <div className="grid gap-5 bg-mist/70 px-5 py-4 sm:grid-cols-2 sm:px-10">
                            <CountBreakdown title="By difficulty" rows={course.by_difficulty} />
                            <CountBreakdown title="By Bloom level" rows={course.by_bloom_level} />
                          </div>
                        )}
                      </li>
                    );
                  })}
                </ul>
              ) : <EmptyNote>No questions are available in this department yet.</EmptyNote>
            )}
            {tab === 'courses' && data.by_course.length > COURSES_PER_PAGE && (
              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
                <p className="text-xs text-ink-soft" aria-live="polite">
                  Showing {(coursePage - 1) * COURSES_PER_PAGE + 1}–{Math.min(coursePage * COURSES_PER_PAGE, data.by_course.length)} of {formatCount(data.by_course.length)} courses
                </p>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setCoursePage((page) => Math.max(1, page - 1))}
                    disabled={coursePage === 1}
                    className="border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label="Previous course page"
                  >
                    Previous
                  </button>
                  <span className="min-w-16 text-center text-xs tabular-nums text-ink-soft" aria-label={`Page ${coursePage} of ${coursePageCount}`}>
                    {coursePage} / {coursePageCount}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCoursePage((page) => Math.min(coursePageCount, page + 1))}
                    disabled={coursePage >= coursePageCount}
                    className="border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    aria-label="Next course page"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}

            {tab === 'difficulty' && <CountList rows={data.by_difficulty} empty="No difficulty counts are available yet." />}
            {tab === 'bloom' && <CountList rows={data.by_bloom_level} empty="No Bloom-level counts are available yet." />}
          </div>
          <p className="mt-2 text-xs text-ink-soft">Counts include approved, active questions. Missing course, difficulty or Bloom tags are included as Unassigned.</p>
        </>
      )}
    </section>
  );
}

function CountBreakdown({ title, rows }: { title: string; rows: CountRow[] }) {
  return (
    <div className="min-w-0">
      <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-soft">{title}</h3>
      {rows.length ? (
        <ul className="space-y-2">
          {rows.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-3 text-sm">
              <span className="min-w-0 truncate text-ink">{row.name}</span>
              <span className="shrink-0 font-semibold tabular-nums text-ink">{formatCount(row.count)}</span>
            </li>
          ))}
        </ul>
      ) : <p className="text-sm text-ink-soft">No counts.</p>}
    </div>
  );
}

function CountList({ rows, empty }: { rows: CountRow[]; empty: string }) {
  return rows.length ? (
    <ul className="divide-y divide-line">
      {rows.map((row) => (
        <li key={row.name} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
          <span className="min-w-0 truncate font-medium text-ink">{row.name}</span>
          <span className="shrink-0 font-display text-lg font-bold tabular-nums text-ink">{formatCount(row.count)}</span>
        </li>
      ))}
    </ul>
  ) : <EmptyNote>{empty}</EmptyNote>;
}
