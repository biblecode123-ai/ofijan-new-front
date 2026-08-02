"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Building2,
  Search,
  Clock,
  Crown,
  GraduationCap,
  LayoutGrid,
  RefreshCw,
  ArrowRight,
  BookOpenCheck,
  AlertTriangle,
  Network,
  Sparkles,
  FileText,
  Briefcase,
  Target,
  ChevronLeft,
  ChevronRight,
  type LucideIcon,
} from "lucide-react";
import { API_BASE_URL as API_BASE } from "../lib/config";

// ---------------------------------------------------------------------------
// Types (mirrors GET /api/dept-list)
// ---------------------------------------------------------------------------

interface ExamBlueprint {
  id: number;
  exam_title: string;
  description?: string | null;
  total_time?: number | null;
  passing_percentage?: number | null;
  is_premium?: boolean;
  is_active?: boolean;
  category?: { id?: number; name?: string; slug?: string } | null;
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
// Category metadata (exam_category_id → name/color)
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

// ---------------------------------------------------------------------------
// Small building blocks
// ---------------------------------------------------------------------------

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
  const DEPTS_PER_PAGE = 12;

  const fetchBlueprints = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/dept-list`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      // The /dept-list endpoint returns a UTF-8 BOM-prefixed body; strip it
      // before parsing or JSON.parse (used by res.json()) throws a SyntaxError.
      const text = await res.text();
      const json = JSON.parse(text.replace(/^\uFEFF/, ""));
      const arr = Array.isArray(json) ? json : json.data || [];
      setDepartments(arr as DepartmentBlueprint[]);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to load blueprints");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBlueprints();
  }, [fetchBlueprints]);

  const stats = useMemo(() => {
    const deptCount = departments.length;
    const deptsWithExams = departments.filter((d) => (d.exams || []).length > 0).length;
    const examCount = departments.reduce((acc, d) => acc + (d.exams || []).length, 0);
    const premiumCount = departments.reduce(
      (acc, d) => acc + (d.exams || []).filter((e) => e.is_premium).length,
      0
    );
    return { deptCount, deptsWithExams, examCount, premiumCount };
  }, [departments]);

  const availableCats = useMemo(() => {
    const set = new Set<number>();
    departments.forEach((d) => {
      if (d.exam_category_id !== null && d.exam_category_id !== undefined) {
        set.add(d.exam_category_id);
      }
    });
    return Array.from(set).sort((a, b) => (CATEGORY_NAMES[a] || "").localeCompare(CATEGORY_NAMES[b] || ""));
  }, [departments]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return departments
      .filter((d) => catFilter === "all" || d.exam_category_id === catFilter)
      .filter((d) => {
        if (!q) return true;
        const hay = [
          d.name,
          d.abbreviation,
          d.college?.name,
          categoryName(d.exam_category_id),
          ...(d.exams || []).map((e) => e.exam_title),
        ]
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

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
          <div className="flex flex-col lg:flex-row lg:items-center gap-10">
            <div className="flex-1">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 border border-white/20 backdrop-blur-sm text-xs font-semibold tracking-wide mb-6">
                <Network className="w-3.5 h-3.5" />
                DEPARTMENT EXAM BLUEPRINTS
              </div>
              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight mb-4">
                Exam blueprints for every{" "}
                <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
                  department
                </span>
              </h1>
              <p className="text-lg text-white/80 max-w-2xl leading-relaxed mb-8">
                Browse the live exam structure of each department — the college it belongs to, the exam
                category it sits under, and every exam published for it with duration and passing score.
              </p>

              <div className="flex flex-wrap items-center gap-3">
                <span className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-black/20 border border-white/10 font-mono text-xs text-white/90">
                  <FileText className="w-3.5 h-3.5 text-emerald-300" />
                  {API_BASE}/dept-list
                </span>
                <button
                  onClick={fetchBlueprints}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-white/10 border border-white/20 hover:bg-white/20 transition-colors text-xs font-semibold"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
                  {loading ? "Loading…" : "Refresh"}
                </button>
              </div>
            </div>

            {/* Stat cards */}
            <div className="grid grid-cols-2 gap-4 lg:w-[26rem] shrink-0">
              {[
                { icon: Building2, label: "Departments", value: String(stats.deptCount) },
                { icon: LayoutGrid, label: "Blueprinted", value: String(stats.deptsWithExams) },
                { icon: FileText, label: "Exams", value: String(stats.examCount) },
                { icon: Crown, label: "Premium", value: String(stats.premiumCount) },
              ].map((s) => (
                <div
                  key={s.label}
                  className="group bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-4 hover:bg-white/15 transition-all hover:-translate-y-0.5"
                >
                  <s.icon className="w-5 h-5 text-yellow-300 mb-2 group-hover:scale-110 transition-transform" />
                  <div className="text-2xl font-bold">{loading ? "—" : s.value}</div>
                  <div className="text-xs text-white/70 font-medium">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <svg className="relative block w-full text-gray-50" viewBox="0 0 1440 60" fill="currentColor" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0,32 C240,64 480,0 720,16 C960,32 1200,64 1440,24 L1440,60 L0,60 Z" />
        </svg>
      </section>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
        {/* ============================ ERROR ============================ */}
        {error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4 mb-10">
            <div className="w-11 h-11 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="flex-1">
              <h2 className="font-bold text-red-800 mb-1">Could not load department blueprints</h2>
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
        <div className="flex flex-col lg:flex-row gap-4 mb-8">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value);
                setDeptPage(1);
              }}
              placeholder="Search departments, colleges, exam categories or exam titles…"
              className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent text-sm shadow-sm"
            />
          </div>
          <div className="flex gap-1.5 overflow-x-auto pb-1">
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
              </button>
            ))}
          </div>
        </div>

        {/* ============================ GRID ============================ */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {Array.from({ length: 9 }).map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-2xl p-6 animate-pulse">
                <div className="h-5 w-2/3 bg-gray-100 rounded mb-3" />
                <div className="h-3 w-1/2 bg-gray-100 rounded mb-6" />
                <div className="space-y-2">
                  <div className="h-10 bg-gray-100 rounded-xl" />
                  <div className="h-10 bg-gray-100 rounded-xl" />
                </div>
              </div>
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
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {paginatedDepts.map((dept) => {
              const exams = dept.exams || [];
              const Icon = CATEGORY_ICONS[dept.exam_category_id ?? -1] || BookOpenCheck;
              return (
                <div
                  key={dept.id}
                  className="group bg-white border border-gray-200 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all hover:-translate-y-1"
                >
                  {/* Header */}
                  <div className="p-6 pb-4">
                    <div className="flex items-start gap-4">
                      <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
                        <Icon className="w-6 h-6" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="font-bold text-gray-900 leading-snug group-hover:text-[#594fb6] transition-colors">
                          {dept.name}
                        </h3>
                        <p className="text-xs text-gray-500 mt-0.5">
                          {dept.college?.name || "—"}
                          {dept.abbreviation ? ` · ${dept.abbreviation}` : ""}
                        </p>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border mt-4 ${categoryColor(dept.exam_category_id)}`}
                    >
                      <Icon className="w-3 h-3" />
                      {categoryName(dept.exam_category_id)}
                    </span>
                  </div>

                  {/* Exam list */}
                  <div className="border-t border-gray-100 px-6 py-4">
                    {exams.length === 0 ? (
                      <p className="text-sm text-gray-400 italic">No exams published yet.</p>
                    ) : (
                      <ul className="space-y-2.5">
                        {exams.slice(0, 4).map((exam) => (
                          <li key={exam.id}>
                            <Link
                              href={`/exam/${exam.id}/select-mode`}
                              className="flex items-center justify-between gap-3 bg-gray-50 hover:bg-[#594fb6]/5 border border-gray-100 hover:border-[#594fb6]/30 rounded-xl px-3.5 py-2.5 transition-all group/exam"
                            >
                              <span className="text-sm font-medium text-gray-800 truncate">
                                {exam.exam_title || "Untitled Exam"}
                              </span>
                              <span className="flex items-center gap-2 shrink-0">
                                {exam.is_premium && (
                                  <Crown className="w-3.5 h-3.5 text-yellow-500" aria-label="Premium" />
                                )}
                                <span className="flex items-center gap-1 text-xs text-gray-500 font-semibold">
                                  <Clock className="w-3 h-3" />
                                  {exam.total_time ? `${exam.total_time}m` : "—"}
                                </span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#594fb6] opacity-0 group-hover/exam:opacity-100 transition-opacity" />
                              </span>
                            </Link>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>

                  {/* Footer */}
                  <div className="flex items-center justify-between border-t border-gray-100 px-6 py-3.5 bg-gray-50/50">
                    <span className="text-xs text-gray-500 font-semibold">
                      {exams.length} exam{exams.length === 1 ? "" : "s"}
                    </span>
                    {exams.length > 0 && (
                      <Link
                        href={`/exams/department/${dept.id}`}
                        className="text-xs text-[#594fb6] font-bold flex items-center gap-1 hover:gap-2 transition-all"
                      >
                        Open department <ArrowRight className="w-3 h-3" />
                      </Link>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination */}
          {totalDeptPages > 1 && (
            <div className="flex items-center justify-center gap-2 mt-10">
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
            <p className="text-center text-sm text-gray-500 mt-4">
              Page {safeDeptPage} of {totalDeptPages} • {filtered.length} departments
            </p>
          )}
          </>
        )}
      </div>
    </main>
  );
}
