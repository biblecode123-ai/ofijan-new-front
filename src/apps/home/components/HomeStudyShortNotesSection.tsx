"use client";

import Link from "next/link";
import { BookOpen, Sparkles, ArrowRight, Layers } from "lucide-react";

export default function HomeStudyShortNotesSection() {
  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#594fb6]/10 via-white to-[#7b6fd8]/15 border border-[#594fb6]/20 p-6 sm:p-7 shadow-md hover:shadow-lg transition-all h-full flex flex-col justify-between">
      {/* Decorative background shape */}
      <div className="absolute -top-12 -right-12 w-36 h-36 rounded-full bg-[#594fb6]/10 blur-2xl pointer-events-none" />

      <div>
        <div className="flex items-center gap-2 mb-3">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#594fb6] text-white text-xs font-bold tracking-wide shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
            New Learning Experience
          </span>
        </div>

        <h3 className="text-2xl font-bold text-gray-900 tracking-tight mb-2">
          Study Short Notes
        </h3>

        <p className="text-gray-600 text-sm leading-relaxed mb-6 font-medium">
          Quickly review important concepts from your courses.
        </p>

        {/* Feature Highlights */}
        <div className="space-y-2.5 mb-6">
          <div className="flex items-center gap-2.5 text-xs font-medium text-gray-700">
            <div className="w-5 h-5 rounded-full bg-[#594fb6]/15 flex items-center justify-center shrink-0">
              <Layers className="w-3 h-3 text-[#594fb6]" />
            </div>
            <span>Department &amp; course aligned hierarchy</span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-medium text-gray-700">
            <div className="w-5 h-5 rounded-full bg-[#594fb6]/15 flex items-center justify-center shrink-0">
              <BookOpen className="w-3 h-3 text-[#594fb6]" />
            </div>
            <span>Subtopic-level concise study summaries</span>
          </div>
        </div>
      </div>

      <div className="pt-2">
        <Link
          href="/short-notes"
          className="group inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-sm font-bold text-white shadow-md hover:bg-[#4a41a0] hover:shadow-lg transition-all"
        >
          <span>Browse Short Notes</span>
          <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
        </Link>
      </div>
    </div>
  );
}
