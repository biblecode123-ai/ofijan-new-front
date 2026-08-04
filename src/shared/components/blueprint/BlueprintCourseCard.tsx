"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, Clock, FlaskConical, Target, Trophy } from "lucide-react";
import type { BlueprintCourse } from "../../lib/apiTypes";
import BlueprintProgress from "./BlueprintProgress";
import BlueprintChapter from "./BlueprintChapter";

interface BlueprintCourseCardProps {
  course: BlueprintCourse;
  defaultOpen?: boolean;
}

export default function BlueprintCourseCard({ course, defaultOpen = false }: BlueprintCourseCardProps) {
  const [open, setOpen] = useState(defaultOpen);

  const weight = Number(course.weight_percentage || 0);
  const dist = course.itemDistribution ?? course.item_distribution;
  const items = Number(dist?.total_items || 0);
  const cognitive = Number(dist?.cognitive_items || 0);
  const attitude = Number(dist?.attitude_items || 0);
  const psychomotor = Number(dist?.psychomotor_items || 0);

  // Group outcomes by chapter (from the nested chapter relation).
  const outcomes = course.outcomes || [];
  const chapters = new Map<string, { name: string; order?: number | null; outcomes: typeof outcomes }>();
  for (const outcome of outcomes) {
    const chapter = outcome.chapter;
    const key = chapter?.name || "Other";
    const entry = chapters.get(key) || { name: key, order: chapter?.order_index ?? null, outcomes: [] };
    entry.outcomes.push(outcome);
    chapters.set(key, entry);
  }
  const chapterList = Array.from(chapters.values()).sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  const hasChapters = chapterList.length > 0;

  const itemBreakdown = [
    { icon: Target, label: "Cognitive", value: cognitive, color: "text-[#594fb6] bg-[#594fb6]/10" },
    { icon: FlaskConical, label: "Attitude", value: attitude, color: "text-emerald-600 bg-emerald-50" },
    { icon: Trophy, label: "Psychomotor", value: psychomotor, color: "text-amber-600 bg-amber-50" },
  ];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="w-full flex items-center gap-3 p-4 text-left hover:bg-gray-50/60 transition-colors"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#594fb6]/10 to-[#7b6fd8]/25 text-[#594fb6] flex items-center justify-center shrink-0">
          <BookOpen className="w-5 h-5" />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            {course.course?.code && (
              <span className="px-1.5 py-0.5 rounded-md bg-gray-100 border border-gray-200 text-[10px] font-mono font-bold text-gray-500 uppercase">
                {course.course.code}
              </span>
            )}
            <h4 className="text-sm font-bold text-gray-900 truncate">
              {course.course?.name || "Untitled course"}
            </h4>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-semibold text-gray-500">
            {weight > 0 && (
              <span className="inline-flex items-center gap-1">
                <span className="text-[#594fb6]">{weight}%</span> weight
              </span>
            )}
            {course.credit_hours ? (
              <span className="inline-flex items-center gap-1">
                <Clock className="w-3 h-3" /> {course.credit_hours} hr{course.credit_hours === 1 ? "" : "s"}
              </span>
            ) : null}
            {items > 0 && (
              <span className="inline-flex items-center gap-1">
                <Target className="w-3 h-3" /> {items} items
              </span>
            )}
            <span className="text-gray-400">{outcomes.length} outcome{outcomes.length === 1 ? "" : "s"}</span>
          </div>
        </div>
        <div className="w-40 shrink-0 hidden sm:block">
          <BlueprintProgress value={weight} size="sm" label="Weight" showValue={false} />
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Body */}
      {open && (
        <div className="border-t border-gray-100 px-4 py-4">
          {/* Item distribution */}
          {items > 0 && (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 mb-4">
              {itemBreakdown.map((b) => (
                <div
                  key={b.label}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 ${b.color.split(" ")[1]}`}
                >
                  <b.icon className={`w-4 h-4 ${b.color.split(" ")[0]}`} />
                  <div>
                    <div className="text-sm font-bold text-gray-800 tabular-nums">{b.value}</div>
                    <div className="text-[10px] font-semibold text-gray-500 uppercase tracking-wide">{b.label}</div>
                  </div>
                </div>
              ))}
            </div>
          )}

          {course.general_objective && (
            <p className="text-xs text-gray-600 leading-relaxed mb-3">
              <span className="font-bold text-gray-700">Objective: </span>
              {course.general_objective}
            </p>
          )}

          {hasChapters ? (
            <div className="space-y-2">
              {chapterList.map((ch) => (
                <BlueprintChapter
                  key={ch.name}
                  name={ch.name}
                  outcomes={ch.outcomes}
                  orderIndex={ch.order}
                />
              ))}
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">
              No chapters or topics have been mapped to this course yet.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
