"use client";

import { useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import { formatDepartmentName } from "@shared/lib/departmentName";
import {
  AlertTriangle,
  Layers,
  ListChecks,
  RefreshCw,
  Search,
  Target,
  X,
} from "lucide-react";
import {
  buildDepartmentGroups,
  departmentDisplayName,
  departmentExamCount,
  departmentGroupCounts,
  departmentMonogram,
  type DirectoryDepartment,
} from "@features/blueprint/departmentDirectory";

const STEPS = [
  {
    icon: Search,
    title: "Find your department",
    text: "Search or browse the index below and open the department you will sit the exit exam for.",
  },
  {
    icon: Layers,
    title: "Read what the exam covers",
    text: "Each blueprint lists the themes, courses and learning outcomes, and how many questions each area carries where it states them.",
  },
  {
    icon: Target,
    title: "Study where the marks are",
    text: "Give more time to the heavy courses, then practise with your department's exams on Ofijan.",
  },
] as const;

interface BlueprintPageProps {
  /**
   * Departments with a published blueprint, loaded on the server so the list
   * and its links are in the first HTML. Null when the list couldn't be
   * loaded: the page then shows no counts and offers a reload.
   */
  departments: DirectoryDepartment[] | null;
  /** Server-rendered explanatory content, shown under the directory. */
  children?: ReactNode;
  /** Server-rendered title sponsor block, shown under the search. */
  sponsor?: ReactNode;
}

export default function BlueprintPage({ departments: initial, children, sponsor }: BlueprintPageProps) {
  const departments = useMemo(() => (initial ?? []).filter((d) => d && d.name), [initial]);
  const error = initial === null ? "The department list could not be loaded just now." : null;
  const [query, setQuery] = useState("");
  const [group, setGroup] = useState<string | null>(null);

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
      <section className="relative overflow-hidden bg-ink text-white">
        <div
          aria-hidden="true"
          className="absolute inset-0 opacity-[0.08]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.8) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.8) 1px, transparent 1px)",
            backgroundSize: "48px 48px",
          }}
        />
        {/* A single gold rule: the "pencil line" that runs under the title. */}
        <div aria-hidden="true" className="absolute bottom-0 left-0 right-0 h-1 bg-gold" />

        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-12 sm:px-6 lg:px-8 lg:pb-24 lg:pt-16">
          <div className="grid gap-10 lg:grid-cols-[1.4fr_1fr] lg:items-end">
            <div>
              <h1 className="font-display max-w-2xl text-4xl font-bold leading-[1.05] tracking-tight sm:text-5xl lg:text-6xl">
                Ethiopian University Exit Exam Blueprints by Department
              </h1>
              <p className="mt-5 max-w-xl text-base leading-relaxed text-white/75 sm:text-lg">
                Find your department&apos;s exit exam blueprint. Review its courses, chapters, topics,
                learning outcomes and question weights, then open the department page to read the
                blueprint or save it as a PDF.
              </p>
            </div>

            {!error && departments.length > 0 && (
              <dl className="grid grid-cols-3 gap-0 border-t border-white/15 lg:border-t-0">
                <div className="border-r border-white/15 py-4 pr-4 lg:border-l lg:pl-5">
                  <dt className="text-xs leading-snug text-white/60">Departments</dt>
                  <dd className="font-display mt-1 text-3xl font-bold tabular-nums sm:text-4xl">
                    {departments.length}
                  </dd>
                </div>
                {totalExams > 0 && (
                  <div className="border-r border-white/15 py-4 px-4 lg:pl-5">
                    <dt className="text-xs leading-snug text-white/60">Practice exams</dt>
                    <dd className="font-display mt-1 text-3xl font-bold tabular-nums sm:text-4xl">
                      {totalExams}
                    </dd>
                  </div>
                )}
                <div className="py-4 pl-4 lg:pl-5">
                  <dt className="text-xs leading-snug text-white/60">Fields of study</dt>
                  <dd className="font-display mt-1 text-3xl font-bold tabular-nums sm:text-4xl">
                    {groupCounts.length}
                  </dd>
                </div>
              </dl>
            )}
          </div>
        </div>
      </section>

      {/* ============================ SEARCH SHEET ============================ */}
      <section aria-label="Search blueprints" className="relative z-10 mx-auto -mt-8 max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="border border-line bg-white p-2 shadow-[0_18px_40px_-24px_rgba(33,28,70,0.45)]">
          <label htmlFor="blueprint-search" className="sr-only">
            Search departments
          </label>
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-soft"
              aria-hidden="true"
            />
            <input
              id="blueprint-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your department, e.g. Computer Science"
              autoComplete="off"
              className="w-full border-0 bg-transparent py-4 pl-12 pr-12 text-base text-ink placeholder:text-ink-soft/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:text-lg"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-2 text-ink-soft hover:text-ink"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      </section>

      {sponsor}

      {/* ============================ STEPS ============================ */}
      <section aria-labelledby="blueprint-steps" className="mx-auto mt-6 max-w-6xl px-4 sm:px-6 lg:px-8">
        <h2 id="blueprint-steps" className="sr-only">
          How to use a blueprint
        </h2>
        <ol className="grid border border-line bg-white sm:grid-cols-3">
          {STEPS.map((step, i) => (
            <li
              key={step.title}
              className="flex gap-4 border-b border-line p-5 last:border-b-0 sm:border-b-0 sm:border-r sm:last:border-r-0"
            >
              <span className="font-display shrink-0 text-3xl font-bold leading-none text-primary/30" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <p className="flex items-center gap-2 text-sm font-semibold text-ink">
                  <step.icon className="h-4 w-4 text-primary" aria-hidden="true" />
                  {step.title}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">{step.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </section>

      {/* ============================ SPECIFICATION INDEX ============================ */}
      <section aria-labelledby="blueprint-departments" className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="blueprint-departments" className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
              Department index
            </h2>
            {!error && departments.length > 0 && (
              <p className="mt-1.5 text-sm text-ink-soft" aria-live="polite">
                {shownCount === departments.length
                  ? `${departments.length} ${departments.length === 1 ? "department has" : "departments have"} a published blueprint`
                  : `Showing ${shownCount} of ${departments.length} departments`}
              </p>
            )}
          </div>
          {(query || group) && (
            <button
              type="button"
              onClick={clearFilters}
              className="border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink"
            >
              Clear filters
            </button>
          )}
        </div>

        {showGroupFilter && !error && (
          <div className="-mx-4 mb-6 overflow-x-auto px-4 sm:mx-0 sm:px-0">
            <div className="flex min-w-max gap-6 border-b border-line" role="group" aria-label="Filter by field">
              <FilterTab active={group === null} onClick={() => setGroup(null)}>
                All fields <span className="text-ink-soft/70 tabular-nums">{departments.length}</span>
              </FilterTab>
              {groupCounts.map((g) => (
                <FilterTab key={g.name} active={group === g.name} onClick={() => setGroup(g.name)}>
                  {g.name} <span className="text-ink-soft/70 tabular-nums">{g.count}</span>
                </FilterTab>
              ))}
            </div>
          </div>
        )}

        {error ? (
          <div className="flex flex-col items-start gap-4 border border-red-200 bg-red-50 p-6 sm:flex-row sm:items-center">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center border border-red-200 bg-white text-red-600">
              <AlertTriangle className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="flex-1">
              <p className="font-semibold text-red-800">Could not load departments</p>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              Try again
            </button>
          </div>
        ) : shownCount === 0 ? (
          <div className="border border-line bg-white p-10 text-center">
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
                className="mt-3 border-b border-primary pb-0.5 text-sm font-semibold text-primary hover:border-ink hover:text-ink"
              >
                Show all departments
              </button>
            )}
          </div>
        ) : (
          <div className="border border-line bg-white px-5 py-2 sm:px-8 sm:py-4">
            {groups.map((g) => (
              <section key={g.name} className="pt-6 pb-4">
                {showGroupHeadings && (
                  <h3 className="mb-3 flex items-baseline gap-3">
                    <span className="font-display text-lg font-bold text-ink">{g.name}</span>
                    <span className="text-xs text-ink-soft tabular-nums">{g.departments.length}</span>
                    <span className="h-px flex-1 bg-line" aria-hidden="true" />
                  </h3>
                )}
                <ul className="grid gap-x-10 sm:grid-cols-2">
                  {g.departments.map((dept) => (
                    <li key={dept.id} className="border-b border-line last:border-b-0 sm:[&:nth-last-child(2):nth-child(odd)]:border-b-0">
                      <DepartmentRow dept={dept} />
                    </li>
                  ))}
                </ul>
              </section>
            ))}
          </div>
        )}
      </section>

      <div className="mx-auto max-w-6xl px-4 pb-14 sm:px-6 lg:px-8 [&_.rounded-3xl]:rounded-none [&_section]:mx-auto [&_section]:max-w-none [&_section]:px-0 [&_section]:pb-0">
        {children}
      </div>

      {/* ============================ PRACTICE CTA ============================ */}
      <section className="mx-auto max-w-6xl px-4 pb-16 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden bg-ink px-6 py-10 text-white sm:px-12 sm:py-12">
          <div aria-hidden="true" className="absolute left-0 top-0 h-full w-1 bg-gold" />
          <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
            <div>
              <h2 className="font-display max-w-md text-2xl font-bold leading-tight sm:text-3xl">
                Turn the blueprint into practice.
              </h2>
              <p className="mt-2 max-w-lg text-sm leading-relaxed text-white/75">
                Use your blueprint as a checklist, then test yourself with past and model exams for
                your department.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link
                href="/exams/exit-exam"
                className="inline-flex items-center gap-2 bg-gold px-5 py-3 text-sm font-bold text-ink hover:bg-gold/90"
              >
                <ListChecks className="h-4 w-4" aria-hidden="true" />
                Exit Exam practice
              </Link>
              <Link
                href="/exams/gat"
                className="inline-flex items-center gap-2 border border-white/30 px-5 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                NGAT practice
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}

