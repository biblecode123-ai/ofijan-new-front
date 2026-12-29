"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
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
import { apiClient } from "@shared/lib/apiClient";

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

/**
 * One department as a row: full name (never cut off), exam count, and a thin
 * bar showing how much practice it has next to the best-covered department.
 */
function DepartmentRow({ department, max, isYourDepartment = false }: { department: ExitExamDepartment; max: number; isYourDepartment?: boolean }) {
  const share = max > 0 ? Math.max(4, Math.round((department.examsCount / max) * 100)) : 0;
  return (
    <li>
      <Link
        href={department.path}
        className="group block rounded-lg px-3 py-3 transition-colors hover:bg-accent focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
      >
        <span className="flex items-baseline justify-between gap-4">
          <span className="flex min-w-0 flex-wrap items-center gap-2">
            <span className="font-semibold leading-snug text-ink group-hover:text-primary-dark">{department.name}</span>
            {isYourDepartment && <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[10px] font-bold text-violet-800"><GraduationCap aria-hidden="true" className="h-3 w-3" /> Your department</span>}
          </span>
          <span className="shrink-0 text-sm tabular-nums text-ink-soft">{examLabel(department.examsCount)}</span>
        </span>
        <span aria-hidden="true" className="mt-2 block h-1 overflow-hidden rounded-full bg-line/70">
          <span className="block h-full rounded-full bg-primary/60 group-hover:bg-primary" style={{ width: `${share}%` }} />
        </span>
      </Link>
    </li>
  );
}

/** Larger tile for the departments with the most practice exams. */
function FeaturedDepartment({ department }: { department: ExitExamDepartment }) {
  const Icon = FIELD_ICONS[department.field];
  return (
    <li>
      <Link
        href={department.path}
        className="group flex h-full flex-col justify-between gap-4 rounded-2xl border border-line bg-white p-4 transition-colors hover:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 sm:gap-5 sm:p-5"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="font-display text-[0.95rem] font-bold leading-snug text-ink group-hover:text-primary-dark sm:text-lg">
            {department.name}
          </span>
          <Icon aria-hidden="true" className="mt-1 hidden h-5 w-5 shrink-0 text-primary/70 sm:block" />
        </span>
        <span className="flex items-baseline gap-1.5">
          <span className="font-display text-2xl font-extrabold tabular-nums text-primary sm:text-3xl">{department.examsCount}</span>
          <span className="text-xs text-ink-soft sm:text-sm">{department.examsCount === 1 ? "practice exam" : "practice exams"}</span>
        </span>
      </Link>
    </li>
  );
}

function RowSkeleton() {
  return (
    <ul className="grid gap-x-10 gap-y-1 md:grid-cols-2" aria-hidden="true">
      {Array.from({ length: 10 }, (_, i) => (
        <li key={i} className="px-3 py-3">
          <span className="block h-4 w-2/3 animate-pulse rounded bg-line/70" />
          <span className="mt-3 block h-1 w-full animate-pulse rounded bg-line/70" />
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
  const [myDepartmentId, setMyDepartmentId] = useState<string | null>(null);

  // Read the logged-in student's department from the profile. Guests retain
  // the public directory experience without a highlighted department.
  useEffect(() => {
    let cancelled = false;
    apiClient.auth.getProfile()
      .then((response) => {
        if (cancelled) return;
        const profile = (response?.user ?? response ?? {}) as Record<string, unknown>;
        const department = profile.department;
        const id = profile.department_id ?? (
          department && typeof department === "object"
            ? (department as Record<string, unknown>).id
            : null
        );
        if (id !== null && id !== undefined) setMyDepartmentId(String(id));
      })
      .catch(() => {
        // Guests and expired sessions simply see the public directory.
      });
    return () => { cancelled = true; };
  }, []);

  const myDepartment = useMemo(
    () => myDepartmentId ? departments.find((department) => String(department.id) === myDepartmentId) ?? null : null,
    [departments, myDepartmentId],
  );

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
      DEPARTMENT_FIELDS.map((f) => ({ field: f, items: visible.filter((d) => d.field === f && String(d.id) !== myDepartmentId) })).filter(
        (g) => g.items.length > 0,
      ),
    [visible, myDepartmentId],
  );

  const filtering = field !== "all" || q.length > 0;
  const maxExams = useMemo(() => departments.reduce((m, d) => Math.max(m, d.examsCount), 0), [departments]);
  // The six departments with the most practice, shown first when not filtering.
  const featured = useMemo(
    () => [...departments].filter((department) => String(department.id) !== myDepartmentId).sort((a, b) => b.examsCount - a.examsCount || a.name.localeCompare(b.name)).slice(0, 6),
    [departments, myDepartmentId],
  );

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
        <span className={`text-xs ${active ? "text-white/80" : "text-ink-soft"}`}>{count}</span>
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
              Each department sits its own exit exam. All of these have practice exams you can open now.
            </p>
          </div>
          <div className="relative w-full sm:max-w-sm">
            <Search aria-hidden="true" className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" />
            <label htmlFor="department-search" className="sr-only">
              Search departments
            </label>
            <input
              id="department-search"
              type="text"
              role="searchbox"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search your department, e.g. Nursing"
              className="w-full min-w-0 appearance-none rounded-xl border border-line bg-white py-3 pl-11 pr-10 text-sm text-ink placeholder:text-ink-soft shadow-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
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

        {!filtering && myDepartment && (
          <div className="mt-7 rounded-2xl border border-violet-200 bg-violet-50/70 p-4 sm:p-5">
            <div className="mb-3 flex items-center gap-2 text-sm font-bold text-violet-900">
              <GraduationCap aria-hidden="true" className="h-5 w-5" />
              Your department
            </div>
            <ul className="rounded-xl bg-white p-1 ring-1 ring-violet-200">
              <DepartmentRow department={myDepartment} max={maxExams} isYourDepartment />
            </ul>
          </div>
        )}

        <div className="mt-8">
          {loading ? (
            <RowSkeleton />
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
              <ul className="grid gap-x-10 gap-y-1 rounded-2xl bg-white p-2 ring-1 ring-line md:grid-cols-2">
                {visible.map((d) => (
                  <DepartmentRow key={d.id} department={d} max={maxExams} isYourDepartment={String(d.id) === myDepartmentId} />
                ))}
              </ul>
            </>
          ) : (
            <div className="space-y-12">
              {featured.length >= 3 && (
                <div>
                  <h3 className="font-display text-lg font-bold text-ink">Most practice available</h3>
                  <ul className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-3">
                    {featured.map((d) => (
                      <FeaturedDepartment key={d.id} department={d} />
                    ))}
                  </ul>
                </div>
              )}

              {groups.map((g) => {
                const Icon = FIELD_ICONS[g.field];
                return (
                  <div key={g.field} className="grid gap-4 lg:grid-cols-[14rem_1fr] lg:gap-10">
                    <h3 className="flex items-start gap-2.5 lg:pt-3">
                      <Icon aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-primary" />
                      <span>
                        <span className="block font-display text-lg font-bold leading-snug text-ink">{g.field}</span>
                        <span className="text-sm text-ink-soft">
                          {g.items.length} department{g.items.length === 1 ? "" : "s"}
                        </span>
                      </span>
                    </h3>
                    <ul className="grid gap-x-10 gap-y-1 rounded-2xl bg-white p-2 ring-1 ring-line md:grid-cols-2">
                      {g.items.map((d) => (
                        <DepartmentRow key={d.id} department={d} max={maxExams} />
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
