"use client";

import Link from "next/link";
import { useMemo } from "react";
import { TrendingUp, Clock, ChevronRight, CalendarDays, Users } from "lucide-react";
import type { HomeExam } from "../lib/homeTypes";

/**
 * "Most Attempted" grid — top 5 exams ranked by real completed attempts.
 * Responsive: 1 col mobile → 2 xs → 3 md → 4 lg → 5 xl.
 * Cards use subtle shadows and refined typography for visual hierarchy.
 * Hidden entirely when the backend provides no attempt data.
 */
export default function HomeMostAttempted({ exams }: { exams: HomeExam[] }) {
  const ranked = useMemo(() => {
    return [...exams]
      .filter((e) => (e.attempts ?? 0) > 0)
      .sort((a, b) => (b.attempts ?? 0) - (a.attempts ?? 0))
      .slice(0, 5);
  }, [exams]);

  if (ranked.length === 0) return null;

  return (
    <section className="mb-12 sm:mb-16" aria-label="Most Attempted Exams">
      <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
              <TrendingUp className="w-5 h-5 text-primary" />
            </span>
            Most Attempted
          </h2>
          <p className="text-sm sm:text-base text-ink-soft mt-1.5 ml-[46px]">
            Top {ranked.length} exams — ranked by real student attempts
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
        {ranked.map((exam, idx) => {
          const id = String(exam.id);
          const name = exam.exam_title || exam.name || exam.title || `Exam #${id}`;
          const duration = exam.total_time || exam.duration || 0;
          const attempts = exam.attempts ?? 0;
          return (
            <Link
              key={id}
              href={`/exam/${id}/select-mode`}
              className="group/card block h-full bg-white rounded-xl p-5 border border-line shadow-sm hover:shadow-md hover:shadow-primary/8 hover:border-primary/40 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-3 gap-2">
                <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary/8 text-primary text-xs font-semibold truncate min-w-0">
                  {exam.category}
                </span>
                {attempts > 0 && (
                  <span
                    className="inline-flex items-center gap-1 rounded-md bg-gold/10 text-amber-700 px-1.5 py-0.5 text-xs font-bold shrink-0"
                    title={`${attempts} completed ${attempts === 1 ? "attempt" : "attempts"}`}
                  >
                    <Users className="w-3 h-3" />
                    <span className="tabular-nums">{attempts}</span>
                  </span>
                )}
              </div>
              <h3 className="text-sm sm:text-base font-bold text-ink mb-3 group-hover/card:text-primary transition-colors line-clamp-2 min-h-[2.5rem]">
                {name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-ink-soft flex-wrap">
                {duration > 0 && (
                  <span className="flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5" />
                    {duration} min
                  </span>
                )}
                {exam.academicYear && (
                  <span
                    className="inline-flex items-center gap-1 rounded-full bg-slate-50 border border-line px-2 py-0.5 text-slate-600 font-medium"
                    title="Academic year"
                  >
                    <CalendarDays className="w-3 h-3 text-slate-400" />
                    {exam.academicYear}
                  </span>
                )}
                <span className="text-primary font-semibold ml-auto flex items-center gap-1 group-hover/card:gap-2 transition-all">
                  Practice <ChevronRight className="w-4 h-4" />
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
