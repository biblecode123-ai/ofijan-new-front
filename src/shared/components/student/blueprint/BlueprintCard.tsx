"use client";

import { CalendarDays, Layers, ArrowRight, BookMarked } from "lucide-react";
import type { Blueprint } from "@shared/lib/apiTypes";

interface BlueprintCardProps {
  blueprint: Blueprint;
  onSelect: (id: number) => void;
}

export default function BlueprintCard({ blueprint, onSelect }: BlueprintCardProps) {
  const themeCount = blueprint.themes_count ?? blueprint.themes?.length ?? 0;

  return (
    <div className="bg-white border border-gray-200 rounded-2xl overflow-hidden hover:shadow-lg hover:border-[#594fb6]/40 transition-all group">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#594fb6]/[0.07] to-[#7b6fd8]/[0.12] px-5 py-4 border-b border-gray-100">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#594fb6] text-white flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform">
            <BookMarked className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="text-sm font-bold text-gray-900 leading-snug">
              Exit Exam Blueprint
            </h3>
            <div className="flex items-center gap-3 mt-1.5 text-[11px] font-semibold text-gray-500">
              <span className="inline-flex items-center gap-1">
                <CalendarDays className="w-3 h-3 text-[#594fb6]" />
                {blueprint.academic_year_ec || "—"}
              </span>
              {blueprint.published_date && (
                <span className="text-gray-400">Published: {blueprint.published_date}</span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="px-5 py-4">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-[#594fb6]/10 flex items-center justify-center">
              <Layers className="w-4 h-4 text-[#594fb6]" />
            </div>
            <div>
              <div className="text-lg font-bold text-gray-900 tabular-nums">{themeCount}</div>
              <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">Themes</div>
            </div>
          </div>
          {blueprint.compiled_by && (
            <span className="text-[11px] font-semibold text-gray-500">
              by {blueprint.compiled_by}
            </span>
          )}
        </div>

        <button
          onClick={() => onSelect(blueprint.id)}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#594fb6] text-white text-sm font-bold hover:bg-[#4a409d] transition-colors"
        >
          View Blueprint
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
