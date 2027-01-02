"use client";

import React, { useEffect, useState } from 'react';
import { EmptyNote, PanelHeading, formatCount } from './performanceParts';
import type { QuestionBankData } from './QuestionBankTabs';

type Dimension = 'courses' | 'topics' | 'difficulty' | 'bloom';

type Row = { name: string; count: number };

const BLOOM_LEVELS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];
const DIFFICULTIES = ['Easy', 'Medium', 'Difficult'];

function normalizedRows(rows: Row[], required: string[] = []): Row[] {
  const counts = new Map<string, number>();
  for (const row of rows ?? []) {
    const name = String(row?.name ?? '').trim() || 'Unassigned';
    counts.set(name, (counts.get(name) ?? 0) + Math.max(0, Number(row?.count) || 0));
  }
  for (const name of required) {
    if (!counts.has(name)) counts.set(name, 0);
  }
  if (!counts.has('Unassigned')) counts.set('Unassigned', 0);

  const preferred = [...required, 'Unassigned'];
  return [...counts.entries()]
    .sort(([a], [b]) => {
      const ai = preferred.indexOf(a);
      const bi = preferred.indexOf(b);
      if (ai >= 0 || bi >= 0) return (ai < 0 ? 999 : ai) - (bi < 0 ? 999 : bi);
      return a.localeCompare(b);
    })
    .map(([name, count]) => ({ name, count }));
}

function bloomRows(rows: Row[]): Row[] {
  const aliases = Object.fromEntries(BLOOM_LEVELS.map((level) => [level.toLowerCase(), level]));
  const merged = new Map<string, number>();
  for (const row of rows ?? []) {
    const raw = String(row?.name ?? '').trim();
    const name = raw ? (aliases[raw.toLowerCase()] ?? raw) : 'Unassigned';
    merged.set(name, (merged.get(name) ?? 0) + Math.max(0, Number(row?.count) || 0));
  }
  return normalizedRows([...merged].map(([name, count]) => ({ name, count })), BLOOM_LEVELS);
}

function difficultyRows(rows: Row[]): Row[] {
  const aliases: Record<string, string> = {
    easy: 'Easy', basic: 'Easy', low: 'Easy', beginner: 'Easy',
    medium: 'Medium', moderate: 'Medium', intermediate: 'Medium',
    hard: 'Difficult', difficult: 'Difficult', advanced: 'Difficult', high: 'Difficult',
  };
  const merged = new Map<string, number>();
  for (const row of rows ?? []) {
    const raw = String(row?.name ?? '').trim();
    const name = raw ? (aliases[raw.toLowerCase()] ?? raw) : 'Unassigned';
    merged.set(name, (merged.get(name) ?? 0) + Math.max(0, Number(row?.count) || 0));
  }
  return normalizedRows([...merged].map(([name, count]) => ({ name, count })), DIFFICULTIES);
}

export default function DepartmentQuestionDistribution({
  dimension, data, loading, error, onRetry,
}: {
  dimension: Dimension;
  data: QuestionBankData | null;
  loading: boolean;
  error: string | null;
  onRetry: () => void;
}) {
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 5;
  const title = dimension === 'courses' ? 'Available questions by course'
    : dimension === 'topics' ? 'Available questions by topic'
    : dimension === 'difficulty' ? 'Available questions by difficulty'
    : 'Available questions by Bloom level';

  useEffect(() => { setPage(1); }, [dimension, data?.department?.id, data?.by_course.length, data?.by_topic.length, data?.by_difficulty.length, data?.by_bloom_level.length]);

  if (loading && !data) {
    return <section><PanelHeading title={title} hint="Your assigned department's eligible question bank" /><p className="py-6 text-sm text-ink-soft" role="status">Loading department question counts…</p></section>;
  }
  if (error && !data) {
    return <section className="border border-line bg-white p-4" role="alert"><p className="text-sm text-rose-700">{error}</p><button type="button" onClick={onRetry} className="mt-2 text-sm font-semibold text-primary underline">Try again</button></section>;
  }
  if (!data?.has_department) {
    return <section><PanelHeading title={title} /><EmptyNote>Your account does not have a department assigned. Choose your department in your profile to view its question bank.</EmptyNote></section>;
  }

  let rows: Row[] = [];
  if (dimension === 'courses') {
    rows = (data.by_course ?? []).map((course) => ({ name: course.name || 'Unassigned', count: Math.max(0, Number(course.total) || 0) }));
    rows = normalizedRows(rows);
  } else if (dimension === 'topics') {
    rows = normalizedRows((data.by_topic ?? []));
  } else if (dimension === 'difficulty') {
    rows = difficultyRows((data.by_difficulty ?? []));
  } else {
    rows = bloomRows((data.by_bloom_level ?? []));
  }

  const pageCount = Math.max(1, Math.ceil(rows.length / PAGE_SIZE));
  const visibleRows = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <section className="border border-line bg-white" aria-label={title} data-testid={`department-question-distribution-${dimension}`}>
      <div className="border-b border-line px-4 py-4 sm:px-5">
        <PanelHeading title={title} hint="Approved, active questions available to your department" />
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <span className="text-xs text-ink-soft">Department question bank</span>
          <span className="font-display text-2xl font-bold tabular-nums text-ink">{formatCount(data.total)}</span>
        </div>
      </div>
      {rows.length ? (
        <ul className="divide-y divide-line">
          {visibleRows.map((row) => (
            <li key={row.name} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
              <span className="min-w-0 truncate text-sm font-medium text-ink">{row.name}</span>
              <span className="shrink-0 font-display text-lg font-bold tabular-nums text-ink">{formatCount(row.count)}</span>
            </li>
          ))}
        </ul>
      ) : (
        <div className="p-4"><EmptyNote>No question-bank entries are available for this category yet.</EmptyNote></div>
      )}
      {rows.length > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 sm:px-5">
          <p className="text-xs text-ink-soft" aria-live="polite">Showing {(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, rows.length)} of {formatCount(rows.length)} {dimension === 'courses' ? 'courses' : dimension === 'topics' ? 'topics' : dimension === 'difficulty' ? 'difficulty levels' : 'Bloom levels'}</p>
          <div className="flex items-center gap-2">
            <button type="button" onClick={() => setPage((current) => Math.max(1, current - 1))} disabled={page <= 1} className="border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40" aria-label="Previous page">Previous</button>
            <span className="min-w-16 text-center text-xs tabular-nums text-ink-soft" aria-label={`Page ${page} of ${pageCount}`}>{page} / {pageCount}</span>
            <button type="button" onClick={() => setPage((current) => Math.min(pageCount, current + 1))} disabled={page >= pageCount} className="border border-line px-3 py-1.5 text-sm font-semibold text-ink hover:bg-mist disabled:cursor-not-allowed disabled:opacity-40" aria-label="Next page">Next</button>
          </div>
        </div>
      )}
      <p className="border-t border-line px-4 py-3 text-xs text-ink-soft sm:px-5">
        {dimension === 'courses' || dimension === 'topics'
          ? 'Counts are grouped by curriculum placement. A question linked to more than one course or topic can appear in more than one row.'
          : 'Each eligible question is counted once. Missing tags are included in Unassigned.'}
      </p>
      {error && <p className="px-4 pb-3 text-xs text-rose-700" role="status">{error}</p>}
    </section>
  );
}
