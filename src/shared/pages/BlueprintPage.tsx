"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Search,
  RefreshCw,
  AlertTriangle,
  Network,
  BookOpenCheck,
  GraduationCap,
  Briefcase,
  Target,
  ChevronLeft,
  ChevronRight,
  Sparkles,
  LayoutGrid,
  List,
  Hash,
  type LucideIcon,
} from "lucide-react";
import { API_BASE_URL as API_BASE } from "../lib/config";

// ---------------------------------------------------------------------------
// Types (mirrors GET /api/dept-list)
// ---------------------------------------------------------------------------

interface ExamBlueprint {
  id: number;
  exam_title: string;
}

interface DepartmentBlueprint {
  id: number;
  name: string;
  abbreviation?: string | null;
  college?: { id?: number; name?: string; abbreviation?: string | null } | null;
  exam_category_id?: number | null;
  exams?: ExamBlueprint[];
}

// ---------------------------------------------------------------------------
// Category metadata
// ---------------------------------------------------------------------------

const CATEGORY_NAMES: Record<number, string> = {
  1: "Quiz",
  2: "Grade 8",
  3: "Grade 12-natural",
  4: "COC",
  5: "Exit Exam",
  6: "Job Exam",
  7: "GAT",
  10: "Grade 12-social",
  11: "Freshman Exam",
};

const CATEGORY_COLORS: Record<number, string> = {
  1: "bg-yellow-100 text-yellow-800 border-yellow-200",
  2: "bg-blue-100 text-blue-800 border-blue-200",
  3: "bg-purple-100 text-purple-800 border-purple-200",
  4: "bg-amber-100 text-amber-800 border-amber-200",
  5: "bg-red-100 text-red-800 border-red-200",
  6: "bg-orange-100 text-orange-800 border-orange-200",
  7: "bg-indigo-100 text-indigo-800 border-indigo-200",
  10: "bg-violet-100 text-violet-800 border-violet-200",
  11: "bg-teal-100 text-teal-800 border-teal-200",
};

const CATEGORY_ICONS: Record<number, LucideIcon> = {
  1: Sparkles,
  2: BookOpenCheck,
  3: GraduationCap,
  4: Building2,
  5: GraduationCap,
  6: Briefcase,
  7: Target,
  10: BookOpenCheck,
  11: GraduationCap,
};

function categoryName(id?: number | null): string {
  return (id !== null && id !== undefined && CATEGORY_NAMES[id]) || "General";
}

function categoryColor(id?: number | null): string {
  return (id !== null && id !== undefined && CATEGORY_COLORS[id]) || "bg-gray-100 text-gray-700 border-gray-200";
}

// ---------------------------------------------------------------------------
// Main page
// ---------------------------------------------------------------------------

