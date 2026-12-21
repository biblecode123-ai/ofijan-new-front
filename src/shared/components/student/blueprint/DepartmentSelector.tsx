"use client";

import { useCallback, useMemo, useState } from "react";
import { Building2, BookOpen, ChevronRight, Search, ChevronLeft, X, SlidersHorizontal } from "lucide-react";
import { useDepartments } from "@features/blueprint/hooks";
import { hasDepartmentBlueprint } from "@features/blueprint/constants";
import { examCategoryName, EXAM_CATEGORY_NAMES } from "@shared/lib/examCategories";
import { useExamCategories } from "@shared/hooks/useExamCategories";
import { formatDepartmentName } from "@shared/lib/departmentName";

const DEPTS_PER_PAGE = 18;

interface DepartmentSelectorProps {
  selectedId: number | string | null;
  onSelect: (dept: { id: number | string; name: string; college?: string | null }) => void;
}

export default function DepartmentSelector({ selectedId, onSelect }: DepartmentSelectorProps) {
  const { departments, isLoading, error } = useDepartments();
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<number | "all">("all");
  const [page, setPage] = useState(1);
  const { categories: examCategories } = useExamCategories();

  const categoryName = useCallback(
    (id: number) => examCategories.find((c) => c.id === id)?.name ?? examCategoryName(id, "Other"),
    [examCategories],
  );

  const blueprintDepts = useMemo(() => departments.filter(
    (d: any) => (d.blueprints_count != null && Number(d.blueprints_count) > 0) || hasDepartmentBlueprint(d.id),
  ), [departments]);

  const availableCats = useMemo(() => {
    const ids = new Set<number>();
    blueprintDepts.forEach((d: any) => { if (d.exam_category_id != null) ids.add(d.exam_category_id); });
    return Array.from(ids)
      .filter((id) => categoryName(id).trim().toLowerCase() !== "coc")
      .sort((a, b) => categoryName(a).localeCompare(categoryName(b)));
  }, [blueprintDepts, categoryName]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    blueprintDepts.forEach((d: any) => {
      if (d.exam_category_id != null) counts.set(d.exam_category_id, (counts.get(d.exam_category_id) || 0) + 1);
    });
    return counts;
  }, [blueprintDepts]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return blueprintDepts
      .filter((d: any) => catFilter === "all" || d.exam_category_id === catFilter)
      .filter((d: any) => !q || [d.name, d.department_name, d.college?.name, EXAM_CATEGORY_NAMES[d.exam_category_id]].filter(Boolean).join(" ").toLowerCase().includes(q))
      .sort((a: any, b: any) => (a.name || a.department_name || "").localeCompare(b.name || b.department_name || ""));
  }, [blueprintDepts, query, catFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / DEPTS_PER_PAGE));
  const safePage = Math.min(page, totalPages);
  const paginated = filtered.slice((safePage - 1) * DEPTS_PER_PAGE, safePage * DEPTS_PER_PAGE);

  if (error && departments.length === 0) return (
    <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center"><p className="font-semibold text-red-800">Departments could not be loaded</p><p className="mt-1 text-sm text-red-600">Refresh the page and try again.</p></div>
  );

  if (isLoading) return (
    <div className="rounded-3xl border border-slate-200 bg-white p-5 shadow-sm sm:p-7">
      <div className="mb-5 h-11 max-w-xl animate-pulse rounded-xl bg-slate-100" />
      <div className="mb-6 flex gap-2">{[1,2,3,4].map((n) => <div key={n} className="h-9 w-24 animate-pulse rounded-full bg-slate-100" />)}</div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{Array.from({length:9}, (_,i) => <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-100" />)}</div>
    </div>
  );

  if (departments.length === 0) return (
    <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center"><Building2 className="mx-auto h-10 w-10 text-slate-300" /><p className="mt-3 font-semibold text-slate-700">No departments available.</p></div>
  );

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-[0_12px_45px_-30px_rgba(15,23,42,0.35)]">
      <div className="border-b border-slate-100 p-5 sm:p-7">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <div><div className="flex items-center gap-2 text-sm font-bold text-slate-900"><SlidersHorizontal className="h-4 w-4 text-indigo-600" /> Browse departments</div><p className="mt-1 text-xs text-slate-500">Filter by exam type or search by programme name.</p></div>
          <div className="relative w-full lg:max-w-md">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input type="search" value={query} onChange={(e) => {setQuery(e.target.value);setPage(1);}} placeholder="Search departments..." aria-label="Search departments" className="h-12 w-full rounded-xl border border-slate-200 bg-slate-50 pl-11 pr-10 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-indigo-400 focus:bg-white focus:ring-4 focus:ring-indigo-100" />
            {query && <button type="button" onClick={() => {setQuery("");setPage(1);}} aria-label="Clear search" className="absolute right-3 top-1/2 -translate-y-1/2 rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"><X className="h-4 w-4" /></button>}
          </div>
        </div>
        {availableCats.length > 0 && <div className="mt-6 flex flex-wrap gap-2">
          <button type="button" onClick={() => {setCatFilter("all");setPage(1);}} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${catFilter === "all" ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-600/20" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700"}`}>All <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${catFilter === "all" ? "bg-white/20" : "bg-slate-100"}`}>{blueprintDepts.length}</span></button>
          {availableCats.map((id) => <button key={id} type="button" onClick={() => {setCatFilter(catFilter === id ? "all" : id);setPage(1);}} className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-bold transition ${catFilter === id ? "border-indigo-600 bg-indigo-600 text-white shadow-sm shadow-indigo-600/20" : "border-slate-200 bg-white text-slate-600 hover:border-indigo-300 hover:text-indigo-700"}`}>{categoryName(id)} <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${catFilter === id ? "bg-white/20" : "bg-slate-100"}`}>{categoryCounts.get(id) || 0}</span></button>)}
        </div>}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 bg-slate-50/80 px-5 py-3 text-xs sm:px-7"><p className="font-medium text-slate-500">Showing <strong className="text-slate-800">{filtered.length === 0 ? 0 : (safePage - 1) * DEPTS_PER_PAGE + 1}–{Math.min(safePage * DEPTS_PER_PAGE, filtered.length)}</strong> of <strong className="text-slate-800">{filtered.length}</strong> departments</p>{(query || catFilter !== "all") && <button type="button" onClick={() => {setQuery("");setCatFilter("all");setPage(1);}} className="font-bold text-indigo-700 hover:text-indigo-900">Clear all filters</button>}</div>

      <div className="p-5 sm:p-7">
        {paginated.length === 0 ? <div className="rounded-2xl border border-dashed border-slate-200 px-5 py-14 text-center"><Search className="mx-auto h-8 w-8 text-slate-300" /><h3 className="mt-3 font-bold text-slate-800">No matching departments</h3><p className="mt-1 text-sm text-slate-500">Try another search term or remove a filter.</p><button type="button" onClick={() => {setQuery("");setCatFilter("all");setPage(1);}} className="mt-4 rounded-xl bg-indigo-50 px-4 py-2 text-sm font-bold text-indigo-700 hover:bg-indigo-100">Reset filters</button></div> : (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {paginated.map((dept: any) => {
              const isSelected = selectedId != null && String(dept.id) === String(selectedId);
              const name = formatDepartmentName(dept.name || dept.department_name);
              return <button key={dept.id} type="button" aria-pressed={isSelected} onClick={() => onSelect({id:dept.id,name:dept.name || dept.department_name,college:dept.college?.name || null})} className={`group relative flex min-h-32 items-start gap-4 rounded-2xl border p-4 text-left transition duration-200 hover:-translate-y-0.5 hover:shadow-lg focus:outline-none focus:ring-4 focus:ring-indigo-100 sm:p-5 ${isSelected ? "border-indigo-500 bg-indigo-50/70 shadow-md ring-1 ring-indigo-200" : "border-slate-200 bg-white hover:border-indigo-300"}`}>
                <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition ${isSelected ? "bg-indigo-600 text-white" : "bg-slate-100 text-indigo-700 group-hover:bg-indigo-100"}`}><BookOpen className="h-5 w-5" /></span>
                <span className="min-w-0 flex-1"><span className="block pr-2 text-sm font-extrabold leading-5 text-slate-900 transition group-hover:text-indigo-700">{name}</span>{dept.college?.name && <span className="mt-2 block text-xs leading-5 text-slate-500">{dept.college.name}</span>}<span className={`mt-3 inline-flex items-center gap-1 text-xs font-bold ${isSelected ? "text-indigo-700" : "text-slate-400 group-hover:text-indigo-600"}`}>{isSelected ? "Selected" : "View blueprint"} <ChevronRight className="h-3.5 w-3.5" /></span></span>
                {isSelected && <span className="absolute right-3 top-3 h-2 w-2 rounded-full bg-indigo-600" />}
              </button>;
            })}
          </div>
        )}
        {totalPages > 1 && <div className="mt-7 flex flex-col gap-3 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-between"><p className="text-xs text-slate-500">Page <strong className="text-slate-800">{safePage}</strong> of <strong className="text-slate-800">{totalPages}</strong></p><div className="flex items-center gap-2"><button type="button" onClick={() => setPage((p) => Math.max(1,p-1))} disabled={safePage === 1} aria-label="Previous page" className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40"><ChevronLeft className="h-4 w-4" /> Previous</button><button type="button" onClick={() => setPage((p) => Math.min(totalPages,p+1))} disabled={safePage === totalPages} aria-label="Next page" className="inline-flex h-9 items-center gap-1 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-600 transition hover:border-indigo-300 hover:text-indigo-700 disabled:cursor-not-allowed disabled:opacity-40">Next <ChevronRight className="h-4 w-4" /></button></div></div>}
      </div>
    </div>
  );
}
