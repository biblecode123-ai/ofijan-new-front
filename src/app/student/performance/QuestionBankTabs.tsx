"use client";

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw, X } from 'lucide-react';
import { EmptyNote, formatCount } from './performanceParts';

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
  by_topic: CountRow[];
};

type Tab = 'courses' | 'difficulty' | 'bloom';

export default function QuestionBankTabs({
  data,
  loading,
  error,
  onOpen,
  onRetry,
}: {
  data: QuestionBankData | null;
  loading: boolean;
  error: string | null;
  onOpen: () => void;
  onRetry: () => void;
}) {
  const [isOpen, setIsOpen] = useState(false);
  const [tab, setTab] = useState<Tab>('courses');
  const [expandedCourse, setExpandedCourse] = useState<number | null>(null);
  const [coursePage, setCoursePage] = useState(1);
  const [difficultyPage, setDifficultyPage] = useState(1);
  const [bloomPage, setBloomPage] = useState(1);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const COURSES_PER_PAGE = 5;
  const COUNTS_PER_PAGE = 5;
  const difficultyPageCount = Math.max(1, Math.ceil((data?.by_difficulty.length ?? 0) / COUNTS_PER_PAGE));
  const bloomPageCount = Math.max(1, Math.ceil((data?.by_bloom_level.length ?? 0) / COUNTS_PER_PAGE));
  const visibleDifficulty = (data?.by_difficulty ?? []).slice((difficultyPage - 1) * COUNTS_PER_PAGE, difficultyPage * COUNTS_PER_PAGE);
  const visibleBloom = (data?.by_bloom_level ?? []).slice((bloomPage - 1) * COUNTS_PER_PAGE, bloomPage * COUNTS_PER_PAGE);
  const coursePageCount = Math.max(1, Math.ceil((data?.by_course.length ?? 0) / COURSES_PER_PAGE));
  const visibleCourses = (data?.by_course ?? []).slice(
    (coursePage - 1) * COURSES_PER_PAGE,
    coursePage * COURSES_PER_PAGE,
  );

  useEffect(() => {
    setCoursePage(1);
    setDifficultyPage(1);
    setBloomPage(1);
    setExpandedCourse(null);
  }, [data?.department?.id, data?.by_course.length]);

  useEffect(() => {
    if (!isOpen) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false);
    };

    document.body.style.overflow = 'hidden';
    document.addEventListener('keydown', closeOnEscape);
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', closeOnEscape);
      previouslyFocused?.focus();
    };
  }, [isOpen]);

  const openModal = () => {
    onOpen();
    setIsOpen(true);
  };

  return (
    <section className="mb-10" aria-label="Department question bank" data-testid="department-question-bank">
      <button
        type="button"
        onClick={openModal}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        className="group flex w-full items-center justify-between gap-4 border border-line bg-white p-4 text-left shadow-sm transition hover:border-primary/40 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:p-5"
      >
        <span className="min-w-0">
          <span className="block text-xs font-semibold uppercase tracking-[0.12em] text-primary">Your department</span>
          <span className="mt-1 block truncate text-base font-semibold text-ink">
            {data?.department?.name || (loading ? 'Loading department…' : 'Available practice questions by course')}
          </span>
          <span className="mt-1 block text-xs text-ink-soft">See how many practice questions are available in each course</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span className="text-right">
            <span className="block text-xs text-ink-soft">Questions available in your department</span>
            <span className="font-display block text-2xl font-bold tabular-nums text-ink">
              {loading ? '—' : data?.has_department ? formatCount(data.total) : '—'}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-ink-soft transition group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
        </span>
      </button>

      {isOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-end justify-center bg-ink/60 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setIsOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="department-question-bank-title"
            className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-t-2xl border border-line bg-white shadow-2xl sm:rounded-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4 sm:px-6">
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-primary">Your department</p>
                <h2 id="department-question-bank-title" className="font-display mt-1 text-xl font-bold text-ink sm:text-2xl">
                  Available question bank
                </h2>
                {data?.department?.name && (
                  <p className="mt-1 break-words text-sm text-ink-soft">{data.department.name}</p>
                )}
              </div>
              <button
                ref={closeButtonRef}
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Close question bank details"
                className="shrink-0 rounded-lg p-2 text-ink-soft transition hover:bg-mist hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <div className="min-h-0 overflow-y-auto px-5 py-5 sm:px-6">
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
                    <RefreshCw className="h-4 w-4" aria-hidden="true" /> Try again
                  </button>
                </div>
              )}

              {!loading && !error && data && !data.has_department && (
                <EmptyNote>Your account has no department assigned yet. Select your department in your profile to see its question bank.</EmptyNote>
              )}

              {!loading && !error && data?.has_department && (
                <>
                  <div className="mb-5 border border-line bg-mist/60 px-4 py-3">
                    <p className="text-xs font-semibold text-ink">Total questions available in your department</p>
                    <p className="font-display mt-0.5 text-3xl font-bold tabular-nums text-ink">{formatCount(data.total)}</p><p className="mt-1 text-xs leading-relaxed text-ink-soft">This is the size of your department’s question bank, not your personal answered-question count.</p>
                  </div>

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
                          id={`question-bank-tab-${id}`}
                          aria-controls="question-bank-tab-panel"
                          aria-selected={tab === id}
                          onClick={() => { setTab(id); setCoursePage(1); setDifficultyPage(1); setBloomPage(1); }}
                          className={`-mb-px border-b-2 px-1 pb-3 pt-2 text-sm font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary ${tab === id ? 'border-gold text-ink' : 'border-transparent text-ink-soft hover:text-ink'}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div id="question-bank-tab-panel" className="border-x border-b border-line bg-white" role="tabpanel" aria-labelledby={`question-bank-tab-${tab}`}>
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
                                  className="flex w-full min-w-0 items-center justify-between gap-3 px-4 py-4 text-left hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:px-5"
                                >
                                  <span className="flex min-w-0 items-center gap-2">
                                    {isExpanded ? <ChevronDown className="h-4 w-4 shrink-0 text-primary" /> : <ChevronRight className="h-4 w-4 shrink-0 text-ink-soft" />}
                                    <span className="truncate font-semibold text-ink">{course.name}</span>
                                  </span>
                                  <span className="shrink-0 text-right"><span className="block font-display text-lg font-bold tabular-nums text-ink">{formatCount(course.total)}</span><span className="block text-[11px] leading-tight text-ink-soft">{course.total === 1 ? 'question available' : 'questions available'}</span></span>
                                </button>
                                {isExpanded && (
                                  <div className="grid gap-5 bg-mist/70 px-5 py-4 sm:grid-cols-2 sm:px-8"><p className="text-xs leading-relaxed text-ink-soft sm:col-span-2">{formatCount(course.total)} {course.total === 1 ? "question is" : "questions are"} available in {course.name}. The breakdown below shows how they are categorized.</p>
                                    <CountBreakdown title="Questions by difficulty" rows={course.by_difficulty} />
                                    <CountBreakdown title="Questions by Bloom level" rows={course.by_bloom_level} />
                                  </div>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      ) : <EmptyNote>No questions are available in this department yet.</EmptyNote>
                    )}

                    {tab === 'courses' && data.by_course.length > COURSES_PER_PAGE && (
                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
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

                    {tab === 'difficulty' && <>
                      <CountList rows={visibleDifficulty} empty="No difficulty counts are available yet." />
                      <Pagination page={difficultyPage} pageCount={difficultyPageCount} total={data.by_difficulty.length} pageSize={COUNTS_PER_PAGE} label="difficulty levels" onChange={setDifficultyPage} />
                    </>}
                    {tab === 'bloom' && <>
                      <CountList rows={visibleBloom} empty="No Bloom-level counts are available yet." />
                      <Pagination page={bloomPage} pageCount={bloomPageCount} total={data.by_bloom_level.length} pageSize={COUNTS_PER_PAGE} label="Bloom levels" onChange={setBloomPage} />
                    </>}
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-ink-soft">
                    Counts include all non-deleted questions, regardless of approval status. Questions without a course, difficulty or Bloom-level classification are shown as Unassigned. A question assigned to multiple courses may appear in each course total, but is counted only once in the department total.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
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
        <li key={row.name} className="flex items-center justify-between gap-4 px-4 py-4">
          <span className="min-w-0 truncate font-medium text-ink">{row.name}</span>
          <span className="shrink-0 font-display text-lg font-bold tabular-nums text-ink">{formatCount(row.count)}</span>
        </li>
      ))}
    </ul>
  ) : <EmptyNote>{empty}</EmptyNote>;
}

function Pagination({ page, pageCount, total, pageSize, label, onChange }: {
  page: number; pageCount: number; total: number; pageSize: number; label: string; onChange: (page: number) => void;
}) {
  if (total <= pageSize) return null;
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3">
      <p className="text-xs text-ink-soft" aria-live="polite">Showing {start}–{end} of {formatCount(total)} {label}</p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={() => onChange(Math.max(1, page - 1))} disabled={page <= 1} className="border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Previous ${label} page`}>Previous</button>
        <span className="min-w-16 text-center text-xs tabular-nums text-ink-soft" aria-label={`Page ${page} of ${pageCount}`}>{page} / {pageCount}</span>
        <button type="button" onClick={() => onChange(Math.min(pageCount, page + 1))} disabled={page >= pageCount} className="border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40" aria-label={`Next ${label} page`}>Next</button>
      </div>
    </div>
  );
}
