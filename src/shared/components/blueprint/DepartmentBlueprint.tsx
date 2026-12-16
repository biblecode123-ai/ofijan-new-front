"use client";

import { BookMarked, Layers, Printer, ShieldCheck, Sparkles, Target } from "lucide-react";
import type { Blueprint } from "../../lib/apiTypes";
import BlueprintOverviewTable from "./BlueprintOverviewTable";
import { formatDepartmentName } from "@shared/lib/departmentName";

export interface BlueprintDepartmentRef {
  id: number | string;
  name: string;
  abbreviation?: string | null;
  college?: { name?: string } | null;
}

export interface DepartmentBlueprintStats {
  themes: number;
  courses: number;
  outcomes: number;
  /** Planned questions; null when the blueprint record states none. */
  items: number | null;
  /** True when only some courses state an item count. */
  itemsPartial: boolean;
  /** Sum of course weights; null when the record states none. */
  totalWeight: number | null;
}

interface DepartmentBlueprintProps {
  department: BlueprintDepartmentRef;
  /**
   * The department's published blueprint, read on the server from the public
   * read-only endpoint. Only this one blueprint is shown, never a mix of years.
   */
  blueprint: Blueprint;
  stats: DepartmentBlueprintStats;
}

/**
 * Interactive part of a department blueprint page: the summary numbers, the
 * searchable course table with expandable learning outcomes, and Print.
 * It receives its data from the server page, so the first HTML already holds it.
 */
export default function DepartmentBlueprint({ department, blueprint, stats }: DepartmentBlueprintProps) {
  const tiles = [
    stats.themes > 0 ? { icon: Layers, label: "Themes", value: String(stats.themes), color: "text-[#594fb6] bg-[#594fb6]/10" } : null,
    { icon: BookMarked, label: "Courses", value: String(stats.courses), color: "text-blue-600 bg-blue-50" },
    stats.outcomes > 0
      ? { icon: Sparkles, label: "Learning outcomes", value: String(stats.outcomes), color: "text-emerald-600 bg-emerald-50" }
      : null,
    stats.items != null
      ? {
          icon: ShieldCheck,
          label: stats.itemsPartial ? "Planned items (some courses)" : "Planned items",
          value: String(stats.items),
          color: "text-amber-600 bg-amber-50",
        }
      : null,
    stats.totalWeight != null
      ? { icon: Target, label: "Total weight", value: `${stats.totalWeight}%`, color: "text-violet-600 bg-violet-50" }
      : null,
  ].filter((t): t is NonNullable<typeof t> => t !== null);

  return (
    <div className="space-y-4 print:space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-gray-900">{formatDepartmentName(department.name)} blueprint at a glance</h2>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-600 transition-colors hover:border-gray-300 hover:bg-gray-50 print:hidden"
        >
          <Printer className="h-3.5 w-3.5" aria-hidden="true" />
          Print
        </button>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5 print:grid-cols-5 print:gap-2">
        {tiles.map((s) => (
          <div key={s.label} className="flex flex-col rounded-xl border border-gray-200 bg-white px-4 py-3 print:py-2">
            <div className={`mb-1.5 flex h-7 w-7 items-center justify-center rounded-lg ${s.color.split(" ")[1]}`}>
              <s.icon className={`h-4 w-4 ${s.color.split(" ")[0]}`} aria-hidden="true" />
            </div>
            <dt className="order-2 text-[11px] font-semibold text-gray-500">{s.label}</dt>
            <dd className="order-1 text-xl font-bold tabular-nums text-gray-900">{s.value}</dd>
          </div>
        ))}
      </dl>

      {(blueprint.themes || []).length > 0 && <BlueprintOverviewTable blueprints={[blueprint]} />}
    </div>
  );
}
