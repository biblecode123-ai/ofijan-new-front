"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookMarked,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  FileSignature,
  Layers,
  Lock,
  LogIn,
  Printer,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  User,
} from "lucide-react";
import useSWR from "swr";
import { blueprintAPI } from "../../lib/apiClient";
import type { Blueprint, BlueprintCourse } from "../../lib/apiTypes";
import BlueprintProgress from "./BlueprintProgress";
import BlueprintCourseCard from "./BlueprintCourseCard";

export interface BlueprintDepartmentRef {
  id: number | string;
  name: string;
  abbreviation?: string | null;
  college?: { name?: string } | null;
}

interface DepartmentBlueprintProps {
  department: BlueprintDepartmentRef;
}

const treeKey = (deptId: number | string) => ["blueprints", "tree", String(deptId)];

export default function DepartmentBlueprint({ department }: DepartmentBlueprintProps) {
  const pathname = usePathname();
  const loginHref = pathname ? `/login?redirect=${encodeURIComponent(pathname)}` : "/login";
  const [collapsedThemes, setCollapsedThemes] = useState<Set<string | number>>(new Set());
  const [expandAll, setExpandAll] = useState(true);

  const {
    data: treeResponse,
    error,
    isLoading,
    isValidating,
    mutate,
  } = useSWR(treeKey(department.id), () => blueprintAPI.getDepartmentTree(department.id), {
    revalidateOnFocus: false,
    revalidateOnReconnect: false,
    errorRetryCount: 1,
    dedupingInterval: 60_000,
  });

  const blueprints = useMemo<Blueprint[]>(() => treeResponse?.data || [], [treeResponse]);

  const active = useMemo(() => {
    const sorted = [...blueprints].sort((a, b) => {
      const aTime = a.published_date || a.created_at || "";
      const bTime = b.published_date || b.created_at || "";
      return String(bTime).localeCompare(String(aTime));
    });
    return sorted[0] || null;
  }, [blueprints]);

  const stats = useMemo(() => {
    const themes = active?.themes || [];
    const courses: BlueprintCourse[] = themes.flatMap((t) => t.courses || []);
    const totalItems = courses.reduce((acc, c) => acc + Number(c.item_distribution?.total_items || 0), 0);
    const outcomesCount = courses.reduce((acc, c) => acc + (c.outcomes?.length || 0), 0);
    const totalWeight = courses.reduce((acc, c) => acc + Number(c.weight_percentage || 0), 0);
    return { themes: themes.length, courses: courses.length, totalItems, outcomesCount, totalWeight };
  }, [active]);

  const status = error && typeof error === "object" ? (error as { status?: number }).status : undefined;
  const unauthorized = status === 401 || status === 403;

  const toggleTheme = (id: string | number) => {
    setCollapsedThemes((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAllThemes = () => {
    if (expandAll) {
      const allIds = new Set((active?.themes || []).map((t) => t.id));
      setCollapsedThemes(allIds);
    } else {
      setCollapsedThemes(new Set());
    }
    setExpandAll(!expandAll);
  };

  const handlePrint = () => {
    window.print();
  };

  const header = (
    <div className="rounded-2xl border border-[#594fb6]/20 bg-gradient-to-br from-[#594fb6]/[0.06] via-white to-[#7b6fd8]/[0.08] p-5 print:border-0 print:bg-white">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-gray-400 mb-4">
        <Link href="/blueprint" className="hover:text-[#594fb6] transition-colors">
          Blueprints
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-700">{department.name}</span>
      </div>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-[#594fb6] uppercase tracking-wider mb-1">
            <BookMarked className="w-4 h-4" />
            Official Exam Roadmap
          </div>
          <h3 className="text-xl font-bold text-gray-900">{department.name}</h3>
          <p className="text-sm text-gray-500 mt-0.5">
            {department.abbreviation ? department.abbreviation : ""}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white border border-gray-200 text-gray-600 hover:bg-gray-50 hover:border-gray-300 transition-colors text-xs font-semibold"
          >
            <Printer className="w-3.5 h-3.5" />
            Print
          </button>
          {active && (
            <div className="flex flex-col items-end gap-1.5 text-xs font-semibold text-gray-500">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
                <CalendarDays className="w-3.5 h-3.5 text-[#594fb6]" />
                Academic year: <span className="text-gray-800">{active.academic_year_ec || "—"}</span>
              </span>
              {active.published_date && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
                  <FileSignature className="w-3.5 h-3.5 text-[#594fb6]" />
                  Published: <span className="text-gray-800">{active.published_date}</span>
                </span>
              )}
              {active.compiled_by && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
                  <User className="w-3.5 h-3.5 text-[#594fb6]" />
                  Compiled by: <span className="text-gray-800">{active.compiled_by}</span>
                </span>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4 print:space-y-2">
      {header}

      {/* Stats strip */}
      {active && !error && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 print:grid-cols-5 print:gap-2">
          {[
            { icon: Layers, label: "Themes", value: stats.themes, color: "text-[#594fb6] bg-[#594fb6]/10" },
            { icon: BookMarked, label: "Courses", value: stats.courses, color: "text-blue-600 bg-blue-50" },
            { icon: Sparkles, label: "Outcomes", value: stats.outcomesCount, color: "text-emerald-600 bg-emerald-50" },
            { icon: ShieldCheck, label: "Expected items", value: stats.totalItems, color: "text-amber-600 bg-amber-50" },
            { icon: Target, label: "Total weight", value: `${stats.totalWeight}%`, color: "text-violet-600 bg-violet-50" },
          ].map((s) => (
            <div key={s.label} className="rounded-xl border border-gray-200 bg-white px-4 py-3 print:py-2">
              <div className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${s.color.split(" ")[1]}`}>
                <s.icon className={`w-4 h-4 ${s.color.split(" ")[0]}`} />
              </div>
              <div className="text-xl font-bold text-gray-900 tabular-nums">{s.value}</div>
              <div className="text-[11px] font-semibold text-gray-500">{s.label}</div>
            </div>
          ))}
        </div>
      )}

      {/* Expand/Collapse controls */}
      {!isLoading && !error && active && (active.themes || []).length > 0 && (
        <div className="flex items-center justify-between">
          <p className="text-sm font-semibold text-gray-600">
            {(active.themes || []).length} theme{(active.themes || []).length === 1 ? "" : "s"} • {stats.courses} course{stats.courses === 1 ? "" : "s"}
          </p>
          <button
            onClick={toggleAllThemes}
            className="text-xs font-semibold text-[#594fb6] hover:underline flex items-center gap-1"
          >
            <ChevronDown className={`w-3.5 h-3.5 transition-transform ${expandAll ? "" : "-rotate-90"}`} />
            {expandAll ? "Collapse all" : "Expand all"}
          </button>
        </div>
      )}

      {isLoading && (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
          <div className="mx-auto mb-4 h-10 w-10 rounded-xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center">
            <RefreshCw className="w-5 h-5 animate-spin" />
          </div>
          <p className="text-sm font-semibold text-gray-600">Loading the exam roadmap…</p>
          <p className="text-xs text-gray-400 mt-1">Fetching themes, courses and chapter weights.</p>
        </div>
      )}

      {!isLoading && unauthorized && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
            <Lock className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-amber-800">Sign in to view this blueprint</h4>
          <p className="text-xs text-amber-700 mt-1 max-w-sm mx-auto">
            Department blueprints are available to signed-in students and staff.
          </p>
          <Link
            href={loginHref}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold hover:bg-amber-700 transition-colors"
          >
            <LogIn className="w-3.5 h-3.5" /> Sign in
          </Link>
        </div>
      )}

      {!isLoading && error && !unauthorized && (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
          <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <h4 className="text-sm font-bold text-red-800">Could not load this blueprint</h4>
          <p className="text-xs text-red-700 mt-1">{error instanceof Error ? error.message : String(error)}</p>
          <button
            onClick={() => mutate()}
            className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors"
          >
            <RefreshCw className="w-3.5 h-3.5" /> Retry
          </button>
        </div>
      )}

      {!isLoading && !error && blueprints.length === 0 && (
        <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
          <div className="p-6 text-center border-b border-gray-100">
            <div className="mx-auto mb-3 h-12 w-12 rounded-xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center">
              <BookMarked className="w-6 h-6" />
            </div>
            <h4 className="text-sm font-bold text-gray-800">No blueprint published yet</h4>
            <p className="text-xs text-gray-500 mt-1 max-w-md mx-auto">
              The official exam roadmap for <span className="font-semibold text-gray-700">{department.name}</span> has not been published. Here&apos;s a preview of what it will include:
            </p>
          </div>

          {/* Theme preview table */}
          <div className="p-4">
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Themes Overview</p>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-xs">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">#</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Theme Name</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Share %</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Courses</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-2.5 text-gray-300">{i}</td>
                      <td className="px-3 py-2.5 text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-gray-300">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Course details preview table */}
          <div className="p-4 border-t border-gray-100">
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Course Details</p>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-xs min-w-[700px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Code</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Course Name</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Weight</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Hours</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Items</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Cognitive</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Attitude</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Psychomotor</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Outcomes</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-2.5 text-gray-300">CS10{i}</td>
                      <td className="px-3 py-2.5 text-gray-300">Course name</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—%</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Outcomes preview */}
          <div className="p-4 border-t border-gray-100">
            <p className="text-[11px] font-bold text-gray-500 uppercase tracking-wider mb-2">Learning Outcomes per Course</p>
            <div className="overflow-x-auto rounded-xl border border-gray-200">
              <table className="w-full text-xs min-w-[600px]">
                <thead>
                  <tr className="bg-gray-50 border-b border-gray-200">
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Chapter</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Topic</th>
                    <th className="px-3 py-2.5 text-left font-bold text-gray-600">Objective Statement</th>
                    <th className="px-3 py-2.5 text-center font-bold text-gray-600">Share %</th>
                  </tr>
                </thead>
                <tbody>
                  {[1, 2, 3].map((i) => (
                    <tr key={i} className="border-b border-gray-100 last:border-0">
                      <td className="px-3 py-2.5 text-gray-300">Chapter {i}</td>
                      <td className="px-3 py-2.5 text-gray-300">Topic name</td>
                      <td className="px-3 py-2.5 text-gray-300">Objective statement...</td>
                      <td className="px-3 py-2.5 text-center text-gray-300">—%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {!isLoading && !error && active && (
        <div className="space-y-4 print:space-y-2">
          {(active.themes || []).map((theme, tIndex) => {
            const isCollapsed = collapsedThemes.has(theme.id);
            const themeCourses = theme.courses || [];
            const themeItems = themeCourses.reduce((acc, c) => acc + Number(c.item_distribution?.total_items || 0), 0);

            return (
              <div key={theme.id} className="rounded-2xl border border-gray-200 bg-white overflow-hidden print:border print:rounded-xl">
                {/* Theme header */}
                <button
                  onClick={() => toggleTheme(theme.id)}
                  className="w-full px-4 py-3.5 bg-gradient-to-r from-[#594fb6]/[0.07] to-[#7b6fd8]/[0.12] border-b border-gray-100 text-left hover:from-[#594fb6]/[0.1] hover:to-[#7b6fd8]/[0.15] transition-colors"
                >
                  <div className="flex flex-wrap items-center gap-3">
                    <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-[#594fb6] text-white text-xs font-bold shrink-0">
                      {tIndex + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <h4 className="text-sm font-bold text-gray-900">{theme.name || `Theme ${tIndex + 1}`}</h4>
                      <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500">
                        {themeCourses.length > 0 && (
                          <span>{themeCourses.length} course{themeCourses.length === 1 ? "" : "s"}</span>
                        )}
                        {themeItems > 0 && (
                          <span>{themeItems} items</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      <div className="w-40 shrink-0 hidden sm:block">
                        <BlueprintProgress
                          value={Number(theme.theme_share_percentage || 0)}
                          size="sm"
                          label="Share"
                          color="bg-gradient-to-r from-[#594fb6] to-[#7b6fd8]"
                        />
                      </div>
                      <ChevronDown
                        className={`w-4 h-4 text-gray-400 transition-transform ${isCollapsed ? "-rotate-90" : ""}`}
                      />
                    </div>
                  </div>
                </button>

                {/* Courses */}
                {!isCollapsed && (
                  <div className="p-3 sm:p-4 space-y-3">
                    {themeCourses.length === 0 ? (
                      <p className="text-xs text-gray-400 italic px-2">No courses mapped to this theme yet.</p>
                    ) : (
                      themeCourses.map((course) => (
                        <BlueprintCourseCard key={course.id} course={course} />
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {!isLoading && error && (
        <p className="text-center text-xs text-gray-400">
          {isValidating ? "Retrying…" : ""}
        </p>
      )}
    </div>
  );
}
