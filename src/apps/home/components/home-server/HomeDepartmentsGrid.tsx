"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Building2, Search } from "lucide-react";
import type { HomeCategory, HomeDepartment } from "../../lib/homeTypes";
import { EXAM_CATEGORY_LIST, gatDepartmentHref, isFocusCategoryId } from "@shared/lib/examCategories";
import { exitExamHrefMap } from "@shared/lib/exitExamDepartments";
import { useAuth } from "@shared/contexts/AuthContext";
import { formatDepartmentName } from "@shared/lib/departmentName";

const PAGE_SIZE = 8;

/** Exam category tabs shown above the departments grid, keyed by backend id
 * (kept alphabetical, as the previous hand-written list was). */
const CATEGORY_TABS: { id: number; name: string; slug: string }[] = EXAM_CATEGORY_LIST.map(
  (c) => ({ id: c.id, name: c.name, slug: c.slug }),
).sort((a, b) => a.name.localeCompare(b.name));

/** Only these exam categories may appear as tabs on the home departments
 * grid — everything else (Grade 12, Job Exam, Quiz, Freshman, Remedial, …)
 * is filtered out below. Matched on slug first, then name, so backend
 * renames like "NGAT/GAT" still resolve. */
function isAllowedCategoryTab(tab: { name: string; slug?: string }): boolean {
  const slug = String(tab.slug ?? "").toLowerCase();
  const name = String(tab.name ?? "").toLowerCase();
  if (name.includes("national graduate admission test")) return false;
  return (
    slug === "exit-exam" ||
    slug === "gat" ||
    slug.includes("gat") ||
    name.includes("exit") ||
    name.includes("gat")
  );
}/** Resolve the exam category name a department belongs to (by id, then precomputed fallback). */
function resolveCategoryName(
  dept: HomeDepartment,
  categories: HomeCategory[],
): string | null {
  // 1) Direct match on the department's category id
  const catId = dept.exam_category_id ?? dept.category_id;
  if (catId != null) {
    const found = categories.find((c) => String(c.id) === String(catId));
    if (found?.name) return found.name;
  }
  // 2) Precomputed fallback extracted server-side from the department's exams
  return dept.category_name;
}

