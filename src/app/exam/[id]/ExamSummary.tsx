import Link from "next/link";
import { ChevronRight, Clock, FileQuestion, CalendarDays } from "lucide-react";
import type { PublicExamSummary } from "@shared/lib/exitExamServer";
import type { ExitExamDepartment } from "@shared/lib/exitExamDepartments";

/**
 * Server-rendered summary of a public exam: what search engines and AI tools
 * read in the first HTML, and what visitors see for the moment before the
 * exam player loads in the browser. Only facts the backend returned are shown.
 */
export default function ExamSummary({
  exam,
  department,
  headingAs: Heading = "h1",
}: {
  exam: PublicExamSummary;
  department?: ExitExamDepartment;
  /** "p" for the Suspense placeholder, so the server HTML has one h1. */
  headingAs?: "h1" | "p";
}) {
  const departmentName = department?.name ?? exam.departmentName;
  const facts = [
    exam.questions ? { icon: FileQuestion, text: `${exam.questions.toLocaleString("en-US")} questions` } : null,
    exam.durationMinutes ? { icon: Clock, text: `${exam.durationMinutes} minutes` } : null,
    exam.year ? { icon: CalendarDays, text: exam.year } : null,
  ].filter((f): f is { icon: typeof Clock; text: string } => f !== null);

  return (
    <section className="min-h-[60vh] bg-gray-50">
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-14">
        <nav aria-label="Breadcrumb" className="text-sm text-gray-500">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/exams" className="hover:text-primary">Exams</Link>
            </li>
            {department ? (
              <>
                <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
                <li>
                  <Link href={department.path} className="hover:text-primary">{department.name} Exit Exam</Link>
                </li>
              </>
            ) : null}
          </ol>
        </nav>

        <Heading className="mt-6 font-display text-3xl font-extrabold leading-tight text-gray-900 sm:text-4xl">
          {exam.title}
        </Heading>
        {departmentName ? (
          <p className="mt-2 text-base text-gray-600">{departmentName}</p>
        ) : null}

        {facts.length > 0 ? (
          <ul className="mt-6 flex flex-wrap gap-3">
            {facts.map(({ icon: Icon, text }) => (
              <li
                key={text}
                className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-sm font-medium text-gray-700 ring-1 ring-gray-200"
              >
                <Icon aria-hidden="true" className="h-4 w-4 text-primary" />
                {text}
              </li>
            ))}
          </ul>
        ) : null}

        <p className="mt-6 text-base leading-relaxed text-gray-600">
          Practise this exam on Ofijan in study mode, where you see the answer and explanation after each
          question, or as a timed test that works like the real exam and gives you a score at the end.
        </p>
      </div>
    </section>
  );
}
