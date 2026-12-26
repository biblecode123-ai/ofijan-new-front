"use client";

import Link from "next/link";
import { useMemo } from "react";
import type { HomeExam } from "../lib/homeTypes";

export default function HomeMostAttempted({ exams }: { exams: HomeExam[] }) {
  const ranked = useMemo(() => {
    return [...exams]
      .filter((exam) => (exam.attempts ?? 0) > 0)
      .sort((a, b) => (b.attempts ?? 0) - (a.attempts ?? 0))
      .slice(0, 5);
  }, [exams]);

  if (ranked.length === 0) return null;

  return (
    <section className="mb-14 sm:mb-16" aria-label="Most Attempted Exams">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold tracking-tight text-primary sm:text-3xl">Most Attempted</h2>
        <p className="mt-2 text-sm text-slate-500 sm:text-base">The exams students have attempted most often.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {ranked.map((exam) => {
          const id = String(exam.id);
          const name = exam.exam_title || exam.name || exam.title || `Exam #${id}`;
          const duration = exam.total_time || exam.duration || 0;
          const attempts = exam.attempts ?? 0;
          return (
            <Link key={id} href={`/exam/${id}/select-mode`} className="group block h-full rounded-2xl border border-[#eceaf3] bg-white p-5 text-left shadow-[0_5px_22px_rgba(31,28,68,0.06)] hover:border-primary/40">
              <p className="truncate text-xs font-semibold text-primary">{exam.category}</p>
              <h3 className="mt-3 min-h-[2.75rem] line-clamp-2 text-left text-sm font-bold text-slate-800 group-hover:text-primary sm:text-base">{name}</h3>
              <div className="mt-4 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
                {duration > 0 && <span>{duration} min</span>}
                {exam.academicYear && <span>{exam.academicYear}</span>}
                <span>{attempts.toLocaleString("en-US")} attempts</span>
              </div>
              <span className="mt-4 block text-sm font-semibold text-primary">Practice exam</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