export default function HomeDepartmentsGrid({
  departments,
  categories,
}: {
  departments: HomeDepartment[];
  categories: HomeCategory[];
}) {
  const { user } = useAuth();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);
  // Exit exam departments link straight to their readable /exams/exit-exam/{slug} page.
  const exitExamPaths = useMemo(() => exitExamHrefMap(departments), [departments]);

  // Departments arrive pre-filtered to exam-bearing ones; rank by exam count
  // (the backend exposes no per-department attempt counts publicly). Empty
  // departments (0 exams) would be dead links, so they never render.
  const ranked = useMemo(() => {
    const userDeptId = user?.department_id;
    // Ofijan is only for the exit exam and NGAT: hide departments of other
    // categories (ones with no category recorded stay, to be safe).
    let filteredDepts = [...departments].filter((dept) => {
      if (!(dept.exams_count > 0)) return false;
      const cat = dept.exam_category_id ?? dept.category_id;
      return cat == null || cat === "" || isFocusCategoryId(Number(cat));
    });

    // If user is logged in, show only their department
    if (userDeptId) {
      filteredDepts = filteredDepts.filter(
        (dept) => String(dept.id) === String(userDeptId)
      );
    }

    return filteredDepts
      .sort((a, b) => {
        // Sort: User's department first (relevant if not already filtered to just one)
        const aIsUserDept = userDeptId && String(a.id) === String(userDeptId);
        const bIsUserDept = userDeptId && String(b.id) === String(userDeptId);
        if (aIsUserDept && !bIsUserDept) return -1;
        if (!aIsUserDept && bIsUserDept) return 1;

        // Then by exam count
        return (
          b.exams_count - a.exams_count ||
          String(a.name || "").localeCompare(String(b.name || ""))
        );
      })
      .map((dept) => ({
        dept,
        categoryName: resolveCategoryName(dept, categories),
      }));
  }, [departments, categories, user?.department_id]);

  // Reuse the categories already fetched and serialized by the homepage
  // server loader. A second no-store /exam-categories request here duplicated
  // the same data on every homepage visit; ISR refreshes this prop regularly.
  const serverTabs = categories
    .map((c) => ({ id: Number(c.id), name: c.name, slug: c.slug }))
    .filter((c) => Number.isFinite(c.id) && isAllowedCategoryTab(c));
  const tabs: { id: number; name: string; slug?: string }[] =
    serverTabs.length > 0 ? serverTabs : CATEGORY_TABS.filter(isAllowedCategoryTab);
  const activeTab = tabs.find((t) => t.id === activeCategoryId) || null;


  // Filter by the selected exam category tab, then by search query.
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return ranked.filter(({ dept, categoryName }) => {
      if (activeCategoryId != null) {
        const catId = dept.exam_category_id ?? dept.category_id;
        if (String(catId) !== String(activeCategoryId)) return false;
      }
      if (!q) return true;
      const college = (dept.college as { name?: string } | undefined)?.name || "";
      return [dept.name, college, categoryName].some((part) =>
        part?.toLowerCase().includes(q),
      );
    });
  }, [ranked, query, activeCategoryId]);

  const handleTabChange = (id: number | null) => {
    setActiveCategoryId(id);
    setPage(1);
  };

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  const end = start + PAGE_SIZE;

  const goToPage = (p: number) => setPage(Math.min(Math.max(1, p), totalPages));

  const handleSearch = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  // Windowed page numbers: always show first/last, current ±1, with ellipses.
  const pageNumbers: (number | "...")[] = useMemo(() => {
    const nums: number[] = [];
    for (let p = 1; p <= totalPages; p++) nums.push(p);
    if (nums.length <= 7) return nums;
    const window = new Set<number>([1, totalPages, safePage - 1, safePage, safePage + 1]);
    const result: (number | "...")[] = [];
    let prev = 0;
    for (const p of nums) {
      if (!window.has(p)) continue;
      if (prev && p - prev > 1) result.push("...");
      result.push(p);
      prev = p;
    }
    return result;
  }, [totalPages, safePage]);

  if (ranked.length === 0) return null;

  const renderDepartmentRows = () => {
  return (
    <section aria-label="Exam discovery" className="mb-12 sm:mb-16">
      {/* Exam category tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        <button
          onClick={() => handleTabChange(null)}
          aria-pressed={activeCategoryId === null}
          className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
            activeCategoryId === null
              ? "border-primary bg-primary text-white"
              : "border-line bg-white text-ink-soft hover:border-primary/50 hover:text-primary"
          }`}
        >
          All
        </button>
        {tabs.map((tab) => {
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              aria-pressed={activeCategoryId === tab.id}
              className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                activeCategoryId === tab.id
                  ? "border-primary bg-primary text-white"
                  : "border-line bg-white text-ink-soft hover:border-primary/50 hover:text-primary"
              }`}
            >
              {tab.name}
            </button>
          );
        })}
      </div>

      <div className="mb-6 flex flex-col gap-4 border-b border-line pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            {activeCategoryId === 7
              ? "NGAT/GAT exam providers"
              : activeCategoryId === 5
                ? "Exit Exam departments"
                : "Exit Exam departments and NGAT/GAT providers"}
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink-soft">
            {activeCategoryId === 7
              ? `${filtered.length} NGAT/GAT exam provider${filtered.length === 1 ? "" : "s"}`
              : activeCategoryId === 5
                ? `${filtered.length} Exit Exam department${filtered.length === 1 ? "" : "s"}`
                : `${filtered.filter(({ dept }) => Number(dept.exam_category_id ?? dept.category_id) === 5).length} Exit Exam departments · ${filtered.filter(({ dept }) => Number(dept.exam_category_id ?? dept.category_id) === 7).length} NGAT/GAT provider${filtered.filter(({ dept }) => Number(dept.exam_category_id ?? dept.category_id) === 7).length === 1 ? "" : "s"}`}
          </p>
        </div>
        <div className="relative w-full sm:w-80">
          <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4.5 w-4.5 -translate-y-1/2 text-ink-soft" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search departments or providers…"
            aria-label="Search departments or NGAT/GAT providers"
            className="w-full min-w-0 appearance-none rounded-full border border-line bg-white py-3 pl-11 pr-4 text-sm text-ink outline-none placeholder:text-ink-soft/70 focus:border-primary focus:ring-2 focus:ring-primary/10"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white p-12 text-center">
          <Building2 className="mx-auto mb-3 h-10 w-10 text-ink-soft/40" />
          <p className="font-medium text-ink">
            {query
              ? `No departments match “${query}”`
              : activeTab
                ? `No departments in ${activeTab.name} yet`
                : "No departments found"}
          </p>
          {(query || activeTab) && (
            <button
              onClick={() => {
                handleSearch("");
                handleTabChange(null);
              }}
              className="mt-3 text-sm font-semibold text-primary hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {/* Every department link stays in the HTML so crawlers and
                no-JS visitors can reach all of them; pagination only hides
                the cards outside the current page. */}
            {filtered.map(({ dept, categoryName }, index) => {
              const onPage = index >= start && index < end;
              return (
                <Link
                  key={String(dept.id)}
                  href={exitExamPaths.get(String(dept.id)) ?? gatDepartmentHref(dept) ?? `/exams/department/${dept.id}`}
                  hidden={!onPage}
                  className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 text-left transition-colors hover:border-primary/45"
                >
                  {categoryName ? (
                    <span className="inline-flex max-w-full self-start truncate rounded-full bg-accent px-2.5 py-1 text-xs font-semibold text-primary">
                      {categoryName}
                    </span>
                  ) : null}
                  <h3 className="mt-3 line-clamp-2 min-h-[2.75rem] text-left text-base font-bold leading-snug text-ink group-hover:text-primary">
                    {formatDepartmentName(dept.name)}
                  </h3>
                  <p className="mt-2 text-sm text-ink-soft">
                    {dept.exams_count.toLocaleString("en-US")} practice {dept.exams_count === 1 ? "exam" : "exams"} available
                  </p>
                  <div className="mt-auto pt-4">
                    <div className="flex items-center justify-between border-t border-line pt-3">
                      <span className="text-sm font-semibold text-primary">Discover</span>
                      <ChevronRight className="h-4 w-4 text-primary transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="mt-8 flex flex-col items-center justify-between gap-3 sm:flex-row">
              <p className="text-sm text-ink-soft">
                Showing {start + 1}–{Math.min(end, filtered.length)} of{" "}
                {filtered.length} departments
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {pageNumbers.map((p, idx) =>
                  p === "..." ? (
                    <span key={`ellipsis-${idx}`} className="px-1 text-sm text-ink-soft">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      aria-current={p === safePage ? "page" : undefined}
                      className={`h-9 min-w-9 rounded-full border px-2 text-sm font-semibold transition ${
                        p === safePage
                          ? "border-primary bg-primary text-white"
                          : "border-line bg-white text-ink-soft hover:border-primary/50 hover:text-primary"
                      }`}
                    >
                      {p}
                    </button>
                  ),
                )}
                <button
                  onClick={() => goToPage(safePage + 1)}
                  disabled={safePage >= totalPages}
                  aria-label="Next page"
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-line bg-white text-ink transition hover:border-primary hover:text-primary disabled:opacity-40 disabled:hover:border-line disabled:hover:text-ink"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
  };

  return renderDepartmentRows();
}
