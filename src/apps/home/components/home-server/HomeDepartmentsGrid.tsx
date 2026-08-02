"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Building2, Search } from "lucide-react";
import type { HomeCategory, HomeDepartment } from "../../lib/homeTypes";

const PAGE_SIZE = 8;

/** Exam category tabs shown above the departments grid, keyed by backend id. */
const CATEGORY_TABS: { id: number; name: string }[] = [
  { id: 4, name: "COC" },
  { id: 5, name: "Exit Exam" },
  { id: 11, name: "Freshman Exam" },
  { id: 7, name: "GAT" },
  { id: 3, name: "Grade 12-natural" },
  { id: 10, name: "Grade 12-social" },
  { id: 2, name: "Grade 8" },
  { id: 6, name: "Job Exam" },
  { id: 1, name: "Quiz" },
];

/** Resolve the exam category name a department belongs to (by id, then via its exams). */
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
  // 2) Fall back to a category name embedded in the department's exams
  for (const exam of dept.exams ?? []) {
    const raw = (exam as unknown as { category?: unknown }).category;
    if (typeof raw === "string" && raw) return raw;
    if (raw && typeof raw === "object") {
      const name =
        (raw as { name?: string }).name ||
        (raw as { category_name?: string }).category_name;
      if (name) return name;
    }
  }
  return null;
}

export default function HomeDepartmentsGrid({
  departments,
  categories,
}: {
  departments: HomeDepartment[];
  categories: HomeCategory[];
}) {
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [activeCategoryId, setActiveCategoryId] = useState<number | null>(null);

  // Rank by exam activity: the backend exposes no per-department attempt
  // counts publicly, so the number of published exams is the closest proxy.
  const ranked = useMemo(() => {
    return [...departments]
      .sort(
        (a, b) =>
          (b.exams?.length || 0) - (a.exams?.length || 0) ||
          String(a.name || "").localeCompare(String(b.name || "")),
      )
      .map((dept) => ({ dept, categoryName: resolveCategoryName(dept, categories) }));
  }, [departments, categories]);

  const activeTab = CATEGORY_TABS.find((t) => t.id === activeCategoryId) || null;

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
  const pageItems = filtered.slice(start, start + PAGE_SIZE);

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

  if (departments.length === 0) return null;

  return (
    <div className="mb-16">
      {/* Exam category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-2 mb-6 -mx-1 px-1 scrollbar-thin">
        <button
          onClick={() => handleTabChange(null)}
          aria-pressed={activeCategoryId === null}
          className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border transition ${
            activeCategoryId === null
              ? "bg-[#594fb6] text-white border-[#594fb6] shadow-md shadow-[#594fb6]/20"
              : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]"
          }`}
        >
          All
        </button>
        {CATEGORY_TABS.map((tab) => {
          const count = departments.filter(
            (d) => String(d.exam_category_id ?? d.category_id) === String(tab.id),
          ).length;
          return (
            <button
              key={tab.id}
              onClick={() => handleTabChange(tab.id)}
              aria-pressed={activeCategoryId === tab.id}
              className={`shrink-0 px-4 py-2 rounded-full text-sm font-semibold border transition flex items-center gap-1.5 ${
                activeCategoryId === tab.id
                  ? "bg-[#594fb6] text-white border-[#594fb6] shadow-md shadow-[#594fb6]/20"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]"
              }`}
            >
              {tab.name}
              <span
                className={`text-[11px] px-1.5 py-0.5 rounded-full ${
                  activeCategoryId === tab.id
                    ? "bg-white/20 text-white"
                    : "bg-gray-100 text-gray-500"
                }`}
              >
                {count}
              </span>
            </button>
          );
        })}
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Top Departments</h2>
          <p className="text-sm text-gray-500 mt-1">
            {activeTab ? `${activeTab.name} · ` : "Ranked by exam activity · "}
            {filtered.length} departments
          </p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
          <input
            type="search"
            value={query}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search departments, colleges…"
            aria-label="Search departments"
            className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-gray-200 bg-white shadow-sm text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6] transition placeholder:text-gray-400"
          />
        </div>
      </div>

      {pageItems.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-dashed border-gray-200">
          <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 font-medium">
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
              className="mt-3 text-sm font-semibold text-[#594fb6] hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
            {pageItems.map(({ dept, categoryName }) => {
              const examCount = dept.exams?.length || 0;
              return (
                <Link
                  key={String(dept.id)}
                  href={`/exams/department/${dept.id}`}
                  className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center group-hover:scale-110 transition-transform">
                        <Building2 className="w-7 h-7 text-[#594fb6]" />
                      </div>
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                          examCount > 0
                            ? "bg-gray-100 text-gray-600"
                            : "bg-gray-50 text-gray-400"
                        }`}
                      >
                        {examCount > 0
                          ? `${examCount} ${examCount === 1 ? "exam" : "exams"}`
                          : "No exams yet"}
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">
                      {dept.name}
                    </h3>
                    {categoryName && (
                      <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-[#594fb6]/10 text-[#594fb6] text-xs font-semibold mb-3">
                        {categoryName}
                      </span>
                    )}
                    <div className="flex items-center justify-end pt-4 border-t border-gray-100 mt-2">
                      <span className="text-[#594fb6] text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                        Browse <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>

          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 mt-8">
              <p className="text-sm text-gray-500">
                Showing {start + 1}–{Math.min(start + PAGE_SIZE, filtered.length)} of{" "}
                {filtered.length} departments
              </p>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => goToPage(safePage - 1)}
                  disabled={safePage <= 1}
                  aria-label="Previous page"
                  className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:border-[#594fb6] hover:text-[#594fb6] disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {pageNumbers.map((p, idx) =>
                  p === "..." ? (
                    <span key={`ellipsis-${idx}`} className="px-1 text-gray-400 text-sm">
                      …
                    </span>
                  ) : (
                    <button
                      key={p}
                      onClick={() => goToPage(p)}
                      aria-current={p === safePage ? "page" : undefined}
                      className={`min-w-9 h-9 px-2 rounded-lg text-sm font-semibold border transition ${
                        p === safePage
                          ? "bg-[#594fb6] text-white border-[#594fb6]"
                          : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]"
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
                  className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-500 hover:border-[#594fb6] hover:text-[#594fb6] disabled:opacity-40 disabled:hover:border-gray-200 disabled:hover:text-gray-500 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
