import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { EXIT_EXAM_HUB_PATH, type ExitExamDepartment, type Faq } from "@shared/lib/exitExamDepartments";
import { isFreeServerExam, type ServerExam } from "@shared/lib/exitExamServer";
import { examLinkTitle } from "@shared/lib/examLinkTitle";
import {
  departmentYearPath,
  gregorianSpan,
  yearHubPath,
  yearLabel,
} from "@shared/lib/exitExamYears";
import { AMHARIC_TEXT_CLASS } from "@shared/lib/amharicExitExam";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@shared/lib/seo";

/**
 * Server-rendered sections for the exit exam by-year pages. Everything shown
 * comes from the exams the backend lists for that year; nothing is invented.
 */

function Breadcrumb({ items }: { items: { name: string; path?: string }[] }) {
  return (
    <nav aria-label="Breadcrumb" className="text-sm text-white/70">
      <ol className="flex flex-wrap items-center gap-1.5">
        {items.map((item, i) => (
          <li key={item.name} className="flex items-center gap-1.5">
            {i > 0 && <ChevronRight aria-hidden="true" className="h-3.5 w-3.5" />}
            {item.path ? (
              <Link href={item.path} className="hover:text-white">
                {item.name}
              </Link>
            ) : (
              <span aria-current="page" className="font-medium text-white">
                {item.name}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function YearHero({
  crumbs,
  heading,
  headingAm,
  children,
}: {
  crumbs: { name: string; path?: string }[];
  heading: string;
  /** The same heading in Amharic, for searches typed in Amharic. */
  headingAm?: string;
  children: ReactNode;
}) {
  return (
    <section className="bg-primary text-white">
      <div className="mx-auto max-w-7xl px-4 pb-12 pt-6 sm:px-6 sm:pb-14 sm:pt-8 lg:px-8">
        <Breadcrumb items={crumbs} />
        <h1 className="mt-8 max-w-3xl font-display text-[2rem] font-extrabold leading-[1.1] sm:text-5xl">{heading}</h1>
        {headingAm && (
          <p lang="am" className={`mt-3 max-w-3xl text-lg text-white/85 sm:text-xl ${AMHARIC_TEXT_CLASS}`}>
            {headingAm}
          </p>
        )}
        <div className="mt-5 max-w-2xl space-y-3 text-base leading-relaxed text-white/85 sm:text-lg">{children}</div>
      </div>
    </section>
  );
}

export function ExamLinkList({ exams }: { exams: ServerExam[] }) {
  return (
    <ul className="grid gap-2 sm:grid-cols-2">
      {exams.map((exam) => (
        <li key={exam.id}>
          <Link
            href={`/exam/${exam.id}`}
            className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
          >
            <span className="font-medium text-ink">{examLinkTitle(exam)}</span>
            <span className="shrink-0 text-xs text-ink-soft">
              {[exam.questions ? `${exam.questions} questions` : null, isFreeServerExam(exam) ? "Free" : "Premium"]
                .filter(Boolean)
                .join(" · ")}
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}

/** Links to the same department's other years, and to the all-departments page for this year. */
export function OtherYearLinks({
  department,
  year,
  years,
  hasBlueprint = false,
}: {
  department: ExitExamDepartment;
  year: string;
  years: string[];
  /** True only when the department has a published blueprint on Ofijan. */
  hasBlueprint?: boolean;
}) {
  const others = years.filter((y) => y !== year);
  return (
    <div className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">More {department.name} exit exams</h2>
      <ul className="mt-4 flex flex-wrap gap-2">
        {others.map((y) => (
          <li key={y}>
            <Link
              href={departmentYearPath(department.path, y)}
              className="inline-block rounded-full border border-line px-4 py-2 text-sm text-ink hover:border-primary/40 hover:bg-mist"
            >
              {department.name} exit exam {y}
            </Link>
          </li>
        ))}
        <li>
          <Link
            href={department.path}
            className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-mist"
          >
            All {department.name} exams
          </Link>
        </li>
        <li>
          <Link
            href={yearHubPath(year)}
            className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-mist"
          >
            Every department&apos;s {yearLabel(year)} exams
          </Link>
        </li>
        {hasBlueprint && (
          <li>
            <Link
              href={`/blueprint/department/${department.id}`}
              className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-mist"
            >
              {department.name} exit exam blueprint
            </Link>
          </li>
        )}
      </ul>
    </div>
  );
}

export function FaqList({ faqs, heading }: { faqs: Faq[]; heading: string }) {
  return (
    <div className="mt-12">
      <h2 className="font-display text-xl font-bold text-ink">{heading}</h2>
      <div className="mt-4 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-mist/60">
        {faqs.map((faq) => (
          <details key={faq.question} className="group px-5 py-4">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-ink marker:hidden">
              <span>{faq.question}</span>
              <ChevronRight
                aria-hidden="true"
                className="mt-0.5 h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-90"
              />
            </summary>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">{faq.answer}</p>
          </details>
        ))}
      </div>
    </div>
  );
}

/** JSON-LD for one department's year page. */
export function departmentYearJsonLd({
  department,
  year,
  path,
  exams,
  faqs,
}: {
  department: ExitExamDepartment;
  year: string;
  path: string;
  exams: ServerExam[];
  faqs: Faq[];
}) {
  return [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Exit Exam", path: EXIT_EXAM_HUB_PATH },
      { name: `${department.name} Exit Exam`, path: department.path },
      { name: yearLabel(year), path },
    ]),
    faqJsonLd(faqs),
    itemListJsonLd(
      `${department.name} exit exam ${yearLabel(year)} (${gregorianSpan(year)} G.C.)`,
      path,
      exams.map((e) => ({ name: e.title, path: `/exam/${e.id}` })),
    ),
  ];
}