export default function BlueprintPage() {
  const [departments, setDepartments] = useState<DepartmentBlueprint[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<number | "all">("all");
  const [deptPage, setDeptPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const DEPTS_PER_PAGE = 24;

  const fetchBlueprints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/dept-list`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const text = await res.text();
      const json = JSON.parse(text.replace(/^\uFEFF/, ""));
      const arr = Array.isArray(json) ? json : json.data || [];
      setDepartments(arr as DepartmentBlueprint[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load departments");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlueprints();
  }, [fetchBlueprints]);

  const availableCats = useMemo(() => {
    const set = new Set<number>();
    departments.forEach((d) => {
      if (d.exam_category_id !== null && d.exam_category_id !== undefined) {
        set.add(d.exam_category_id);
      }
    });
    return Array.from(set).sort((a, b) => (CATEGORY_NAMES[a] || "").localeCompare(CATEGORY_NAMES[b] || ""));
  }, [departments]);

  const categoryCounts = useMemo(() => {
    const counts = new Map<number, number>();
    departments.forEach((d) => {
      if (d.exam_category_id !== null && d.exam_category_id !== undefined) {
        counts.set(d.exam_category_id, (counts.get(d.exam_category_id) || 0) + 1);
      }
    });
    return counts;
  }, [departments]);

  const stats = useMemo(() => {
    const colleges = new Set<string>();
    departments.forEach((d) => {
      if (d.college?.name) colleges.add(d.college.name);
    });
    return {
      total: departments.length,
      categories: availableCats.length,
      colleges: colleges.size,
    };
  }, [departments, availableCats]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departments
      .filter((d) => catFilter === "all" || d.exam_category_id === catFilter)
      .filter((d) => {
        if (!q) return true;
        const hay = [d.name, d.abbreviation, d.college?.name, categoryName(d.exam_category_id)]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return hay.includes(q);
      })
      .sort((a, b) => a.name.localeCompare(b.name));
  }, [departments, query, catFilter]);

  const totalDeptPages = Math.max(1, Math.ceil(filtered.length / DEPTS_PER_PAGE));
  const safeDeptPage = Math.min(deptPage, totalDeptPages);
  const paginatedDepts = filtered.slice((safeDeptPage - 1) * DEPTS_PER_PAGE, safeDeptPage * DEPTS_PER_PAGE);

  return (
    <main className="min-h-screen bg-gray-50">
      {/* ============================ HERO ============================ */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#594fb6] via-[#4a409d] to-[#2d2a5e] text-white">
        <div
          className="absolute inset-0 opacity-[0.12]"
          style={{
            backgroundImage:
              "linear-gradient(rgba(255,255,255,0.5) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.5) 1px, transparent 1px)",
            backgroundSize: "44px 44px",
          }}
        />
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-white/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -left-16 w-80 h-80 bg-[#7b6fd8]/40 rounded-full blur-3xl" />

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
          <div className="flex items-center gap-3 mb-4">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide">
              <Network className="w-3.5 h-3.5" />
              EXAM BLUEPRINTS
            </div>
            <button
              onClick={fetchBlueprints}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
              Refresh
            </button>
          </div>
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight mb-3">
            Department{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
              Blueprints
            </span>
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Select a department to view its official exam blueprint — courses, chapters, topics, and question distribution.
          </p>

          {/* Stats bar */}
          {!loading && departments.length > 0 && (
            <div className="flex flex-wrap items-center gap-4 mt-6">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                <Hash className="w-3.5 h-3.5 text-yellow-300" />
                <span className="text-sm font-bold">{stats.total}</span>
                <span className="text-xs text-white/70">Departments</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                <Sparkles className="w-3.5 h-3.5 text-yellow-300" />
                <span className="text-sm font-bold">{stats.categories}</span>
                <span className="text-xs text-white/70">Categories</span>
              </div>
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/15">
                <Building2 className="w-3.5 h-3.5 text-yellow-300" />
                <span className="text-sm font-bold">{stats.colleges}</span>
                <span className="text-xs text-white/70">Universities</span>
              </div>
            </div>
          )}
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
        {/* ============================ ERROR ============================ */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-8">
            <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-red-800 mb-1">Could not load departments</h2>
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              onClick={fetchBlueprints}
              className="px-4 py-2 bg-red-600 text-white rounded-xl text-sm font-semibold hover:bg-red-700 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* ============================ SEARCH + FILTER ============================ */}
        <div className="flex flex-col lg:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDeptPage(1);
              }}
              placeholder="Search departments, universities, or categories…"
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm shadow-sm"
            />
          </div>
          <div className="flex items-center gap-2">
            <div className="flex gap-1.5 overflow-x-auto pb-1 flex-1">
              <button
                onClick={() => {
                  setCatFilter("all");
                  setDeptPage(1);
                }}
                className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                  catFilter === "all"
                    ? "bg-[#594fb6] text-white border-[#594fb6]"
                    : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
                }`}
              >
                All
                <span className="ml-1.5 text-[10px] opacity-70">{departments.length}</span>
              </button>
              {availableCats.map((id) => (
                <button
                  key={id}
                  onClick={() => {
                    setCatFilter(catFilter === id ? "all" : id);
                    setDeptPage(1);
                  }}
                  className={`px-3.5 py-2 rounded-lg text-xs font-bold border transition-colors whitespace-nowrap ${
                    catFilter === id
                      ? "bg-[#594fb6] text-white border-[#594fb6]"
                      : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
                  }`}
                >
                  {categoryName(id)}
                  <span className="ml-1.5 text-[10px] opacity-70">{categoryCounts.get(id) || 0}</span>
                </button>
              ))}
            </div>
            {/* View toggle */}
            <div className="hidden sm:flex items-center border border-gray-200 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode("grid")}
                className={`p-2 transition-colors ${
                  viewMode === "grid" ? "bg-[#594fb6] text-white" : "bg-white text-gray-500 hover:bg-gray-50"
                }`}
                aria-label="Grid view"
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode("list")}
                className={`p-2 transition-colors ${
                  viewMode === "list" ? "bg-[#594fb6] text-white" : "bg-white text-gray-500 hover:bg-gray-50"
                }`}
                aria-label="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* ============================ GRID ============================ */}
        {loading ? (
          <div className={viewMode === "grid" ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3" : "space-y-2"}>
            {Array.from({ length: 18 }).map((_, i) => (
              viewMode === "grid" ? (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 rounded-lg bg-gray-100" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 bg-gray-100 rounded" />
                      <div className="h-3 w-1/2 bg-gray-100 rounded" />
                    </div>
                  </div>
                  <div className="h-5 w-16 bg-gray-100 rounded-full mt-3" />
                </div>
              ) : (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse flex items-center gap-4">
                  <div className="w-10 h-10 rounded-lg bg-gray-100 shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 w-1/3 bg-gray-100 rounded" />
                    <div className="h-3 w-1/4 bg-gray-100 rounded" />
                  </div>
                  <div className="h-5 w-20 bg-gray-100 rounded-full" />
                </div>
              )
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="bg-white border border-gray-200 rounded-2xl p-12 text-center">
            <Search className="w-10 h-10 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-600 font-medium">No departments match your filters.</p>
            <button
              onClick={() => {
                setQuery("");
                setCatFilter("all");
              }}
              className="mt-3 text-sm text-[#594fb6] font-semibold hover:underline"
            >
              Clear filters
            </button>
          </div>
        ) : (
          <>
            {viewMode === "grid" ? (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
                {paginatedDepts.map((dept) => {
                  const Icon = CATEGORY_ICONS[dept.exam_category_id ?? -1] || BookOpenCheck;
                  return (
                    <Link
                      key={dept.id}
                      href={`/blueprint/department/${dept.id}`}
                      className="group bg-white border border-gray-200 rounded-xl p-4 hover:shadow-lg hover:border-[#594fb6]/40 transition-all hover:-translate-y-0.5 block"
                    >
                      <div className="flex items-start gap-3">
                        <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                          <Icon className="w-4 h-4" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-sm font-bold text-gray-900 leading-snug group-hover:text-[#594fb6] transition-colors line-clamp-2">
                            {dept.name}
                          </h3>
                          {dept.abbreviation && (
                            <p className="text-[10px] font-semibold text-gray-400 mt-0.5">{dept.abbreviation}</p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2 mt-2.5">
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border ${categoryColor(dept.exam_category_id)}`}
                        >
                          {categoryName(dept.exam_category_id)}
                        </span>
                        {dept.college?.abbreviation && (
                          <span className="text-[10px] text-gray-400 font-medium truncate">{dept.college.abbreviation}</span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-2">
                {paginatedDepts.map((dept) => {
                  const Icon = CATEGORY_ICONS[dept.exam_category_id ?? -1] || BookOpenCheck;
                  return (
                    <Link
                      key={dept.id}
                      href={`/blueprint/department/${dept.id}`}
                      className="group bg-white border border-gray-200 rounded-xl p-4 hover:shadow-lg hover:border-[#594fb6]/40 transition-all flex items-center gap-4 block"
                    >
                      <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                        <Icon className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <h3 className="text-sm font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors">
                            {dept.name}
                          </h3>
                          {dept.abbreviation && (
                            <span className="text-[10px] font-semibold text-gray-400">({dept.abbreviation})</span>
                          )}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {dept.college?.name || "No university assigned"}
                        </p>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border shrink-0 ${categoryColor(dept.exam_category_id)}`}
                      >
                        {categoryName(dept.exam_category_id)}
                      </span>
                    </Link>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalDeptPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-8">
                <button
                  onClick={() => setDeptPage((p) => Math.max(1, p - 1))}
                  disabled={safeDeptPage === 1}
                  className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                  aria-label="Previous page"
                >
                  <ChevronLeft className="w-3.5 h-3.5" />
                </button>
                {Array.from({ length: totalDeptPages }, (_, i) => i + 1).map((p) => (
                  <button
                    key={p}
                    onClick={() => setDeptPage(p)}
                    className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                      p === safeDeptPage
                        ? "bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/25"
                        : "border border-gray-200 text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    {p}
                  </button>
                ))}
                <button
                  onClick={() => setDeptPage((p) => Math.min(totalDeptPages, p + 1))}
                  disabled={safeDeptPage === totalDeptPages}
                  className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-[#594fb6] hover:text-white hover:border-[#594fb6] disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                  aria-label="Next page"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
            {totalDeptPages > 1 && (
              <p className="text-center text-sm text-gray-500 mt-3">
                Page {safeDeptPage} of {totalDeptPages} • {filtered.length} departments
              </p>
            )}
          </>
        )}
      </div>
    </main>
  );
}
