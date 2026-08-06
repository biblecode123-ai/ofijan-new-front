"use client";

import { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  Target,
  FlaskConical,
  Trophy,
  Clock,
  Layers,
  BarChart3,
  Search,
} from "lucide-react";
import type { Blueprint, BlueprintTheme, BlueprintCourse } from "@shared/lib/apiTypes";
import BlueprintProgress from "./BlueprintProgress";

interface BlueprintOverviewTableProps {
  blueprints: Blueprint[];
  loading?: boolean;
}

/** Skeleton rows while loading. */
function SkeletonRow() {
  return (
    <tr className="border-b border-gray-100 animate-pulse">
      <td className="px-4 py-3"><div className="h-4 w-36 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden md:table-cell"><div className="h-4 w-24 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-16 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden lg:table-cell"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden xl:table-cell"><div className="h-4 w-12 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden xl:table-cell"><div className="h-4 w-12 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3 hidden xl:table-cell"><div className="h-4 w-12 bg-gray-100 rounded" /></td>
      <td className="px-4 py-3"><div className="h-4 w-20 bg-gray-100 rounded" /></td>
    </tr>
  );
}

/** Placeholder rows when no blueprint data exists. */
function PlaceholderRow({ index }: { index: number }) {
  const rows = [
    { theme: "Theme 1: General Knowledge", course: "CS101 — Programming", weight: "25%", hours: "3", items: "40", cog: "25", att: "8", psy: "7" },
    { theme: "Theme 1: General Knowledge", course: "CS102 — Data Structures", weight: "20%", hours: "3", items: "35", cog: "22", att: "7", psy: "6" },
    { theme: "Theme 2: Applied Skills", course: "CS201 — Algorithms", weight: "30%", hours: "4", items: "50", cog: "30", att: "10", psy: "10" },
  ];
  const r = rows[index % rows.length];

  return (
    <tr className="border-b border-gray-50 opacity-40">
      <td className="px-4 py-2.5">
        <span className="text-xs text-gray-400 italic">{r.theme}</span>
      </td>
      <td className="px-4 py-2.5 hidden md:table-cell">
        <span className="text-xs text-gray-400">{r.course}</span>
      </td>
      <td className="px-4 py-2.5">
        <span className="text-xs text-gray-400">{r.weight}</span>
      </td>
      <td className="px-4 py-2.5 hidden lg:table-cell">
        <span className="text-xs text-gray-400">{r.hours} hrs</span>
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <span className="text-xs text-gray-400">{r.cog}</span>
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <span className="text-xs text-gray-400">{r.att}</span>
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <span className="text-xs text-gray-400">{r.psy}</span>
      </td>
      <td className="px-4 py-2.5">
        <div className="w-20 h-1.5 bg-gray-100 rounded-full" />
      </td>
    </tr>
  );
}

function ThemeHeader({ theme }: { theme: BlueprintTheme }) {
  const [open, setOpen] = useState(true);
  const courses = theme.courses || [];
  const totalWeight = courses.reduce((s, c) => s + Number(c.weight_percentage || 0), 0);
  const totalItems = courses.reduce((s, c) => {
    const dist = c.itemDistribution ?? c.item_distribution;
    return s + Number(dist?.total_items || 0);
  }, 0);

  return (
    <>
      {/* Theme header row */}
      <tr className="bg-gray-50/80 border-b border-gray-200">
        <td colSpan={8} className="px-4 py-2.5">
          <button
            onClick={() => setOpen((o) => !o)}
            className="flex items-center gap-2 w-full text-left group"
          >
            <div className="w-6 h-6 rounded-md bg-[#594fb6]/10 flex items-center justify-center shrink-0">
              <Layers className="w-3.5 h-3.5 text-[#594fb6]" />
            </div>
            <span className="text-xs font-bold text-gray-800 uppercase tracking-wide flex-1">
              {theme.name}
            </span>
            {theme.theme_share_percentage != null && (
              <span className="text-[10px] font-bold text-[#594fb6] bg-[#594fb6]/10 px-2 py-0.5 rounded-full">
                {theme.theme_share_percentage}%
              </span>
            )}
            <span className="text-[10px] font-semibold text-gray-400">
              {courses.length} course{courses.length === 1 ? "" : "s"}
            </span>
            {totalItems > 0 && (
              <span className="text-[10px] font-semibold text-gray-400">
                {totalItems} items
              </span>
            )}
            <ChevronDown className={`w-3.5 h-3.5 text-gray-400 transition-transform ${open ? "rotate-180" : ""}`} />
          </button>
        </td>
      </tr>

      {/* Course rows */}
      {open &&
        courses.map((course) => <CourseRow key={course.id} course={course} themeName={theme.name} />)}

      {/* Empty state */}
      {open && courses.length === 0 && (
        <tr className="border-b border-gray-50">
          <td colSpan={8} className="px-4 py-6 text-center">
            <BookOpen className="w-6 h-6 text-gray-300 mx-auto mb-2" />
            <p className="text-xs text-gray-400 italic">No courses mapped to this theme yet.</p>
          </td>
        </tr>
      )}
    </>
  );
}

