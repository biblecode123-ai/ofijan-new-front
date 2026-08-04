"use client";

import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import Link from "next/link";
import useSWR from "swr";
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
  Lock,
  BookMarked,
  X,
  type LucideIcon,
} from "lucide-react";
import { API_BASE_URL as API_BASE } from "../lib/config";
import { blueprintAPI } from "../lib/apiClient";
import { useAuth } from "../contexts/AuthContext";
import DepartmentBlueprint from "../components/blueprint/DepartmentBlueprint";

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
// Client-only wrapper (avoids SSR hydration mismatch from SWR)
// ---------------------------------------------------------------------------

function ClientOnly({ children, fallback }: { children: ReactNode; fallback?: ReactNode }) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <>{fallback ?? null}</>;
  return <>{children}</>;
}

// ---------------------------------------------------------------------------
// Per-department blueprint availability badge (lazy, SWR-cached)
// ---------------------------------------------------------------------------

function BlueprintStatus({ departmentId }: { departmentId: number }) {
  const { data, error, isLoading } = useSWR(
    ["blueprints", "index", String(departmentId)],
    () => blueprintAPI.getDepartmentBlueprints(departmentId),
    { revalidateOnFocus: false, revalidateOnReconnect: false, dedupingInterval: 120_000, errorRetryCount: 1 }
  );

  if (isLoading) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-gray-200 bg-gray-50 text-gray-400 animate-pulse">
        Checking…
      </span>
    );
  }

  const unauthorized = (error as { status?: number } | undefined)?.status === 401;
  const count = Array.isArray(data?.data) ? data.data.length : 0;

  if (unauthorized) {
    return (
      <span
        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-amber-200 bg-amber-50 text-amber-700"
        title="Sign in to see whether this department has an official exam blueprint"
      >
        <Lock className="w-3 h-3" />
        Sign in to view
      </span>
    );
  }

  if (error) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-gray-200 bg-gray-50 text-gray-400">
        Unavailable
      </span>
    );
  }

  if (count === 0) {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-gray-200 bg-gray-50 text-gray-500">
        <BookMarked className="w-3 h-3" />
        No blueprint yet
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border border-emerald-200 bg-emerald-50 text-emerald-700">
      <BookMarked className="w-3 h-3" />
      Blueprint available
    </span>
  );
}

// ---------------------------------------------------------------------------
// Roadmap modal overlay
// ---------------------------------------------------------------------------

function RoadmapModal({ dept, onClose }: { dept: DepartmentBlueprint; onClose: () => void }) {
  const { isLoggedIn } = useAuth();

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/60 backdrop-blur-sm p-3 sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`Blueprint roadmap for ${dept.name}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-3xl my-4 rounded-2xl bg-white shadow-2xl border border-gray-100 overflow-hidden">
        {/* Modal header */}
        <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3.5 border-b border-gray-100 bg-white/95 backdrop-blur-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#594fb6] to-[#7b6fd8] text-white flex items-center justify-center shrink-0">
              <BookMarked className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-bold text-[#594fb6] uppercase tracking-wide">Department Blueprint</p>
              <h2 className="text-sm font-bold text-gray-900 truncate">{dept.name}</h2>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg border border-gray-200 text-gray-500 flex items-center justify-center hover:bg-gray-100 hover:text-gray-800 transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5">
          {!isLoggedIn ? (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 p-10 text-center">
              <div className="mx-auto mb-4 h-14 w-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <Lock className="w-7 h-7" />
              </div>
              <h3 className="text-lg font-bold text-gray-900">Sign in to view the roadmap</h3>
              <p className="text-sm text-gray-600 mt-1.5 max-w-sm mx-auto">
                The official exam blueprint for <span className="font-semibold">{dept.name}</span> is
                available to signed-in students and staff.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                <Link
                  href="/login?next=/blueprint"
                  className="px-5 py-2.5 rounded-xl bg-[#594fb6] text-white text-sm font-bold hover:bg-[#4a409d] transition-colors"
                >
                  Sign in
                </Link>
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-600 text-sm font-bold hover:bg-gray-100 transition-colors"
                >
                  Close
                </button>
              </div>
            </div>
          ) : (
            <DepartmentBlueprint department={dept} />
          )}
        </div>
      </div>
    </div>
  );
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
  const [roadmapDept, setRoadmapDept] = useState<DepartmentBlueprint | null>(null);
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
              OFFICIAL EXAM ROADMAPS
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
            The official exam roadmap for every{" "}
            <span className="bg-gradient-to-r from-yellow-300 via-amber-200 to-yellow-400 bg-clip-text text-transparent">
              department
            </span>
          </h1>
          <p className="text-base text-white/80 max-w-xl leading-relaxed">
            Explore the published curriculum blueprint of each department — the courses, chapters,
            and topics the exam draws from, with their question weights and expected item counts.
          </p>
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
              placeholder="Search departments, colleges, or categories…"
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
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3">
            {Array.from({ length: 18 }).map((_, i) => (
              <div key={i} className="bg-white border border-gray-200 rounded-xl p-4 animate-pulse">
                <div className="h-4 w-3/4 bg-gray-100 rounded mb-2" />
                <div className="h-3 w-1/2 bg-gray-100 rounded" />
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
                      <div className="flex flex-wrap items-center gap-2 mt-4">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-bold border ${categoryColor(dept.exam_category_id)}`}
                        >
                          <Icon className="w-3 h-3" />
                          {categoryName(dept.exam_category_id)}
                        </span>
                        <BlueprintStatus departmentId={dept.id} />
                      </div>
                    </div>

                    {/* Exam list */}
                    <div className="border-t border-gray-100 px-6 py-4">
                      {!(dept.exams || []).length ? (
                        <p className="text-sm text-gray-400 italic">No exams published yet.</p>
                      ) : (
                        <ul className="space-y-2.5">
                          {(dept.exams || []).slice(0, 4).map((exam) => (
                            <li key={exam.id} className="flex items-center justify-between gap-3 bg-gray-50 border border-gray-100 rounded-xl px-3.5 py-2.5">
                              <span className="text-sm font-medium text-gray-800 truncate">
                                {exam.exam_title || "Untitled Exam"}
                              </span>
                            </li>
                          ))}
                        </ul>
                      )}
                    </div>

                    {/* Footer */}
                    <div className="flex items-center justify-between border-t border-gray-100 px-6 py-3.5 bg-gray-50/50">
                      <span className="text-xs text-gray-500 font-semibold">
                        {(dept.exams || []).length} exam{(dept.exams || []).length === 1 ? "" : "s"}
                      </span>
                      <button
                        onClick={() => setRoadmapDept(dept)}
                        className="inline-flex items-center gap-1.5 text-xs text-[#594fb6] font-bold hover:gap-2.5 transition-all"
                        aria-label={`View blueprint roadmap for ${dept.name}`}
                      >
                        <BookMarked className="w-3.5 h-3.5" />
                        View Blueprint
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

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

      {/* ============================ ROADMAP MODAL ============================ */}
      {roadmapDept && <RoadmapModal dept={roadmapDept} onClose={() => setRoadmapDept(null)} />}
    </main>
  );
}
