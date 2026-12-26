import type { Metadata } from "next";
import Link from "next/link";
import JsonLd from "./JsonLd";
import { YearHero } from "./ExitExamYearSections";
import { EXIT_EXAM_HUB_PATH } from "@shared/lib/exitExamDepartments";
import { getExitExamDepartmentListsServer } from "@shared/lib/exitExamServer";
import {
  departmentYearPath,
  examsForYear,
  gregorianSpan,
  groupExamsByExitYear,
  yearHubPath,
  yearLabel,
} from "@shared/lib/exitExamYears";
import { breadcrumbJsonLd, buildPageMetadata, itemListJsonLd } from "@shared/lib/seo";
import { amharicYearHeading, amharicYearKeywords } from "@shared/lib/amharicExitExam";

/**
 * "/exams/exit-exam/2016": every department that has exams from that
 * academic year, linked to its own year page. For searches such as
 * "exit exam 2016 questions and answers".
 */

async function yearDirectory(year: string) {
  const lists = await getExitExamDepartmentListsServer();
  const departments = lists
    .map(({ department, exams }) => ({ department, count: examsForYear(exams, year).length }))
    .filter((d) => d.count > 0)
    .sort((a, b) => a.department.name.localeCompare(b.department.name));
  const allYears = [...new Set(lists.flatMap(({ exams }) => groupExamsByExitYear(exams).map((g) => g.year)))].sort(
    (a, b) => Number(b) - Number(a),
  );
  return { departments, allYears, lists };
}

export async function yearHubMetadata(year: string): Promise<Metadata> {
  const { departments, lists } = await yearDirectory(year);
  const label = yearLabel(year);
  const total = departments.reduce((n, d) => n + d.count, 0);
  return buildPageMetadata({
    title: `Exit Exam ${label} Questions and Answers`,
    description:
      total > 0
        ? `${total} exit exams from ${label} (${gregorianSpan(year)} G.C.) for ${departments.length} departments, with answers and explanations. Pick your department to practise.`
        : `Exit exam questions and answers from ${label} (${gregorianSpan(year)} G.C.) by department on Ofijan.`,
    path: yearHubPath(year),
    keywords: [`exit exam ${year}`, `exit exam ${label}`, `exit exam ${year} questions and answers`, `${year} exit exam pdf`, ...amharicYearKeywords(year)],
    // No department has exams for the year yet (or the backend is down and
    // there is nothing to list): keep the empty page out of search.
    noIndex: total === 0 || lists.length === 0,
  });
}

export default async function ExitExamYearHub({ year }: { year: string }) {
  const { departments, allYears } = await yearDirectory(year);
  const label = yearLabel(year);
  const path = yearHubPath(year);
  const total = departments.reduce((n, d) => n + d.count, 0);

  return (
    <>
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Exit Exam", path: EXIT_EXAM_HUB_PATH },
            { name: label, path },
          ]),
          itemListJsonLd(
            `Exit exam ${label} questions and answers by department`,
            path,
            departments.map(({ department }) => ({
              name: `${department.name} exit exam ${year}`,
              path: departmentYearPath(department.path, year),
            })),
          ),
        ]}
      />
      <YearHero
        heading={`Exit Exam ${label} Questions and Answers`}
        headingAm={amharicYearHeading(year)}
        crumbs={[{ name: "Home", path: "/" }, { name: "Exit Exam", path: EXIT_EXAM_HUB_PATH }, { name: label }]}
      >
        {total > 0 ? (
          <p>
            Ofijan has {total} exit exam{total === 1 ? "" : "s"} from {label} ({gregorianSpan(year)} G.C.) for{" "}
            {departments.length} department{departments.length === 1 ? "" : "s"}. Pick yours to see that year&apos;s
            papers, each with answers and explanations.
          </p>
        ) : (
          <p>
            Ofijan has no exams from {label} yet. Pick your department from the full list to practise other years.
          </p>
        )}
        <p className="text-sm text-white/75">
          Each exam&apos;s title identifies whether it is a national exit exam paper or a university model exam. Check
          current examination instructions from your university or the relevant examination authority for pass
          requirements.
        </p>
      </YearHero>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          {departments.length > 0 && (
            <>
              <h2 className="font-display text-2xl font-bold text-ink">{label} exit exams by department</h2>
              <ul className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {departments.map(({ department, count }) => (
                  <li key={department.id}>
                    <Link
                      href={departmentYearPath(department.path, year)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
                    >
                      <span className="font-medium text-ink">
                        {department.name} exit exam {year}
                      </span>
                      <span className="shrink-0 text-xs text-ink-soft">
                        {count} exam{count === 1 ? "" : "s"}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}

          <h2 className="mt-12 font-display text-xl font-bold text-ink">Exit exams by year</h2>
          <ul className="mt-4 flex flex-wrap gap-2">
            {allYears
              .filter((y) => y !== year)
              .map((y) => (
                <li key={y}>
                  <Link
                    href={yearHubPath(y)}
                    className="inline-block rounded-full border border-line px-4 py-2 text-sm text-ink hover:border-primary/40 hover:bg-mist"
                  >
                    Exit exam {yearLabel(y)}
                  </Link>
                </li>
              ))}
            <li>
              <Link
                href={EXIT_EXAM_HUB_PATH}
                className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-mist"
              >
                All departments
              </Link>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
