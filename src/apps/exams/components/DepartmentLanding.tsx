import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import DepartmentPastPapersCard from "@apps/past-papers/DepartmentPastPapersCard";
import { EXIT_EXAM_HUB_PATH, type ExitExamDepartment } from "@shared/lib/exitExamDepartments";
import { examAccess } from "@shared/lib/examAccess";
import { isFreeServerExam, type ServerExam } from "@shared/lib/exitExamServer";
import { departmentYearPath, examYearKey, groupExamsByExitYear, yearRangeLabel } from "@shared/lib/exitExamYears";
import DepartmentExamList, { AccessBadge } from "./DepartmentExamList";

/** Very short sets are not a good first exam. */
const MIN_START_QUESTIONS = 15;

const questionTotal = (exams: ServerExam[]) => exams.reduce((sum, e) => sum + (e.questions ?? 0), 0);
const format = (n: number) => n.toLocaleString("en-US");

/**
 * The top of an exit exam department page: what is here, one clear exam to
 * start with, then every exam. Rendered on the server.
 */
export default function DepartmentLanding({
  department,
  exams,
  sponsor,
}: {
  department: ExitExamDepartment;
  exams: ServerExam[];
  /** Server-rendered title sponsor block; empty unless one is sold. */
  sponsor?: ReactNode;
}) {
  const { name, path } = department;
  const years = groupExamsByExitYear(exams).map((g) => g.year);
  const range = yearRangeLabel(years);
  const free = exams.filter(isFreeServerExam);
  const total = questionTotal(exams);
  const freeTotal = questionTotal(free);
  const start = free.find((e) => (e.questions ?? 0) >= MIN_START_QUESTIONS) ?? free[0] ?? null;

  return (
    <div className="bg-white text-ink">
      <header className="bg-primary text-white">
        <div className="mx-auto max-w-7xl px-4 pb-8 pt-2 sm:px-6 sm:pb-12 sm:pt-5 lg:px-8">
          <Link
            href={EXIT_EXAM_HUB_PATH}
            className="inline-flex min-h-11 items-center gap-1 font-semibold hover:underline focus-visible:outline-3 focus-visible:outline-gold"
          >
            <ChevronLeft aria-hidden="true" className="h-5 w-5" />
            Change department
          </Link>
          <h1 className="mt-2 max-w-4xl font-display text-[1.75rem] font-bold leading-tight tracking-tight [text-wrap:balance] sm:text-5xl sm:leading-[1.12]">
            {name} Exit Exam Questions and Answers
          </h1>
          <p className="mt-3 max-w-2xl text-lg leading-relaxed">
            {exams.length > 0
              ? `Practise ${exams.length === 1 ? "this exam" : `${exams.length} past and model exams`}${range ? `, including exams from ${range}` : ""}, with answers and explanations.`
              : "New exams will appear here as soon as they are added."}
          </p>
          {total > 0 && (
            <dl className="mt-5 flex flex-wrap gap-x-8 gap-y-3">
              {[
                { label: "questions", value: total },
                { label: "free", value: freeTotal },
                { label: "Premium", value: questionTotal(exams.filter((e) => examAccess(e) === "premium")) },
              ]
                .filter((s) => s.value > 0)
                .map((s) => (
                  <div key={s.label} className="flex items-baseline gap-1.5">
                    <dt className="order-2 text-lg">{s.label}</dt>
                    <dd className="font-display text-2xl font-semibold">{format(s.value)}</dd>
                  </div>
                ))}
            </dl>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-10 px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
        {sponsor}

        {start && (
          <section aria-labelledby="department-start">
            <h2 id="department-start" className="font-display text-2xl font-semibold">
              Start here
            </h2>
            <div className="mt-3 rounded-2xl bg-mist p-5 ring-1 ring-line sm:flex sm:items-center sm:justify-between sm:gap-8 sm:p-6">
              <div>
                <div className="flex items-start justify-between gap-3 sm:justify-start">
                  <h3 className="text-xl font-bold leading-snug">{start.title}</h3>
                  <AccessBadge access="free" solid />
                </div>
                {start.questions !== null && (
                  <p className="mt-1 text-lg text-ink-soft">{format(start.questions)} questions</p>
                )}
              </div>
              <Link
                href={`/exam/${start.id}/select-mode`}
                aria-label={`Start ${start.title}`}
                className="mt-4 flex h-14 shrink-0 items-center justify-center rounded-xl bg-primary px-12 font-display text-lg font-semibold text-white hover:bg-primary-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold sm:mt-0"
              >
                Start
              </Link>
            </div>
          </section>
        )}

        <DepartmentPastPapersCard departmentId={department.id} />

        {exams.length > 0 && (
          <section aria-labelledby="department-exams">
            <h2 id="department-exams" className="font-display text-2xl font-semibold">
              All {name} exams
            </h2>
            <DepartmentExamList
              exams={exams.map((e) => ({
                id: e.id,
                title: e.title,
                questions: e.questions,
                year: examYearKey(e.year),
                access: examAccess(e),
              }))}
            />
            {years.length > 0 && (
              <p className="mt-6 flex flex-wrap items-center gap-x-5 text-lg">
                <span className="text-ink-soft">Exams by year:</span>
                {years.map((year) => (
                  <Link
                    key={year}
                    href={departmentYearPath(path, year)}
                    className="inline-flex min-h-11 items-center font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
                  >
                    {year} E.C.
                  </Link>
                ))}
              </p>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
