import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ExitExamDepartment } from "@shared/lib/exitExamDepartments";
import { yearHubPath } from "@shared/lib/exitExamYears";
import AnswerSheet from "./AnswerSheet";
import DepartmentPicker from "./DepartmentPicker";
import FreeExams, { type FreeExamLink } from "./FreeExams";
import HomeAbout from "./HomeAbout";
import type { HomepageStats, HomeTestimonial } from "@apps/home/lib/homeTypes";
import PracticeWays from "./PracticeWays";
import TryQuestion, { type TryQuestionProps } from "./TryQuestion";

const POPULAR_ON_PHONES = 6;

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
  stats,
  testimonials,
}: {
  /** Every exit exam department with published exams, A to Z. */
  departments: ExitExamDepartment[];
  popular: (ExitExamDepartment & { examCount: number })[];
  /** Years Ofijan has exit exams for, newest first. */
  years: string[];
  sample: TryQuestionProps | null;
  /** Shown in the question's place when there is no sample. */
  freeExams: FreeExamLink[];
  stats: HomepageStats;
  /** Published student reviews only; the section is hidden without any. */
  testimonials: HomeTestimonial[];
}) {
  const popularIds = new Set(popular.map((d) => d.id));
  const others = departments.filter((d) => !popularIds.has(d.id));
  const side = sample ? <TryQuestion {...sample} /> : freeExams.length > 0 ? <FreeExams exams={freeExams} /> : null;

  return (
    <div className="bg-white text-ink">
      <div className="relative isolate overflow-hidden bg-primary text-white">
        <AnswerSheet className="absolute inset-0 -z-10 [mask-image:linear-gradient(to_top,#000_35%,transparent_60%)] lg:[mask-image:linear-gradient(to_left,#000_40%,transparent_58%)]" />
        <div
          className={`mx-auto grid max-w-7xl items-center gap-9 px-4 py-10 sm:gap-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-24 ${
            side ? "lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]" : ""
          }`}
        >
          <div>
            <h1 className="font-display text-[2.35rem] font-bold leading-[1.1] tracking-tight [text-wrap:balance] sm:text-6xl lg:text-[4.1rem] lg:leading-[1.05]">
              Ethiopian Exit Exam questions and answers
            </h1>
            <p className="mt-4 max-w-xl text-lg leading-relaxed sm:mt-6 sm:text-xl">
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

      {popular.length > 0 && (
        <section aria-labelledby="home-departments" className="mx-auto max-w-7xl px-4 pt-12 sm:px-6 sm:pt-20 lg:px-8">
          <h2 id="home-departments" className="font-display text-[1.75rem] font-bold leading-tight sm:text-4xl">
            Popular departments
          </h2>
          <ul className="mt-5 grid sm:mt-8 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3 lg:gap-x-14">
            {popular.map((d, i) => (
              <li key={d.id} className={`border-t border-line ${i >= POPULAR_ON_PHONES ? "max-sm:hidden" : ""}`}>
                <Link
                  href={d.path}
                  className="group flex min-h-[4.5rem] items-center justify-between gap-4 py-3 focus-visible:outline-3 focus-visible:outline-gold"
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
            <details className="group border-t border-line">
              <summary className="inline-flex min-h-16 cursor-pointer list-none items-center gap-2 text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold [&::-webkit-details-marker]:hidden">
                Show all {departments.length} departments
                <ChevronDown aria-hidden="true" className="h-5 w-5 group-open:rotate-180" />
              </summary>
              <ul className="grid pb-2 sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
                {departments.map((d) => (
                  <li key={d.id}>
                    <Link href={d.path} className="flex min-h-12 items-center py-1 text-lg hover:text-primary hover:underline">
                      {d.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </details>
          )}
        </section>
      )}

      <PracticeWays />

      <section aria-labelledby="home-years" className="bg-mist">
        <div className="mx-auto grid max-w-7xl gap-6 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center lg:gap-16 lg:px-8">
          <div>
            <h2 id="home-years" className="font-display text-[1.75rem] font-bold leading-tight sm:text-4xl">
              Exit Exams by year
            </h2>
            <p className="mt-2 text-lg leading-relaxed text-ink-soft">
              Ofijan has helped students since the first national Exit Exam in 2015 E.C.
            </p>
          </div>
          {years.length > 0 && (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {years.map((year) => (
                <li key={year}>
                  <Link
                    href={yearHubPath(year)}
                    className="flex min-h-16 items-baseline gap-2 rounded-2xl bg-white px-4 py-5 ring-1 ring-line hover:ring-2 hover:ring-primary focus-visible:outline-3 focus-visible:outline-gold sm:py-7"
                  >
                    <span className="font-display text-3xl font-semibold">{year}</span>
                    <span className="text-ink-soft">E.C.</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      <HomeAbout stats={stats} testimonials={testimonials} />
    </div>
  );
}
