"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  Building2,
  FlaskConical,
  GraduationCap,
  HardHat,
  Monitor,
  Scale,
  Search,
  Sprout,
  Stethoscope,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";
import {
  DEPARTMENT_FIELDS,
  EXIT_EXAM_CATEGORY_ID,
  buildExitExamDepartmentIndex,
  type DepartmentField,
  type ExitExamDepartment,
} from "@shared/lib/exitExamDepartments";
import { useTrafficTracker } from "@shared/hooks/useTraffic";

const FIELD_ICONS: Record<DepartmentField, LucideIcon> = {
  "Health sciences": Stethoscope,
  "Business and economics": Briefcase,
  "Computing and IT": Monitor,
  "Engineering and architecture": HardHat,
  "Natural and computational sciences": FlaskConical,
  "Agriculture and veterinary science": Sprout,
  Law: Scale,
  Education: BookOpen,
  "Social sciences and humanities": Users,
  "Other programs": GraduationCap,
};

type FieldFilter = DepartmentField | "all";

/** Only departments that have at least one published exam are listed. */
function withExams(list: ExitExamDepartment[]): ExitExamDepartment[] {
  return list.filter((d) => d.examsCount > 0);
}

function examLabel(count: number): string {
  return `${count} exam${count === 1 ? "" : "s"}`;
}

function DepartmentCard({ department }: { department: ExitExamDepartment }) {
  const Icon = FIELD_ICONS[department.field];
  return (
    <li>
      <Link
        href={department.path}
        className="group flex h-full items-center gap-4 rounded-[var(--radius-card)] border border-line bg-white p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-lg hover:shadow-primary/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40"
      >
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent text-primary transition-colors group-hover:bg-primary group-hover:text-white">
          <Icon aria-hidden="true" className="h-5 w-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 font-semibold leading-snug text-ink group-hover:text-primary">
            {department.name}
          </span>
          <span className="mt-1 block text-xs font-medium text-ink-soft">{examLabel(department.examsCount)}</span>
        </span>
        <ArrowRight
          aria-hidden="true"
          className="h-4 w-4 shrink-0 text-line transition-all group-hover:translate-x-0.5 group-hover:text-primary"
        />
      </Link>
    </li>
  );
}

function CardSkeleton() {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4" aria-hidden="true">
      {Array.from({ length: 8 }, (_, i) => (
        <li key={i} className="flex items-center gap-4 rounded-[var(--radius-card)] border border-line bg-white p-4">
          <span className="h-11 w-11 shrink-0 animate-pulse rounded-xl bg-mist" />
          <span className="flex-1 space-y-2">
            <span className="block h-4 w-3/4 animate-pulse rounded bg-mist" />
            <span className="block h-3 w-1/3 animate-pulse rounded bg-mist" />
          </span>
        </li>
      ))}
    </ul>
  );
}

/**
 * Exit exam department directory: search, field filter and a card per
 * department. The list comes from the server render; if that render had no
 * data (backend briefly unreachable) it is fetched again in the browser.
 * Departments with zero exams are never shown.
 */
