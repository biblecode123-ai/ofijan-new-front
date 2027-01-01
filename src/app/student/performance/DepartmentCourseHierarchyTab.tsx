"use client";

import { useMemo, useState } from 'react';
import { EmptyNote, PanelHeading, formatCount } from './performanceParts';

type SubTopicRow = { id: number; name: string; count: number };
type TopicRow = { id: number; name: string; count: number; subtopics: SubTopicRow[] };
type ChapterRow = { id: number | null; name: string; count: number; topics: TopicRow[] };
type CourseRow = { id: number | null; name: string; total: number; chapters: ChapterRow[] };

function Count({ value }: { value: number }) {
  return (
    <span className="shrink-0 whitespace-nowrap text-sm font-bold tabular-nums text-ink">
      {formatCount(value)} <span className="text-xs font-medium text-ink-soft">questions</span>
    </span>
  );
}

export default function DepartmentCourseHierarchyTab({
  rows,
  loading,
  error,
}: {
  rows?: CourseRow[];
  loading: boolean;
  error: string | null;
}) {
  const [page, setPage] = useState(1);
  const perPage = 3;
  const courses = useMemo(
    () => [...(rows ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    [rows],
  );
  const pageCount = Math.max(1, Math.ceil(courses.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visible = courses.slice((currentPage - 1) * perPage, currentPage * perPage);

  return (
    <section data-testid="department-course-question-hierarchy">
      <PanelHeading
        title="Department question bank by course"
        hint="Expand a course to see its chapters, topics, and subtopics with question counts."
      />
      {loading ? (
        <div className="border border-line bg-white px-5 py-8 text-sm text-ink-soft" role="status">
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent align-[-3px]" />
          Loading department question counts…
        </div>
      ) : error ? (
        <EmptyNote>{error}</EmptyNote>
      ) : !courses.length ? (
        <EmptyNote>No course question counts are available in your department yet.</EmptyNote>
      ) : (
        <div className="space-y-3">
          <ul className="space-y-3" aria-live="polite">
            {visible.map((course, courseIndex) => (
              <li key={course.id ?? `unassigned-${courseIndex}`} className="border border-line bg-white">
                <details>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-4 marker:hidden hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-6">
                    <span className="flex min-w-0 items-center gap-3">
                      <span aria-hidden="true" className="text-sm text-primary">▸</span>
                      <span className="min-w-0 font-semibold text-ink">{course.name}</span>
                    </span>
                    <Count value={course.total} />
                  </summary>

                  <div className="border-t border-line bg-mist/50 px-3 py-3 sm:px-5">
                    {!course.chapters?.length ? (
                      <p className="px-3 py-3 text-sm text-ink-soft">No chapter-level curriculum mapping is available for these questions.</p>
                    ) : (
                      <ul className="space-y-2">
                        {course.chapters.map((chapter, chapterIndex) => (
                          <li key={chapter.id ?? `chapter-unassigned-${chapterIndex}`} className="border border-line bg-white">
                            <details>
                              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 marker:hidden hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:px-4">
                                <span className="flex min-w-0 items-center gap-2">
                                  <span aria-hidden="true" className="text-xs text-primary">▸</span>
                                  <span className="min-w-0 text-sm font-semibold text-ink">{chapter.name}</span>
                                </span>
                                <Count value={chapter.count} />
                              </summary>

                              <div className="border-t border-line px-3 py-3 sm:px-4">
                                {!chapter.topics?.length ? (
                                  <p className="px-2 py-2 text-sm text-ink-soft">No topic-level mapping is available for this chapter.</p>
                                ) : (
                                  <ul className="space-y-2">
                                    {chapter.topics.map((topic) => (
                                      <li key={topic.id} className="border-l-2 border-primary/25 pl-3">
                                        <details>
                                          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 py-2 marker:hidden hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">
                                            <span className="flex min-w-0 items-center gap-2">
                                              <span aria-hidden="true" className="text-xs text-primary">▸</span>
                                              <span className="min-w-0 text-sm font-medium text-ink">{topic.name}</span>
                                            </span>
                                            <Count value={topic.count} />
                                          </summary>

                                          <div className="ml-2 border-l border-line py-1 pl-4">
                                            {topic.subtopics?.length ? (
                                              <ul className="divide-y divide-line">
                                                {topic.subtopics.map((subtopic) => (
                                                  <li key={subtopic.id} className="flex items-center justify-between gap-3 py-2">
                                                    <span className="min-w-0 text-sm text-ink-soft">{subtopic.name}</span>
                                                    <Count value={subtopic.count} />
                                                  </li>
                                                ))}
                                              </ul>
                                            ) : (
                                              <p className="py-2 text-xs text-ink-soft">No subtopics have questions assigned.</p>
                                            )}
                                          </div>
                                        </details>
                                      </li>
                                    ))}
                                  </ul>
                                )}
                              </div>
                            </details>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                </details>
              </li>
            ))}
          </ul>

          {courses.length > perPage && (
            <div className="flex flex-wrap items-center justify-between gap-3 border border-line bg-white px-4 py-3 sm:px-6">
              <p className="text-xs text-ink-soft" aria-live="polite">
                Showing {(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, courses.length)} of {formatCount(courses.length)} courses
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={currentPage === 1}
                  className="border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Previous
                </button>
                <span className="min-w-16 text-center text-xs tabular-nums text-ink-soft">
                  {currentPage} / {pageCount}
                </span>
                <button
                  type="button"
                  onClick={() => setPage((value) => Math.min(pageCount, value + 1))}
                  disabled={currentPage >= pageCount}
                  className="border border-line px-3 py-1.5 text-sm font-semibold text-ink transition hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
