"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  BookOpenCheck,
  Layers,
  ListChecks,
  RefreshCw,
  Search,
  Target,
  X,
} from "lucide-react";
import { EXAM_CATEGORY_LIST } from "@shared/lib/examCategories";
import {
  buildDepartmentGroups,
  departmentDisplayName,
  departmentExamCount,
  departmentGroupCounts,
  departmentMonogram,
  type DirectoryDepartment,
} from "@features/blueprint/departmentDirectory";

// Only the Exit Exam category has department blueprints.
const EXIT_EXAM_CATEGORY_ID = EXAM_CATEGORY_LIST.find((c) => c.slug === "exit-exam")?.id ?? 5;

const STEPS = [
  {
    icon: Search,
    title: "Find your department",
    text: "Search or browse the departments below and open the one you will sit the exit exam for.",
  },
  {
    icon: Layers,
    title: "See what the exam covers",
    text: "Each blueprint lists the themes, courses and learning outcomes, with how many questions each area carries.",
  },
  {
    icon: Target,
    title: "Study where the marks are",
    text: "Spend more time on the heavy areas, then practise with your department's exams on Ofijan.",
  },
] as const;

export default function BlueprintPage() {
  const [departments, setDepartments] = useState<DirectoryDepartment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);

  const fetchDepartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      // Same /api/departments proxy as the student blueprint picker (backend
      // /dept-list, cached server-side), scoped to Exit Exam departments that
      // have exams and an official blueprint.
      const res = await fetch(
        `/api/departments?exam_category_id=${EXIT_EXAM_CATEGORY_ID}&has_exams=1&has_blueprints=1`,
      );
      if (!res.ok) {
        throw new Error(
          res.status === 429
            ? "The server is busy right now. Please try again in a minute."
            : `The department list could not be loaded (error ${res.status}).`,
        );
      }
      const text = await res.text();
      const json = JSON.parse(text.replace(/^﻿/, ""));
      const arr = Array.isArray(json) ? json : json?.data || [];
      setDepartments((arr as DirectoryDepartment[]).filter((d) => d && d.name));
    } catch (e) {
      setError(e instanceof Error ? e.message : "The department list could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDepartments();
  }, [fetchDepartments]);

  const groupCounts = useMemo(() => departmentGroupCounts(departments), [departments]);
  const groups = useMemo(() => buildDepartmentGroups(departments, query, group), [departments, query, group]);
  const shownCount = groups.reduce((n, g) => n + g.departments.length, 0);
  const totalExams = useMemo(
    () => departments.reduce((n, d) => n + departmentExamCount(d), 0),
    [departments],
  );
  const showGroupFilter = groupCounts.length > 1;
  const showGroupHeadings = groups.length > 1 || (groups.length === 1 && showGroupFilter);

  const clearFilters = () => {
    setQuery("");
    setGroup(null);
  };

  return (
    <main className="min-h-screen bg-mist">
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-ink via-primary-dark to-primary text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.9) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.9) 1px, transparent 1px)",
            backgroundSize: "32px 32px",
          }}
        />
        <div aria-hidden="true" className="absolute -top-32 right-0 h-96 w-96 rounded-full bg-primary-light/30 blur-3xl" />

        <div className="relative mx-auto max-w-6xl px-4 pb-14 pt-12 sm:px-6 lg:px-8 lg:pb-20 lg:pt-16">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/10 px-3 py-1 text-xs font-semibold tracking-wide text-white/85">
            <BookOpenCheck className="h-3.5 w-3.5 text-gold" aria-hidden="true" />
            Exit Exam blueprints
          </p>
          <h1 className="font-display max-w-3xl text-3xl font-bold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
            Know what your exit exam covers{" "}
            <span className="text-gold">before you study</span>
          </h1>
          <p className="mt-4 max-w-2xl text-base leading-relaxed text-white/80 sm:text-lg">
            Every department&apos;s blueprint shows the themes, courses and learning outcomes on the
            national exit exam, and how many questions each area carries.
          </p>

          <div className="mt-8 max-w-2xl">
            <label htmlFor="blueprint-search" className="sr-only">
              Search departments
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft" aria-hidden="true" />
              <input
                id="blueprint-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search your department, e.g. Computer Science"
                autoComplete="off"
                className="w-full rounded-2xl border border-white/20 bg-white py-4 pl-12 pr-12 text-base text-ink shadow-xl shadow-ink/20 placeholder:text-ink-soft/70 focus:outline-none focus:ring-4 focus:ring-gold/40"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-soft hover:bg-mist hover:text-ink"
                  aria-label="Clear search"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </div>

          {!loading && !error && departments.length > 0 && (
            <dl className="mt-8 flex flex-wrap gap-x-10 gap-y-4">
              <div>
                <dt className="text-xs font-semibold uppercase tracking-wider text-white/60">Departments</dt>
                <dd className="font-display text-2xl font-bold">{departments.length}</dd>
              </div>
              {totalExams > 0 && (
                <div>
                  <dt className="text-xs font-semibold uppercase tracking-wider text-white/60">Practice exams</dt>
                  <dd className="font-display text-2xl font-bold">{totalExams}</dd>
                </div>
              )}
            </dl>
          )}
        </div>
      </section>

      {/* ============================ HOW IT HELPS ============================ */}
      <section aria-labelledby="blueprint-steps" className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 id="blueprint-steps" className="sr-only">
          How to use a blueprint
        </h2>
        <ol className="grid gap-3 rounded-2xl border border-line bg-white p-4 shadow-sm sm:grid-cols-3 sm:p-6">
          {STEPS.map((step, i) => (
            <li key={step.title} className="flex gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <step.icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <p className="text-sm font-semibold text-ink">
                  <span className="text-primary">{i + 1}.</span> {step.title}
                </p>
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ============================ DIRECTORY ============================ */}
      <section aria-labelledby="blueprint-departments" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="blueprint-departments" className="font-display text-2xl font-bold text-ink">
              Choose your department
            </h2>
            {!loading && !error && departments.length > 0 && (
              <p className="mt-1 text-sm text-ink-soft" aria-live="polite">
                {shownCount === departments.length
                  ? `${departments.length} departments with an official blueprint`
                  : `Showing ${shownCount} of ${departments.length} departments`}
              </p>
            )}
          </div>
          {(query || group) && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>

        {showGroupFilter && !loading && !error && (
          <div className="-mx-4 mb-6 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0">
            <div className="flex gap-2 sm:flex-wrap" role="group" aria-label="Filter by field">
              <FilterChip active={group === null} onClick={() => setGroup(null)}>
                All <span className="opacity-70">{departments.length}</span>
              </FilterChip>
              {groupCounts.map((g) => (
                <FilterChip key={g.name} active={group === g.name} onClick={() => setGroup(g.name)}>
                  {g.name} <span className="opacity-70">{g.count}</span>
                </FilterChip>
              ))}
            </div>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-start gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="font-semibold text-red-800">Could not load departments</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={fetchDepartments}
              className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : loading ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" aria-busy="true" aria-label="Loading departments">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="flex animate-pulse items-center gap-4 rounded-2xl border border-line bg-white p-4">
                <div className="h-12 w-12 shrink-0 rounded-xl bg-mist" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-mist" />
                  <div className="h-3 w-1/2 rounded bg-mist" />
                </div>
              </div>
            ))}
          </div>
        ) : shownCount === 0 ? (
          <div className="rounded-2xl border border-line bg-white p-10 text-center">
            <Search className="mx-auto mb-3 h-9 w-9 text-ink-soft/40" aria-hidden="true" />
            <p className="font-medium text-ink">
              {departments.length === 0
                ? "No department blueprints are available yet."
                : "No department matches your search."}
            </p>
            {departments.length > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-3 text-sm font-semibold text-primary hover:underline"
              >
                Show all departments
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-8">
            {groups.map((g) => (
              <div key={g.name}>
                {showGroupHeadings && (
                  <h3 className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-ink-soft">
                    {g.name}
                    <span className="h-px flex-1 bg-line" aria-hidden="true" />
                  </h3>
                )}
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {g.departments.map((dept) => (
                    <li key={dept.id}>
                      <DepartmentCard dept={dept} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* ============================ PRACTICE CTA ============================ */}
      <section className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-5 rounded-3xl bg-ink px-6 py-8 text-white sm:flex-row sm:items-center sm:px-10">
          <div>
            <h2 className="font-display text-xl font-bold sm:text-2xl">Ready to practise?</h2>
            <p className="mt-1 max-w-xl text-sm text-white/75">
              Use your blueprint as a checklist, then test yourself with past and model exams for your department.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/exams/exit-exam"
              className="inline-flex items-center gap-2 rounded-xl bg-gold px-5 py-3 text-sm font-bold text-ink hover:bg-gold/90"
            >
              <ListChecks className="h-4 w-4" aria-hidden="true" />
              Exit Exam practice
            </Link>
            <Link
              href="/exams/gat"
              className="inline-flex items-center gap-2 rounded-xl border border-white/25 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              NGAT practice
            </Link>
          </div>
        </div>
      </section>
    </main>
  );
}

function FilterChip({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "border-primary bg-primary text-white"
          : "border-line bg-white text-ink-soft hover:border-primary/40 hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function DepartmentCard({ dept }: { dept: DirectoryDepartment }) {
  const examCount = departmentExamCount(dept);
  return (
    <Link
      href={`/blueprint/department/${dept.id}`}
      className="group flex h-full items-center gap-4 rounded-2xl border border-line bg-white p-4 transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <span
        aria-hidden="true"
        className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-sm font-bold text-primary transition-colors group-hover:bg-primary group-hover:text-white"
      >
        {departmentMonogram(dept)}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-semibold leading-snug text-ink group-hover:text-primary">{departmentDisplayName(dept)}</span>
        <span className="mt-1 flex items-center gap-2 text-xs text-ink-soft">
          {examCount > 0 ? (
            <span>
              {examCount} practice {examCount === 1 ? "exam" : "exams"}
            </span>
          ) : (
            <span>Blueprint available</span>
          )}
        </span>
      </span>
      <ArrowRight
        className="h-4 w-4 shrink-0 text-ink-soft/50 transition-transform group-hover:translate-x-0.5 group-hover:text-primary"
        aria-hidden="true"
      />
    </Link>
  );
}