export default function ExitExamHub({ initialDepartments }: { initialDepartments: ExitExamDepartment[] }) {
  const [departments, setDepartments] = useState<ExitExamDepartment[]>(() => withExams(initialDepartments));
  const [loading, setLoading] = useState(initialDepartments.length === 0);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [field, setField] = useState<FieldFilter>("all");

  // Same page-view tracking the old category page sent.
  useTrafficTracker("exam", "exit-exam");

  useEffect(() => {
    if (initialDepartments.length > 0) return;
    let cancelled = false;
    // The full category list (not has_exams), so slugs settle exactly as they
    // do on the server; zero-exam departments are dropped after.
    fetch(`/api/departments?exam_category_id=${EXIT_EXAM_CATEGORY_ID}`)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(String(res.status)))))
      .then((json) => {
        if (cancelled) return;
        const raw = Array.isArray(json?.data) ? json.data : [];
        setDepartments(withExams(buildExitExamDepartmentIndex(raw)));
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialDepartments.length]);

  const fieldCounts = useMemo(() => {
    const counts = new Map<DepartmentField, number>();
    for (const d of departments) counts.set(d.field, (counts.get(d.field) ?? 0) + 1);
    return counts;
  }, [departments]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(
    () =>
      departments.filter(
        (d) =>
          (field === "all" || d.field === field) &&
          (!q || d.name.toLowerCase().includes(q) || d.rawName.toLowerCase().includes(q)),
      ),
    [departments, field, q],
  );

  // Grouped by field, in the shared field order, empty groups left out.
  const groups = useMemo(
    () =>
      DEPARTMENT_FIELDS.map((f) => ({ field: f, items: visible.filter((d) => d.field === f) })).filter(
        (g) => g.items.length > 0,
      ),
    [visible],
  );

  const filtering = field !== "all" || q.length > 0;

  const chip = (value: FieldFilter, label: string, count: number) => {
    const active = field === value;
    return (
      <button
        key={value}
        type="button"
        onClick={() => setField(value)}
        aria-pressed={active}
        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors ${
          active
            ? "border-primary bg-primary text-white"
            : "border-line bg-white text-ink-soft hover:border-primary/40 hover:text-primary"
        }`}
      >
        {label}
        <span className={`text-xs ${active ? "text-white/80" : "text-ink-soft/70"}`}>{count}</span>
      </button>
    );
  };

  return (
    <section id="departments" aria-labelledby="departments-heading" className="scroll-mt-20 bg-mist">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 id="departments-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Choose your department
            </h2>
            <p className="mt-1 text-sm text-ink-soft">
              Every department below has exit exam practice sets you can open now.
            </p>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <label htmlFor="department-search" className="sr-only">
              Search departments
            </label>
            <input
              id="department-search"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your department, e.g. Nursing"
              className="w-full rounded-xl border border-line bg-white py-3 pl-10 pr-10 text-sm text-ink placeholder:text-ink-soft/70 shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1.5 text-ink-soft hover:bg-mist hover:text-ink"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>

        {departments.length > 0 && (
          <div className="-mx-4 mt-6 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
            {chip("all", "All", departments.length)}
            {DEPARTMENT_FIELDS.filter((f) => fieldCounts.has(f)).map((f) => chip(f, f, fieldCounts.get(f) ?? 0))}
          </div>
        )}

        <div className="mt-8">
          {loading ? (
            <CardSkeleton />
          ) : failed && departments.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-line bg-white px-6 py-14 text-center">
              <Building2 aria-hidden="true" className="mx-auto h-10 w-10 text-line" />
              <p className="mt-4 font-semibold text-ink">We couldn&apos;t load the departments</p>
              <p className="mt-1 text-sm text-ink-soft">Check your connection and reload the page.</p>
            </div>
          ) : visible.length === 0 ? (
            <div className="rounded-[var(--radius-card)] border border-line bg-white px-6 py-14 text-center">
              <Search aria-hidden="true" className="mx-auto h-10 w-10 text-line" />
              <p className="mt-4 font-semibold text-ink">No department matches your search</p>
              <p className="mt-1 text-sm text-ink-soft">Try a shorter name, or clear the filters.</p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setField("all");
                }}
                className="mt-5 inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                <X aria-hidden="true" className="h-4 w-4" />
                Clear filters
              </button>
            </div>
          ) : filtering ? (
            <>
              <p className="mb-4 text-sm text-ink-soft">
                {visible.length} department{visible.length === 1 ? "" : "s"}
              </p>
              <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {visible.map((d) => (
                  <DepartmentCard key={d.id} department={d} />
                ))}
              </ul>
            </>
          ) : (
            <div className="space-y-10">
              {groups.map((g) => {
                const Icon = FIELD_ICONS[g.field];
                return (
                  <div key={g.field}>
                    <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-ink-soft">
                      <Icon aria-hidden="true" className="h-4 w-4 text-primary" />
                      {g.field}
                      <span className="font-normal normal-case tracking-normal text-ink-soft/70">
                        · {g.items.length} department{g.items.length === 1 ? "" : "s"}
                      </span>
                    </h3>
                    <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {g.items.map((d) => (
                        <DepartmentCard key={d.id} department={d} />
                      ))}
                    </ul>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
