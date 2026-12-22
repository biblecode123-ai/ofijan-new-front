"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  BookMarked,
  CalendarDays,
  ChevronRight,
  FileSignature,
  Layers,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Target,
  User,
} from "lucide-react";
import { useBlueprintTree } from "@features/blueprint/hooks";
import type { Blueprint, BlueprintCourse } from "@shared/lib/apiTypes";
import ThemeAccordion from "./ThemeAccordion";
import SaveAsPdfButton from "@features/blueprint/SaveAsPdfButton";

interface BlueprintTreeProps {
  /** Department id — the tree endpoint is department-scoped. */
  departmentId: number | string;
  /** Optional blueprint id (e.g. ?bp= from the list page) to preselect an academic year. */
  initialBlueprintId?: number | string | null;
}

export default function BlueprintTree({ departmentId, initialBlueprintId }: BlueprintTreeProps) {
  const { blueprints, error, isLoading, refresh } = useBlueprintTree(departmentId);
  const [activeId, setActiveId] = useState<number | string | null>(
    initialBlueprintId ?? null,
  );

  // Keep the preselect in sync with ?bp= (e.g. query-only navigation between
  // academic years), while letting year-chip clicks drive selection after that.
  useEffect(() => {
    if (initialBlueprintId != null) setActiveId(initialBlueprintId);
  }, [initialBlueprintId]);

  // Default to the first blueprint; let the user switch years when the
  // department has published more than one.
  const blueprint: Blueprint | null =
    blueprints.find((b) => String(b.id) === String(activeId)) ||
    blueprints[0] ||
    null;

  const stats = useMemo(() => {
    if (!blueprint) return { themes: 0, courses: 0, outcomes: 0, totalItems: 0 };
    const themes = blueprint.themes || [];
    const courses: BlueprintCourse[] = themes.flatMap((t) => t.courses || []);
    const totalItems = courses.reduce((acc, c) => {
      const dist = c.itemDistribution ?? c.item_distribution;
      return acc + Number(dist?.total_items || 0);
    }, 0);
    const outcomesCount = courses.reduce((acc, c) => acc + (c.outcomes?.length || 0), 0);
    return { themes: themes.length, courses: courses.length, outcomes: outcomesCount, totalItems };
  }, [blueprint]);

  if (isLoading) {
    return (
      <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center">
        <div className="mx-auto mb-4 h-10 w-10 rounded-xl bg-[#594fb6]/10 text-[#594fb6] flex items-center justify-center">
          <RefreshCw className="w-5 h-5 animate-spin" />
        </div>
        <p className="text-sm font-semibold text-gray-600">Loading the exam roadmap…</p>
        <p className="text-xs text-gray-400 mt-1">Fetching themes, courses and chapter weights.</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl border border-red-200 bg-red-50 p-8 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-red-100 text-red-600 flex items-center justify-center">
          <AlertTriangle className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-bold text-red-800">Could not load this blueprint</h4>
        <p className="text-xs text-red-700 mt-1">{error instanceof Error ? error.message : String(error)}</p>
        <button
          onClick={() => refresh()}
          className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 transition-colors"
        >
          <RefreshCw className="w-3.5 h-3.5" /> Retry
        </button>
      </div>
    );
  }

  if (!blueprint) {
    return (
      <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
        <div className="mx-auto mb-4 h-12 w-12 rounded-xl bg-gray-100 text-gray-400 flex items-center justify-center">
          <BookMarked className="w-6 h-6" />
        </div>
        <h4 className="text-sm font-bold text-gray-700">No blueprint found</h4>
        <p className="text-xs text-gray-500 mt-1 max-w-sm mx-auto">
          This department may not have a published blueprint yet.
        </p>
        <Link
          href="/student/blueprint"
          className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold text-[#594fb6] hover:underline"
        >
          Back to blueprints <ChevronRight className="w-4 h-4" />
        </Link>
      </div>
    );
  }

  const themes = blueprint.themes || [];

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs font-semibold text-gray-400">
        <Link href="/student/blueprint" className="hover:text-[#594fb6] transition-colors">
          Blueprint
        </Link>
        <ChevronRight className="w-3 h-3" />
        <span className="text-gray-700">Blueprint Details</span>
      </div>

      {/* Academic year selector (multiple blueprints per department) */}
      {blueprints.length > 1 && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Academic year:</span>
          {blueprints.map((bp) => (
            <button
              key={bp.id}
              onClick={() => setActiveId(bp.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors ${
                String(bp.id) === String(blueprint.id)
                  ? "bg-[#594fb6] text-white border-[#594fb6]"
                  : "bg-white text-gray-600 border-gray-200 hover:border-[#594fb6]/40"
              }`}
            >
              {bp.academic_year_ec || `#${bp.id}`}
            </button>
          ))}
        </div>
      )}

      {/* Header */}
      <div className="rounded-2xl border border-[#594fb6]/20 bg-gradient-to-br from-[#594fb6]/[0.06] via-white to-[#7b6fd8]/[0.08] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-xs font-bold text-[#594fb6] uppercase tracking-wider mb-1">
              <BookMarked className="w-4 h-4" />
              Official Exam Roadmap
            </div>
            <h3 className="text-xl font-bold text-gray-900">
              {blueprint.name || "Exit Exam Blueprint"}
            </h3>
          </div>
          <div className="flex flex-col items-end gap-2 text-xs font-semibold text-gray-500">
            <SaveAsPdfButton label="Save as PDF" />
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
              <CalendarDays className="w-3.5 h-3.5 text-[#594fb6]" />
              Academic year: <span className="text-gray-800">{blueprint.academic_year_ec || "—"}</span>
            </span>
            {blueprint.published_date && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
                <FileSignature className="w-3.5 h-3.5 text-[#594fb6]" />
                Published: <span className="text-gray-800">{blueprint.published_date}</span>
              </span>
            )}
            {blueprint.compiled_by && (
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white border border-gray-200">
                <User className="w-3.5 h-3.5 text-[#594fb6]" />
                Compiled by: <span className="text-gray-800">{blueprint.compiled_by}</span>
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { icon: Layers, label: "Themes", value: stats.themes, color: "text-[#594fb6] bg-[#594fb6]/10" },
          { icon: BookMarked, label: "Courses", value: stats.courses, color: "text-blue-600 bg-blue-50" },
          { icon: Sparkles, label: "Outcomes", value: stats.outcomes, color: "text-emerald-600 bg-emerald-50" },
          { icon: ShieldCheck, label: "Expected items", value: stats.totalItems, color: "text-amber-600 bg-amber-50" },
        ].map((s) => (
          <div key={s.label} className="rounded-xl border border-gray-200 bg-white px-4 py-3">
            <div className={`w-7 h-7 rounded-lg flex items-center justify-center mb-1.5 ${s.color.split(" ")[1]}`}>
              <s.icon className={`w-4 h-4 ${s.color.split(" ")[0]}`} />
            </div>
            <div className="text-xl font-bold text-gray-900 tabular-nums">{s.value}</div>
            <div className="text-[11px] font-semibold text-gray-500">{s.label}</div>
          </div>
        ))}
      </div>

      {/* Theme summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm font-semibold text-gray-600">
          {themes.length} theme{themes.length === 1 ? "" : "s"} • {stats.courses} course{stats.courses === 1 ? "" : "s"}
        </p>
      </div>

      {/* Themes */}
      <div className="space-y-4">
        {themes.map((theme, i) => (
          <ThemeAccordion key={theme.id} theme={theme} index={i} defaultOpen={i === 0} />
        ))}
      </div>

      {themes.length === 0 && (
        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-10 text-center">
          <p className="text-sm text-gray-500">No themes have been added to this blueprint yet.</p>
        </div>
      )}
    </div>
  );
}
