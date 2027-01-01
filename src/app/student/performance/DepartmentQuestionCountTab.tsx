"use client";

import React, { useMemo, useState } from 'react';
import { EmptyNote, PanelHeading, formatCount } from './performanceParts';

type CountRow = { name: string; count: number };

export default function DepartmentQuestionCountTab({
  title,
  rows,
  loading,
  error,
}: {
  title: string;
  rows?: CountRow[];
  loading: boolean;
  error: string | null;
}) {
  const [page, setPage] = useState(1);
  const perPage = 3;
  const items = useMemo(
    () => [...(rows ?? [])].sort((a, b) => a.name.localeCompare(b.name)),
    [rows],
  );
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const currentPage = Math.min(page, pageCount);
  const visible = items.slice((currentPage - 1) * perPage, currentPage * perPage);

  React.useEffect(() => {
    setPage(1);
  }, [title, rows]);

  return (
    <section data-testid={`department-question-count-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`}>
      <PanelHeading title={`Department question bank by ${title.toLowerCase()}`} hint="All non-deleted questions assigned to your department" />
      {loading ? (
        <div className="border border-line bg-white px-5 py-8 text-sm text-ink-soft" role="status">
          <span className="mr-2 inline-block h-4 w-4 animate-spin rounded-full border-2 border-primary border-t-transparent align-[-3px]" />
          Loading department question counts…
        </div>
      ) : error ? (
        <EmptyNote>{error}</EmptyNote>
      ) : !items.length ? (
        <EmptyNote>No {title.toLowerCase()} question counts are available in your department yet.</EmptyNote>
      ) : (
        <div className="border border-line bg-white">
          <ul className="divide-y divide-line" aria-live="polite">
            {visible.map((row) => (
              <li key={row.name} className="flex items-center justify-between gap-4 px-4 py-4 sm:px-6">
                <span className="min-w-0 font-semibold text-ink">{row.name}</span>
                <span className="shrink-0 font-display text-lg font-bold tabular-nums text-ink">
                  {formatCount(row.count)} <span className="font-sans text-xs font-medium text-ink-soft">questions</span>
                </span>
              </li>
            ))}
          </ul>
          {items.length > perPage && (
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-6">
              <p className="text-xs text-ink-soft" aria-live="polite">
                Showing {(currentPage - 1) * perPage + 1}–{Math.min(currentPage * perPage, items.length)} of {formatCount(items.length)} {title.toLowerCase()} entries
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