function CourseRow({ course, themeName }: { course: BlueprintCourse; themeName: string }) {
  const weight = Number(course.weight_percentage || 0);
  const dist = course.itemDistribution ?? course.item_distribution;
  const items = Number(dist?.total_items || 0);
  const cognitive = Number(dist?.cognitive_items || 0);
  const attitude = Number(dist?.attitude_items || 0);
  const psychomotor = Number(dist?.psychomotor_items || 0);
  const outcomesCount = (course.outcomes || []).length;

  return (
    <tr className="border-b border-gray-50 hover:bg-[#594fb6]/[0.02] transition-colors group">
      <td className="px-4 py-2.5 pl-10">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/20 text-[#594fb6] flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <BookOpen className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              {course.course?.code && (
                <span className="px-1 py-0.5 rounded bg-gray-100 border border-gray-200 text-[9px] font-mono font-bold text-gray-500 uppercase">
                  {course.course.code}
                </span>
              )}
              <span className="text-xs font-bold text-gray-900 group-hover:text-[#594fb6] transition-colors truncate max-w-[200px]">
                {course.course?.name || "Untitled"}
              </span>
            </div>
          </div>
        </div>
      </td>
      <td className="px-4 py-2.5 hidden md:table-cell">
        <span className="text-[11px] text-gray-500 truncate max-w-[140px] block">{themeName}</span>
      </td>
      <td className="px-4 py-2.5">
        <span className="text-xs font-bold text-[#594fb6]">{weight > 0 ? `${weight}%` : "—"}</span>
      </td>
      <td className="px-4 py-2.5 hidden lg:table-cell">
        {course.credit_hours ? (
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <Clock className="w-3 h-3 text-gray-400" />
            {course.credit_hours}h
          </div>
        ) : (
          <span className="text-xs text-gray-400">—</span>
        )}
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <div className="flex items-center gap-1">
          <Target className="w-3 h-3 text-[#594fb6]" />
          <span className="text-xs font-semibold text-gray-700">{cognitive}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <div className="flex items-center gap-1">
          <FlaskConical className="w-3 h-3 text-emerald-500" />
          <span className="text-xs font-semibold text-gray-700">{attitude}</span>
        </div>
      </td>
      <td className="px-4 py-2.5 hidden xl:table-cell">
        <div className="flex items-center gap-1">
          <Trophy className="w-3 h-3 text-amber-500" />
          <span className="text-xs font-semibold text-gray-700">{psychomotor}</span>
        </div>
      </td>
      <td className="px-4 py-2.5">
        <div className="flex items-center gap-2">
          <div className="w-16">
            <BlueprintProgress value={weight} size="sm" showValue={false} />
          </div>
          <span className="text-[10px] font-bold text-gray-400 tabular-nums">
            {outcomesCount} oc
          </span>
        </div>
      </td>
    </tr>
  );
}

