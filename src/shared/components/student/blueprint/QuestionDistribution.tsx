"use client";

import { Target, FlaskConical, Trophy } from "lucide-react";
import type { BlueprintItemDistribution } from "@shared/lib/apiTypes";

interface QuestionDistributionProps {
  distribution: BlueprintItemDistribution | null | undefined;
  compact?: boolean;
}

export default function QuestionDistribution({ distribution, compact = false }: QuestionDistributionProps) {
  if (!distribution) return null;

  const cognitive = Number(distribution.cognitive_items || 0);
  const attitude = Number(distribution.attitude_items || 0);
  const psychomotor = Number(distribution.psychomotor_items || 0);
  const total = Number(distribution.total_items || 0);

  if (total === 0) return null;

  const cognitivePct = Math.round((cognitive / total) * 100);
  const attitudePct = Math.round((attitude / total) * 100);
  const psychomotorPct = 100 - cognitivePct - attitudePct;

  const items = [
    { icon: Target, label: "Cognitive", value: cognitive, pct: cognitivePct, color: "text-[#594fb6]", bg: "bg-[#594fb6]", lightBg: "bg-[#594fb6]/10" },
    { icon: FlaskConical, label: "Attitude", value: attitude, pct: attitudePct, color: "text-emerald-600", bg: "bg-emerald-500", lightBg: "bg-emerald-50" },
    { icon: Trophy, label: "Psychomotor", value: psychomotor, pct: psychomotorPct, color: "text-amber-600", bg: "bg-amber-500", lightBg: "bg-amber-50" },
  ];

  if (compact) {
    return (
      <div className="space-y-1.5">
        {/* Stacked bar */}
        <div className="flex h-2 rounded-full overflow-hidden bg-gray-100">
          {items.map((b) =>
            b.value > 0 ? (
              <div
                key={b.label}
                className={`${b.bg} h-full transition-all duration-500`}
                style={{ width: `${b.pct}%` }}
                title={`${b.label}: ${b.value} (${b.pct}%)`}
              />
            ) : null
          )}
        </div>
        <div className="flex items-center justify-between text-[10px] font-semibold text-gray-500">
          <span>{total} questions</span>
          <div className="flex items-center gap-2">
            {items.map((b) => (
              <span key={b.label} className={b.color}>{b.value} {b.label.charAt(0)}</span>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="flex items-center gap-2 mb-2">
        <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wide">Question Distribution</span>
        <span className="text-[10px] font-semibold text-gray-400">({total} total)</span>
      </div>
      {/* Stacked bar */}
      <div className="flex h-3 rounded-full overflow-hidden bg-gray-100 mb-3">
        {items.map((b) =>
          b.value > 0 ? (
            <div
              key={b.label}
              className={`${b.bg} h-full transition-all duration-500`}
              style={{ width: `${b.pct}%` }}
              title={`${b.label}: ${b.value} items (${b.pct}%)`}
            />
          ) : null
        )}
      </div>
      {/* Legend */}
      <div className="grid grid-cols-3 gap-2">
        {items.map((b) => (
          <div key={b.label} className={`flex items-center gap-2 rounded-xl px-3 py-2 ${b.lightBg}`}>
            <b.icon className={`w-4 h-4 ${b.color}`} />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <span className="text-[10px] font-bold text-gray-600 uppercase tracking-wide">{b.label}</span>
                <span className="text-[10px] font-bold text-gray-400">{b.pct}%</span>
              </div>
              <div className="text-sm font-bold text-gray-800 tabular-nums">{b.value} items</div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
