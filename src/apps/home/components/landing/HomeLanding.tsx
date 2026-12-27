import Link from "next/link";
import { ChevronDown, ChevronRight } from "lucide-react";
import type { ExitExamDepartment } from "@shared/lib/exitExamDepartments";
import { yearHubPath } from "@shared/lib/exitExamYears";
import DepartmentPicker from "./DepartmentPicker";
import HomeAbout from "./HomeAbout";
import type { HomepageStats, HomeTestimonial } from "@apps/home/lib/homeTypes";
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
  stats,
  testimonials,
}: {
  /** Every exit exam department with published exams, A to Z. */
  departments: ExitExamDepartment[];
  popular: ExitExamDepartment[];
  /** Years Ofijan has exit exams for, newest first. */
  years: string[];
  sample: TryQuestionProps | null;
  stats: HomepageStats;
  /** Published student reviews only; the section is hidden without any. */
  testimonials: HomeTestimonial[];
}) {
  const popularIds = new Set(popular.map((d) => d.id));
  const others = departments.filter((d) => !popularIds.has(d.id));

  return (
    <div className="bg-white text-ink">
      <div
        className={`mx-auto grid max-w-7xl items-center gap-8 px-4 pt-8 sm:gap-12 sm:px-6 sm:py-16 lg:gap-16 lg:px-8 lg:py-20 ${
          sample ? "lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]" : "pb-10"
        }`}
      >
        <div>
          <h1 className="font-display text-[2.1rem] font-bold leading-[1.15] tracking-tight [text-wrap:balance] sm:text-5xl lg:text-[3.35rem]">
            Ethiopian Exit Exam questions and answers
          </h1>
          <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink-soft sm:mt-5 sm:text-xl">
            Practise past and model exams for your department. Start free, no account needed.
          </p>
          {departments.length > 0 && (
            <div className="mt-6 sm:mt-9">
              <DepartmentPicker departments={departments.map(({ id, name, path }) => ({ id, name, path }))} />
            </div>
          )}
        </div>
        {sample && <TryQuestion {...sample} />}
      </div>

      {popular.length > 0 && (
        <section aria-labelledby="home-departments" className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-14 lg:px-8">
          <h2 id="home-departments" className="font-display text-2xl font-semibold sm:text-3xl">
            Popular departments
          </h2>
          <ul className="mt-4 grid sm:grid-cols-2 sm:gap-x-10 lg:grid-cols-3">
            {popular.map((d, i) => (
              <li key={d.id} className={`border-t border-line ${i >= POPULAR_ON_PHONES ? "max-sm:hidden" : ""}`}>
                <Link
                  href={d.path}
                  className="flex min-h-14 items-center justify-between gap-3 py-2 text-lg font-semibold hover:text-primary"
                >
                  {d.name}
                  <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-primary" />
                </Link>
              </li>
            ))}
          </ul>
          {others.length > 0 && (
            // A native disclosure: every department stays linked in the HTML.
            <details className="group border-t border-line">
              <summary className="inline-flex min-h-14 cursor-pointer list-none items-center gap-2 text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold [&::-webkit-details-marker]:hidden">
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

      <section aria-labelledby="home-years" className="bg-mist">
        <div className="mx-auto grid max-w-7xl gap-5 px-4 py-10 sm:px-6 sm:py-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] lg:items-center lg:gap-16 lg:px-8">
          <div>
            <h2 id="home-years" className="font-display text-2xl font-semibold sm:text-3xl">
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
                    className="flex min-h-16 items-baseline gap-2 rounded-2xl bg-white px-4 py-4 ring-1 ring-line hover:ring-2 hover:ring-primary sm:py-6"
                  >
                    <span className="font-display text-2xl font-semibold">{year}</span>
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