export default function BlueprintOverviewTable({
  blueprints,
  loading = false,
}: BlueprintOverviewTableProps) {
  const [query, setQuery] = useState("");

  const filteredBlueprints = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return blueprints;
    return blueprints.filter((bp) => {
      const themeMatch = (bp.themes || []).some(
        (t) =>
          t.name?.toLowerCase().includes(q) ||
          (t.courses || []).some(
            (c) =>
              c.course?.name?.toLowerCase().includes(q) ||
              c.course?.code?.toLowerCase().includes(q),
          ),
      );
      return themeMatch;
    });
  }, [blueprints, query]);

  // Aggregate stats
  const stats = useMemo(() => {
    let totalThemes = 0;
    let totalCourses = 0;
    let totalItems = 0;
    let totalOutcomes = 0;
    for (const bp of blueprints) {
      for (const theme of bp.themes || []) {
        totalThemes++;
        for (const course of theme.courses || []) {
          totalCourses++;
          const dist = course.itemDistribution ?? course.item_distribution;
          totalItems += Number(dist?.total_items || 0);
          totalOutcomes += (course.outcomes || []).length;
        }
      }
    }
    return { totalThemes, totalCourses, totalItems, totalOutcomes };
  }, [blueprints]);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="px-5 py-4 border-b border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#594fb6]/10 flex items-center justify-center">
              <BarChart3 className="w-4.5 h-4.5 text-[#594fb6]" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-gray-900">Blueprint Overview</h3>
              <p className="text-[11px] text-gray-500">
                {loading ? "Loading..." : `${filteredBlueprints.length} blueprint${filteredBlueprints.length === 1 ? "" : "s"}`}
              </p>
            </div>
          </div>
        </div>

        {/* Stats bar */}
        {!loading && blueprints.length > 0 && (
          <div className="flex flex-wrap gap-3 mb-3">
            {[
              { label: "Themes", value: stats.totalThemes, icon: Layers },
              { label: "Courses", value: stats.totalCourses, icon: BookOpen },
              { label: "Items", value: stats.totalItems, icon: Target },
              { label: "Outcomes", value: stats.totalOutcomes, icon: FlaskConical },
            ].map((s) => (
              <div key={s.label} className="flex items-center gap-1.5 bg-gray-50 rounded-lg px-2.5 py-1.5">
                <s.icon className="w-3.5 h-3.5 text-[#594fb6]" />
                <span className="text-[10px] font-bold text-gray-600 uppercase">{s.label}</span>
                <span className="text-xs font-bold text-[#594fb6] tabular-nums">{s.value}</span>
              </div>
            ))}
          </div>
        )}

        {/* Search */}
        {blueprints.length > 0 && (
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-400" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search courses, themes..."
              className="w-full pl-9 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent"
            />
          </div>
        )}
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Course / Theme</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden md:table-cell">Theme</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Weight</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden lg:table-cell">Hours</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden xl:table-cell text-center">Cog.</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden xl:table-cell text-center">Att.</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider hidden xl:table-cell text-center">Psy.</th>
              <th className="px-4 py-2.5 text-[10px] font-bold text-gray-500 uppercase tracking-wider">Weight / Outcomes</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={`sk-${i}`} />)
            ) : blueprints.length === 0 ? (
              Array.from({ length: 3 }).map((_, i) => <PlaceholderRow key={`ph-${i}`} index={i} />)
            ) : (
              filteredBlueprints.flatMap((bp) =>
                (bp.themes || []).length > 0
                  ? (bp.themes || []).map((theme) => (
                      <ThemeHeader key={`${bp.id}-${theme.id}`} theme={theme} />
                    ))
                  : [
                      <tr key={`empty-${bp.id}`} className="border-b border-gray-50">
                        <td colSpan={8} className="px-4 py-8 text-center">
                          <Layers className="w-8 h-8 text-gray-300 mx-auto mb-2" />
                          <p className="text-xs text-gray-500 font-medium">
                            No themes published in this blueprint yet.
                          </p>
                          <p className="text-[10px] text-gray-400 mt-1">
                            Themes, courses, and outcomes will appear here once an admin adds them.
                          </p>
                        </td>
                      </tr>,
                    ],
              )
            )}
          </tbody>
        </table>
      </div>

      {/* No results */}
      {!loading && blueprints.length > 0 && filteredBlueprints.length === 0 && (
        <div className="px-5 py-6 text-center border-t border-gray-100">
          <Search className="w-6 h-6 text-gray-300 mx-auto mb-2" />
          <p className="text-xs text-gray-500">No courses match &ldquo;{query}&rdquo;</p>
          <button onClick={() => setQuery("")} className="mt-1 text-[11px] font-bold text-[#594fb6] hover:underline">
            Clear search
          </button>
        </div>
      )}
    </div>
  );
}