function FilterTab({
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
      className={`-mb-px shrink-0 whitespace-nowrap border-b-2 pb-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 ${
        active
          ? "border-primary text-ink"
          : "border-transparent text-ink-soft hover:border-line hover:text-ink"
      }`}
    >
      {children}
    </button>
  );
}

function DepartmentRow({ dept }: { dept: DirectoryDepartment }) {
  const examCount = departmentExamCount(dept);
  return (
    <Link
      href={`/blueprint/department/${dept.id}`}
      className="group flex items-center gap-3.5 py-3.5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary"
    >
      <span
        aria-hidden="true"
        className="font-display flex h-9 w-9 shrink-0 items-center justify-center border border-line text-xs font-bold text-primary transition-colors group-hover:border-primary group-hover:bg-primary group-hover:text-white"
      >
        {departmentMonogram(dept)}
      </span>
      <span className="min-w-0 flex-1 text-[15px] font-semibold leading-snug text-ink group-hover:text-primary">
        {formatDepartmentName(departmentDisplayName(dept))}
      </span>
      <span className="shrink-0 text-right text-xs leading-snug text-ink-soft tabular-nums">
        <span className="block">
          {examCount > 0 ? `${examCount} ${examCount === 1 ? "exam" : "exams"}` : "Exams coming soon"}
        </span>
        {dept.academic_year && <span className="block text-ink-soft/70">{dept.academic_year}</span>}
      </span>
    </Link>
  );
}
