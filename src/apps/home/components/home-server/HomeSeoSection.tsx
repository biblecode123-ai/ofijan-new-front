import Link from "next/link";
import type { HomeDepartment } from "../../lib/homeTypes";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";

type Props = {
  departments: HomeDepartment[];
  overallQuestionCount: number;
  overallDepartmentCount: number;
  exitExamDepartmentCount: number;
  exitExamQuestionCount: number;
  gatProviderCount: number;
  gatQuestionCount: number;
};

/**
 * Search-friendly homepage directory for Ofijan's two primary exam areas.
 * Every displayed total comes from the same server-side platform stats source.
 */
export default function HomeSeoSection({
  departments,
  overallQuestionCount,
  overallDepartmentCount,
  exitExamDepartmentCount,
  exitExamQuestionCount,
  gatProviderCount,
  gatQuestionCount,
}: Props) {
  const exitIndex = buildExitExamDepartmentIndex(departments);
  const exitDepartments = exitIndex
    .filter((department) => department.examsCount > 0)
    .sort((a, b) => b.examsCount - a.examsCount || a.name.localeCompare(b.name))
    .slice(0, 12);

  const format = (value: number) => value.toLocaleString("en-US");
  const plural = (value: number, singular: string, pluralForm = `${singular}s`) =>
    `${format(value)} ${value === 1 ? singular : pluralForm}`;

  const hasOverallStats = overallQuestionCount > 0 || overallDepartmentCount > 0;
  const hasExitExamStats = exitExamDepartmentCount > 0 || exitExamQuestionCount > 0;
  const hasGatStats = gatProviderCount > 0 || gatQuestionCount > 0;

  return (
    <section aria-labelledby="home-exam-directory-heading" className="border-y border-line bg-mist">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
        <div className="grid gap-8 border-b border-line pb-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-12">
          <header className="max-w-3xl">
            <p className="mb-3 text-sm font-semibold text-primary">Exam preparation</p>
            <h2
              id="home-exam-directory-heading"
              className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl"
            >
              Prepare with a clear path to your next exam.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
              Find department-based Exit Exam practice or strengthen the reasoning skills
              assessed in Ethiopia’s GAT and NGAT.
            </p>
          </header>

          {hasOverallStats && (
            <div className="grid grid-cols-2 gap-6 border-l border-line pl-6 sm:gap-9 sm:pl-8">
              {overallQuestionCount > 0 && (
                <div>
                  <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {format(overallQuestionCount)}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">{overallQuestionCount === 1 ? "Practice question" : "Practice questions"}</p>
                </div>
              )}
              {overallDepartmentCount > 0 && (
                <div>
                  <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    {format(overallDepartmentCount)}
                  </p>
                  <p className="mt-1 text-sm text-ink-soft">{overallDepartmentCount === 1 ? "Department" : "All departments"}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)] lg:gap-7">
          <section aria-labelledby="exit-exam-heading" className="min-w-0 overflow-hidden rounded-2xl border border-line bg-white">
            <div className="border-b border-line px-5 py-6 sm:px-7 sm:py-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <span className="inline-flex rounded-full bg-accent px-3 py-1 text-xs font-semibold text-primary">Exit Exam</span>
                  <h3 id="exit-exam-heading" className="mt-3 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Ethiopian University Exit Exam
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-ink-soft sm:text-base">
                    Prepare by department with past and model exams, answer explanations and timed practice.
                    Official blueprints are linked where available.
                  </p>
                </div>
                {hasExitExamStats && (
                  <div className="flex shrink-0 gap-5 sm:gap-6">
                    {exitExamDepartmentCount > 0 && (
                      <div>
                        <p className="font-display text-xl font-bold tabular-nums text-ink">{format(exitExamDepartmentCount)}</p>
                        <p className="mt-1 text-xs text-ink-soft">{exitExamDepartmentCount === 1 ? "Exit Exam department" : "Exit Exam departments"}</p>
                      </div>
                    )}
                    {exitExamQuestionCount > 0 && (
                      <div className="border-l border-line pl-5 sm:pl-6">
                        <p className="font-display text-xl font-bold tabular-nums text-ink">{format(exitExamQuestionCount)}</p>
                        <p className="mt-1 text-xs text-ink-soft">{exitExamQuestionCount === 1 ? "Exit Exam question" : "Exit Exam questions"}</p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            <div className="px-5 py-6 sm:px-7 sm:py-7">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-ink">Explore popular departments</h4>
                {exitExamDepartmentCount > 0 && (
                  <p className="text-xs text-ink-soft">
                    Showing {format(exitDepartments.length)} of {plural(exitExamDepartmentCount, "Exit Exam department")}
                  </p>
                )}
              </div>
              <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
                {exitDepartments.map((department, index) => (
                  <li key={department.id} className="min-w-0 border-t border-line">
                    <Link
                      href={department.path}
                      className="group flex min-h-[3.25rem] items-center justify-between gap-3 py-3 text-sm transition-colors hover:text-primary"
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="w-5 shrink-0 text-xs tabular-nums text-ink-soft">{String(index + 1).padStart(2, "0")}</span>
                        <span className="truncate font-medium text-ink group-hover:text-primary">{department.name}</span>
                      </span>
                      <span className="shrink-0 text-xs tabular-nums text-ink-soft">{format(department.examsCount)} exams</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-line pt-5">
                <p className="max-w-md text-sm leading-6 text-ink-soft">
                  Choose your department to find the exams and practice materials available.
                </p>
                <Link
                  href="/exams/exit-exam"
                  className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                  Browse all departments
                </Link>
              </div>
            </div>
          </section>

          <section aria-labelledby="gat-heading" className="flex min-w-0 flex-col overflow-hidden rounded-2xl bg-primary-dark text-white">
            <div className="px-5 pb-6 pt-6 sm:px-7 sm:pb-7 sm:pt-7">
              <span className="inline-flex rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white">GAT and NGAT</span>
              <h3 id="gat-heading" className="mt-3 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Build your reasoning skills.
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/80">
                Practise the core skills tested in the Ethiopian Graduate Admission Test with explanations and timed mock exams.
              </p>
              {hasGatStats && (
                <div className="mt-6 flex gap-7 border-y border-white/20 py-4">
                  {gatProviderCount > 0 && (
                    <div>
                      <p className="font-display text-2xl font-bold tabular-nums">{format(gatProviderCount)}</p>
                      <p className="mt-1 text-xs text-white/75">{gatProviderCount === 1 ? "GAT/NGAT provider" : "GAT/NGAT providers"}</p>
                    </div>
                  )}
                  {gatQuestionCount > 0 && (
                    <div className="border-l border-white/20 pl-7">
                      <p className="font-display text-2xl font-bold tabular-nums">{format(gatQuestionCount)}</p>
                      <p className="mt-1 text-xs text-white/75">{gatQuestionCount === 1 ? "GAT/NGAT question" : "GAT/NGAT questions"}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="flex flex-1 flex-col px-5 pb-6 sm:px-7 sm:pb-7">
              <h4 className="mb-3 text-sm font-semibold text-white">Practise by skill</h4>
              <ul className="mb-6 divide-y divide-white/20 border-y border-white/20">
                <li>
                  <Link href="/exams/gat#verbal-reasoning" className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm font-medium text-white transition-colors hover:text-white/75">
                    <span>Verbal reasoning and vocabulary</span>
                    <span className="text-xs text-white/60">01</span>
                  </Link>
                </li>
                <li>
                  <Link href="/exams/gat#quantitative-reasoning" className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm font-medium text-white transition-colors hover:text-white/75">
                    <span>Quantitative reasoning and mathematics</span>
                    <span className="text-xs text-white/60">02</span>
                  </Link>
                </li>
                <li>
                  <Link href="/exams/gat#analytical-reasoning" className="flex min-h-14 items-center justify-between gap-3 py-3 text-sm font-medium text-white transition-colors hover:text-white/75">
                    <span>Analytical and logical reasoning</span>
                    <span className="text-xs text-white/60">03</span>
                  </Link>
                </li>
              </ul>
              <Link
                href="/exams/gat"
                className="mt-auto inline-flex min-h-11 shrink-0 items-center justify-center self-start rounded-full bg-white px-6 py-3 text-sm font-semibold text-primary-dark transition-colors hover:bg-white/90"
              >
                Explore GAT / NGAT practice
              </Link>
            </div>
          </section>
        </div>

        {hasOverallStats && (
          <div className="mt-8 flex flex-col gap-2 border-l-2 border-primary pl-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
            <div>
              <h3 className="text-base font-semibold text-ink">More than Exit Exam and GAT preparation</h3>
              <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-soft">
                {overallQuestionCount > 0 && overallDepartmentCount > 0
                  ? `Ofijan’s wider question bank includes ${plural(overallQuestionCount, "practice question")} across ${plural(overallDepartmentCount, "department")} and multiple exam categories.`
                  : overallQuestionCount > 0
                    ? `Ofijan’s wider question bank includes ${plural(overallQuestionCount, "practice question")} across multiple exam categories.`
                    : `Ofijan’s wider exam library includes ${plural(overallDepartmentCount, "department")} across multiple exam categories.`}
              </p>
            </div>
            <p className="shrink-0 text-sm font-medium text-primary">One place to keep learning</p>
          </div>
        )}
      </div>
    </section>
  );
}
