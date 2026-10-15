"use client";

import { useCallback, useMemo, useState } from "react";
import { Building2, BookOpen, ChevronRight, Search, ChevronLeft } from "lucide-react";
import { useDepartments } from "@features/blueprint/hooks";
import { hasDepartmentBlueprint } from "@features/blueprint/constants";
import { examCategoryName, EXAM_CATEGORY_NAMES } from "@shared/lib/examCategories";
import { useExamCategories } from "@shared/hooks/useExamCategories";

const DEPTS_PER_PAGE = 20;

interface DepartmentSelectorProps {
  selectedId: number | string | null;
  onSelect: (dept: { id: number | string; name: string; college?: string | null }) => void;
}

export default function DepartmentSelector({ selectedId, onSelect }: DepartmentSelectorProps) {
  const { departments, isLoading, error } = useDepartments();
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<number | "all">("all");
  const [page, setPage] = useState(1);

  // Runtime category names (API-backed) with the static module as fallback.
  const { categories: examCategories } = useExamCategories();
  const categoryName = useCallback(
    (id: number) => examCategories.find((c) => c.id === id)?.name ?? examCategoryName(id, "Other"),
    [examCategories],
  );

  // Guarantee strictly departments that have official blueprints
  const blueprintDepts = useMemo(() => {
    return departments.filter(
      (d: any) => (d.blueprints_count != null && Number(d.blueprints_count) > 0) || hasDepartmentBlueprint(d.id),
    );
  }, [departments]);

  const availableCats = useMemo(() => {
    const set = new Set<number>();
    blueprintDepts.forEach((d: any) => {
      if (d.exam_category_id != null) set.add(d.exam_category_id);
    });
    return Array.from(set).sort((a, b) => (EXAM_CATEGORY_NAMES[a] || "").localeCompare(EXAM_CATEGORY_NAMES[b] || ""));
  }, [blueprintDepts]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    blueprintDepts.forEach((d: any) => {
      if (d.exam_category_id != null) {
        counts.set(d.exam_category_id, (counts.get(d.exam_category_id) || 0) + 1);
      }
    });
    return counts;
  }, [blueprintDepts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blueprintDepts
      .filter((d: any) => catFilter === "all" || d.exam_category_id === catFilter)
      .filter((d: any) => {
        if (!q) return true;
        return [d.name, d.department_name, d.college?.name, EXAM_CATEGORY_NAMES[d.exam_category_id]]
          .filter(Boolean)
          .join(" ")
          .toLowerCase()
          .includes(q);
      })
      .sort((a: any, b: any) => (a.name || "").localeCompare(b.name || ""));
  }, [blueprintDepts, query, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEPTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * DEPTS_PER_PAGE, safePage * DEPTS_PER_PAGE);

  // Preserved historical fallback: unknown ids render as "Other".

  // Error before loading: a failed first fetch leaves isLoading true (the
  // store keeps no cache on failure), so the failure message must win or the
  // skeleton would spin forever. With cached data a failed refresh keeps
  // serving it — only an empty list escalates to the error box.
  if (error && departments.length === 0) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
        <p className="text-sm text-red-700">Failed to load departments.</p>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-4">
        <div className="flex gap-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-8 w-20 bg-gray-100 rounded-lg animate-pulse" />
          ))}
        </div>
        <div className="h-10 bg-gray-100 rounded-xl animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
              <div className="flex items-start gap-3">
                <div className="w-9 h-9 rounded-lg bg-gray-100 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 bg-gray-100 rounded" />
                  <div className="h-3 w-1/2 bg-gray-100 rounded" />
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (departments.length === 0) {
    return (
      <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
        <Building2 className="w-10 h-10 text-gray-300 mx-auto mb-4" />
        <p className="text-gray-600 font-medium">No departments available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {/* Category tabs */}
      {availableCats.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => { setCatFilter("all"); setPage(1); }}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
              catFilter === "all"
                ? "bg-[#594fb6] text-white border-[#594fb6]"
                : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
            }`}
          >
            All
            <span className="ml-1 text-[10px] opacity-70">{departments.length}</span>
          </button>
          {availableCats.map((id) => {
            const tabName = categoryName(id);
            return (
            <button
              key={id}
              type="button"
              onClick={() => { setCatFilter(catFilter === id ? "all" : id); setPage(1); }}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                catFilter === id
                  ? "bg-[#594fb6] text-white border-[#594fb6]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
              }`}
            >
              {tabName}
              <span className="ml-1 text-[10px] opacity-70">{categoryCounts.get(id) || 0}</span>
            </button>
            );
          })}
        </div>
      )}

      {/* Search */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setPage(1); }}
          placeholder="Search departments..."
          className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent"
        />
      </div>

      {/* Grid */}
      {paginated.length === 0 ? (
        <div className="bg-white border border-gray-200 rounded-2xl p-8 text-center">
          <Search className="w-8 h-8 text-gray-300 mx-auto mb-3" />
          <p className="text-sm text-gray-600">No departments match your filters.</p>
          <button onClick={() => { setQuery(""); setCatFilter("all"); }} className="mt-2 text-xs text-[#594fb6] font-semibold hover:underline">
            Clear filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {paginated.map((dept: any) => {
            const isSelected = selectedId != null && String(dept.id) === String(selectedId);
            return (
              <button
                key={dept.id}
                onClick={() => onSelect({ id: dept.id, name: dept.name || dept.department_name, college: dept.college?.name || null })}
                className={`group bg-white border rounded-xl p-4 text-left transition-all hover:-translate-y-0.5 ${
                  isSelected
                    ? "border-[#594fb6] shadow-md ring-1 ring-[#594fb6]/20"
                    : "border-gray-200 hover:border-[#594fb6]/40 hover:shadow-lg"
                }`}
              >
                <div className="flex items-start gap-3">
                  <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-transform group-hover:scale-110 ${
                    isSelected ? "bg-[#594fb6] text-white" : "bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6]"
                  }`}>
                    <BookOpen className="w-4 h-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-bold text-gray-900 leading-snug group-hover:text-[#594fb6] transition-colors line-clamp-2">
                      {dept.name || dept.department_name}
                    </h3>
                    {dept.college?.name && (
                      <p className="text-[10px] font-semibold text-gray-400 mt-0.5 truncate">
                        {dept.college.name}
                      </p>
                    )}
                  </div>
                  <ChevronRight className={`w-4 h-4 shrink-0 transition-colors ${isSelected ? "text-[#594fb6]" : "text-gray-300 group-hover:text-[#594fb6]"}`} />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <p className="text-xs text-gray-500">
            Page {safePage} of {totalPages} &middot; {filtered.length} departments
          </p>
          <div className="flex items-center gap-1.5">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={safePage === 1}
              className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
            </button>
            {Array.from({ length: totalPages }, (_, i) => i + 1)
              .filter((p) => p === 1 || p === totalPages || Math.abs(p - safePage) <= 2)
              .reduce<(number | "ellipsis")[]>((acc, p, i, arr) => {
                if (i > 0 && p - (arr[i - 1] as number) > 1) acc.push("ellipsis");
                acc.push(p);
                return acc;
              }, [])
              .map((p, i) =>
                p === "ellipsis" ? (
                  <span key={`e${i}`} className="text-xs text-gray-400 px-1">...</span>
                ) : (
                  <button
                    key={p}
                    onClick={() => setPage(p as number)}
                    className={`w-8 h-8 rounded-lg font-bold text-xs transition-all ${
                      p === safePage
                        ? "bg-[#594fb6] text-white shadow"
                        : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage === totalPages}
              className="w-8 h-8 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-xs"
            >
              <ChevronRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
