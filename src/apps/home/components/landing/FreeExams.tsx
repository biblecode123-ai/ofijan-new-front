import Link from "next/link";
import { ChevronRight } from "lucide-react";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";

export interface FreeExamLink {
  id: string;
  title: string;
  departmentName: string;
  questions: number | null;
}

/** Beside the department picker when no sample question is good enough to show. */
export default function FreeExams({ exams }: { exams: FreeExamLink[] }) {
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="#594fb6"
      role="region"
      aria-labelledby="home-free-exams"
      className="p-5 text-ink sm:p-8"
    >
      <h2 id="home-free-exams" className="font-display text-2xl font-semibold">
        Free exams to start now
      </h2>
      <ul className="mt-3">
        {exams.map((exam) => (
          <li key={exam.id} className="border-t border-line first:border-t-0">
            <Link
              href={`/exam/${exam.id}`}
              className="flex min-h-[4.5rem] items-center justify-between gap-4 py-3 hover:text-primary focus-visible:outline-3 focus-visible:outline-gold"
            >
              <span className="min-w-0">
                <span className="block text-lg font-bold leading-snug">{exam.title}</span>
                <span className="block text-ink-soft">
                  {[exam.departmentName, exam.questions ? `${exam.questions.toLocaleString("en-US")} questions` : null]
                    .filter(Boolean)
                    .join(", ")}
                </span>
              </span>
              <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
            </Link>
          </li>
        ))}
      </ul>
    </SpotlightCard>
  );
}
