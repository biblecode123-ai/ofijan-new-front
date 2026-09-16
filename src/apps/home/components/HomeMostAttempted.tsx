"use client";

import Link from "next/link";
import { useMemo } from "react";
import { TrendingUp, Clock, ChevronRight, CalendarDays } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselPrevious,
  CarouselNext,
} from "@shared/components/ui/carousel";
import type { HomeExam } from "../lib/homeTypes";

/**
 * Compact "Most Attempted" horizontal carousel shown above the Top Departments
 * grid, keeping popular exams discoverable after the old Featured Exams block
 * was removed. Ranked by the optional `attempts` field when the backend
 * provides it; otherwise preserves the API order (stable sort).
 */
export default function HomeMostAttempted({ exams }: { exams: HomeExam[] }) {
  const ranked = useMemo(() => {
    return [...exams].sort(
      (a, b) => (b.attempts ?? 0) - (a.attempts ?? 0),
    );
  }, [exams]);

  if (ranked.length === 0) return null;

  return (
    <section className="mb-16" aria-label="Most Attempted Exams">
      <div className="flex items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="font-display text-2xl font-bold text-ink flex items-center gap-2">
            <TrendingUp className="w-6 h-6 text-primary" />
            Most Attempted
          </h2>
          <p className="text-sm text-ink-soft mt-1">
            Popular exams to practice right now
          </p>
        </div>
      </div>

      <Carousel opts={{ align: "start", loop: false }} className="group">
        <CarouselContent className="-ml-3 sm:-ml-4">
          {ranked.map((exam) => {
            const id = String(exam.id);
            const name =
              exam.exam_title || exam.name || exam.title || `Exam #${id}`;
            const count = exam.totalQuestions ?? 0;
            const duration = exam.total_time || exam.duration || 0;
            return (
              <CarouselItem
                key={id}
                className="basis-[82%] xs:basis-[60%] sm:basis-[45%] md:basis-[31%] lg:basis-[23.5%] pl-3 sm:pl-4"
              >
                <Link
                  href={`/exam/${id}/select-mode`}
                  className="group/card block h-full bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors"
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full bg-primary/10 text-primary text-xs font-semibold truncate max-w-[70%]">
                      {exam.category}
                    </span>
                    {count > 0 && (
                      <span className="text-primary font-bold text-sm shrink-0">
                        {count}
                        <span className="text-gray-400 font-medium text-xs ml-1">
                          Qs
                        </span>
                      </span>
                    )}
                  </div>
                  <h3 className="text-base font-bold text-ink mb-3 group-hover/card:text-primary transition-colors line-clamp-2 min-h-[2.5rem]">
                    {name}
                  </h3>
                  <div className="flex items-center gap-3 text-xs text-ink-soft">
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
              </CarouselItem>
            );
          })}
        </CarouselContent>

        <CarouselPrevious className="hidden sm:flex -left-4 lg:-left-6 bg-white border-line text-ink-soft hover:border-primary hover:text-primary" />
        <CarouselNext className="hidden sm:flex -right-4 lg:-right-6 bg-white border-line text-ink-soft hover:border-primary hover:text-primary" />
      </Carousel>
    </section>
  );
}
