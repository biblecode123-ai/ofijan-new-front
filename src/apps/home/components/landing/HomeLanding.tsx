import Link from "next/link";
import { Suspense } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ExitExamDepartment } from "@shared/lib/exitExamDepartments";
import { yearHubPath } from "@shared/lib/exitExamYears";
import { HOME_HEADING, HOME_ROW } from "./homeLayout";
import AnswerSheet from "./AnswerSheet";
import DepartmentPicker from "./DepartmentPicker";
import FreeExams, { type FreeExamLink } from "./FreeExams";
import PastPapersShowcase, { type PublishedPaper } from "./PastPapersShowcase";
import HomeAbout from "./HomeAbout";
import type { HomepageStats, HomeTestimonial } from "@apps/home/lib/homeTypes";
import PracticeWays from "./PracticeWays";
import TryQuestion, { type TryQuestionProps } from "./TryQuestion";

const POPULAR_ON_PHONES = 6;

/** Resolve the interactive sample independently from the homepage's main HTML. */
async function DeferredHomeSample({
  sample,
  freeExams,
}: {
  sample: Promise<TryQuestionProps | null>;
  freeExams: FreeExamLink[];
}) {
  const question = await sample;
  if (question) return <TryQuestion {...question} />;
  return freeExams.length > 0 ? <FreeExams exams={freeExams} /> : null;
}

/**
 * The homepage: choose a department, or answer a question right away. All
 * department and year links are in the server HTML for search engines.
 */
export default function HomeLanding({
  departments,
  popular,
  years,
  sample,
  freeExams,
  pastPapers,
  stats,
  testimonials,
}: {
  /** Every exit exam department with published exams, A to Z. */
  departments: ExitExamDepartment[];
  popular: (ExitExamDepartment & { examCount: number })[];
  /** Years Ofijan has exit exams for, newest first. */
  years: string[];
  /** Deferred sample lookup; this must not block the primary page stream. */
  sample: Promise<TryQuestionProps | null>;
  /** Shown in the question's place when there is no sample. */
  freeExams: FreeExamLink[];
  /** Published past papers; the section is hidden without any. */
  pastPapers: PublishedPaper[];
  stats: HomepageStats;
  /** Published student reviews only; the section is hidden without any. */
  testimonials: HomeTestimonial[];
}) {
  const popularIds = new Set(popular.map((d) => d.id));
  const others = departments.filter((d) => !popularIds.has(d.id));
  const side = (
    <Suspense fallback={freeExams.length > 0 ? <FreeExams exams={freeExams} /> : null}>
      <DeferredHomeSample sample={sample} freeExams={freeExams} />
    </Suspense>
  );

  return (
    <div className="bg-white text-ink">
      <div className="relative isolate overflow-hidden">
        <AnswerSheet className="absolute inset-0 -z-10 max-lg:hidden [mask-image:radial-gradient(ellipse_36%_60%_at_80%_50%,#000_55%,transparent_100%)]" />
        <div
          className={`mx-auto grid max-w-7xl items-center gap-9 px-4 pb-12 pt-9 sm:gap-12 sm:px-6 sm:py-16 lg:gap-20 lg:px-8 lg:py-24 ${
            side ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""
          }`}
        >
          <div>
            <h1 className="font-display text-[2.35rem] font-bold leading-[1.1] tracking-tight [text-wrap:balance] sm:text-5xl lg:text-[3.65rem] lg:leading-[1.08]">
              Ethiopian Exit Exam questions and answers
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed text-ink-soft sm:mt-6 sm:text-xl">
              Practise past and model exams for your department. Start free, no account needed.
            </p>
            {departments.length > 0 && (
              <div className="mt-7 sm:mt-10">
                <DepartmentPicker departments={departments.map(({ id, name, path }) => ({ id, name, path }))} />
              </div>
            )}
          </div>
          {side}
        </div>
      </div>

      <PastPapersShowcase papers={pastPapers} />

      {popular.length > 0 && (
        <section aria-labelledby="home-departments" className={HOME_ROW}>
          <h2 id="home-departments" className={HOME_HEADING}>
            Popular departments
          </h2>
          <div>
            <ul className="grid sm:grid-cols-2 sm:gap-x-12">
              {popular.map((d, i) => (
                <li key={d.id} className={`border-b border-line ${i >= POPULAR_ON_PHONES ? "max-sm:hidden" : ""}`}>
                  <Link
                    href={d.path}
                    className="group flex min-h-[4.25rem] items-center justify-between gap-4 py-3 focus-visible:outline-3 focus-visible:outline-gold"
                  >
                    <span className="min-w-0">
                      <span className="block text-lg font-bold leading-snug group-hover:text-primary">{d.name}</span>
                      <span className="block text-ink-soft">
                        {d.examCount} {d.examCount === 1 ? "exam" : "exams"}
                      </span>
                    </span>
                    <ChevronRight
                      aria-hidden="true"
                      className="h-6 w-6 shrink-0 text-primary transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            {others.length > 0 && (
              // A native disclosure: every department stays linked in the HTML.
              <details className="group">
                <summary className="inline-flex min-h-16 cursor-pointer list-none items-center gap-2 text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold [&::-webkit-details-marker]:hidden">
                  Show all {departments.length} departments
                  <ChevronDown aria-hidden="true" className="h-5 w-5 group-open:rotate-180" />
                </summary>
                <ul className="grid pb-2 sm:grid-cols-2 sm:gap-x-12">
                  {departments.map((d) => (
                    <li key={d.id}>
                      <Link
                        href={d.path}
                        className="flex min-h-12 items-center py-1 text-lg hover:text-primary hover:underline"
                      >
                        {d.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            )}
          </div>
        </section>
      )}

      <PracticeWays />

      {years.length > 0 && (
        <section aria-labelledby="home-years" className={HOME_ROW}>
          <div>
            <h2 id="home-years" className={HOME_HEADING}>
              Exit Exams by year
            </h2>
            <p className="mt-2 max-w-sm text-lg leading-relaxed text-ink-soft">
              {pastPapers.length > 0
                ? "Choose a year to see its exams."
                : "Ofijan has helped students since the first national Exit Exam in 2015 E.C."}
            </p>
          </div>
          <ul className="grid grid-cols-2 gap-3 self-start sm:grid-cols-4 sm:gap-4">
            {years.map((year) => (
              <li key={year}>
                <Link
                  href={yearHubPath(year)}
                  className="flex min-h-16 items-baseline justify-center gap-2 rounded-2xl bg-white px-4 py-5 ring-1 ring-line transition-shadow hover:ring-2 hover:ring-primary focus-visible:outline-3 focus-visible:outline-gold sm:py-7"
                >
                  <span className="font-display text-3xl font-semibold">{year}</span>
                  <span className="text-ink-soft">E.C.</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <HomeAbout stats={stats} testimonials={testimonials} />
    </div>
  );
}
