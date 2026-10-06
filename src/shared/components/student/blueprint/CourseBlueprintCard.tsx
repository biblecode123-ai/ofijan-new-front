"use client";

import { useState } from "react";
import { BookOpen, ChevronDown, Clock, Target } from "lucide-react";
import type { BlueprintCourse } from "@shared/lib/apiTypes";
import QuestionDistribution from "./QuestionDistribution";
import OutcomeTree from "./OutcomeTree";

interface CourseBlueprintCardProps {
  course: BlueprintCourse;
}

export default function CourseBlueprintCard({ course }: CourseBlueprintCardProps) {
  const [open, setOpen] = useState(false);

  const weight = Number(course.weight_percentage || 0);
  const dist = course.itemDistribution ?? course.item_distribution;
  const totalItems = Number(dist?.total_items || 0);
  const outcomes = course.outcomes || [];

  return (
    <div className="rounded-2xl border border-gray-200 bg-white overflow-hidden shadow-sm hover:shadow-md transition-shadow">
      {/* Header */}
      <button
        onClick={() => setOpen(!open)}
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
            {totalItems > 0 && (
              <span className="inline-flex items-center gap-1">
                <Target className="w-3 h-3" /> {totalItems} items
              </span>
            )}
            <span className="text-gray-400">{outcomes.length} outcome{outcomes.length === 1 ? "" : "s"}</span>
          </div>
        </div>
        {/* Weight bar */}
        <div className="w-32 shrink-0 hidden sm:block">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-[#594fb6] to-[#7b6fd8] rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, weight)}%` }}
            />
          </div>
        </div>
        <ChevronDown
          className={`w-4 h-4 text-gray-400 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Body */}
      {open && (
        <div className="border-t border-gray-100 px-4 py-4 space-y-4">
          {/* Question distribution */}
          <QuestionDistribution distribution={dist} />

          {/* General objective */}
          {course.general_objective && (
            <div className="bg-gray-50 rounded-xl px-3 py-2.5">
              <p className="text-xs text-gray-600 leading-relaxed">
                <span className="font-bold text-gray-700">Objective: </span>
                {course.general_objective}
              </p>
            </div>
          )}

          {/* Outcomes tree */}
          {outcomes.length > 0 ? (
            <div>
              <div className="flex items-center gap-2 mb-2">
                <span className="text-[11px] font-bold text-gray-700 uppercase tracking-wide">Exam Coverage</span>
              </div>
              <OutcomeTree outcomes={outcomes} />
            </div>
          ) : (
            <p className="text-xs text-gray-400 italic">No outcomes mapped yet.</p>
          )}
        </div>
      )}
    </div>
  );
}
