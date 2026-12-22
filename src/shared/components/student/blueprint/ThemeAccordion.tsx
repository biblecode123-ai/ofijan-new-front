"use client";

import { useState } from "react";
import { ChevronDown, Layers, BookMarked } from "lucide-react";
import type { BlueprintTheme } from "@shared/lib/apiTypes";
import CourseBlueprintCard from "./CourseBlueprintCard";

interface ThemeAccordionProps {
  theme: BlueprintTheme;
  index: number;
  defaultOpen?: boolean;
}

export default function ThemeAccordion({ theme, index, defaultOpen = false }: ThemeAccordionProps) {
  const [open, setOpen] = useState(defaultOpen);
  const courses = theme.courses || [];
  const totalItems = courses.reduce((acc, c) => {
    const dist = c.itemDistribution ?? c.item_distribution;
    return acc + Number(dist?.total_items || 0);
  }, 0);

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden">
      {/* Theme header */}
      <button
        onClick={() => setOpen(!open)}
        className="w-full px-5 py-4 bg-gradient-to-r from-[#594fb6]/[0.07] to-[#7b6fd8]/[0.12] border-b border-gray-100 text-left hover:from-[#594fb6]/[0.1] hover:to-[#7b6fd8]/[0.15] transition-colors"
      >
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#594fb6] text-white text-xs font-bold shrink-0">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <h4 className="text-sm font-bold text-gray-900">{theme.name || `Theme ${index + 1}`}</h4>
            <div className="flex items-center gap-3 text-[11px] font-semibold text-gray-500 mt-0.5">
              <span className="inline-flex items-center gap-1">
                <BookMarked className="w-3 h-3" />
                {courses.length} course{courses.length === 1 ? "" : "s"}
              </span>
              {totalItems > 0 && (
                <span>{totalItems} items</span>
              )}
            </div>
          </div>
          <div className="flex items-center gap-3">
            {/* Theme share bar */}
            <div className="w-32 shrink-0 hidden sm:block">
              <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 mb-1">
                <span>Share</span>
                <span className="tabular-nums">{Number(theme.theme_share_percentage || 0)}%</span>
              </div>
              <div className="h-1.5 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] rounded-full transition-all duration-500"
                  style={{ width: `${Math.min(100, Number(theme.theme_share_percentage || 0))}%` }}
                />
              </div>
            </div>
            <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${open ? "" : "-rotate-90"}`} />
          </div>
        </div>
      </button>

      {/* Courses */}
      <div className={`${open ? "block" : "hidden"} p-4 space-y-3 print:block`}>
            {courses.length === 0 ? (
              <p className="text-xs text-gray-400 italic px-2">No courses mapped to this theme yet.</p>
            ) : (
              courses.map((course) => (
                <CourseBlueprintCard key={course.id} course={course} />
              ))
            )}
      </div>
    </div>
  );
}
