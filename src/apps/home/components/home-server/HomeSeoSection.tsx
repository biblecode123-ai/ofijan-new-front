import Link from "next/link";
import type { HomeCategory, HomeDepartment } from "../../lib/homeTypes";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";

type Props = {
  departments: HomeDepartment[];
  categories: HomeCategory[];
  overallQuestionCount: number;
  overallDepartmentCount: number;
};

/**
 * Search-friendly homepage directory for the two exam areas Ofijan focuses on.
 * Counts come from the live homepage payload; links and exam access are unchanged.
 */
export default function HomeSeoSection({
  departments,
  categories,
  overallQuestionCount,
  overallDepartmentCount,
}: Props) {
  const exitIndex = buildExitExamDepartmentIndex(departments);
  const exitDepartments = exitIndex
    .filter((department) => department.examsCount > 0)
    .sort((a, b) => b.examsCount - a.examsCount || a.name.localeCompare(b.name))
    .slice(0, 12);

  const exitCategory = categories.find((category) =>
    /exit[\s-]*exam/.test(`${category.slug} ${category.name}`.toLowerCase()),
  );
  const gatCategory = categories.find((category) =>
    /\b(?:ngat|gat)\b/.test(`${category.slug} ${category.name}`.toLowerCase()),
  );

  const gatDepartments = departments.filter((department) => {
    const departmentCategory = String(
      department.category_slug ?? department.category_name ?? "",
    ).toLowerCase();
    const categoryMatches = gatCategory
      ? String(department.exam_category_id ?? department.category_id ?? "") === String(gatCategory.id)
      : false;
    return categoryMatches || /\b(?:ngat|gat)\b/.test(departmentCategory);
  });

  const format = (value: number) => value.toLocaleString("en-US");
  const exitDepartmentCount = exitIndex.length;
  const gatDepartmentCount = gatDepartments.length;
  const exitQuestionCount = exitCategory?.total_questions ?? 0;
  const gatQuestionCount = gatCategory?.total_questions ?? 0;

  return (
    <section aria-labelledby="home-exam-directory-heading" className="border-t border-line bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-12 lg:px-8">
        <header className="mb-8 max-w-3xl">
          <h2
            id="home-exam-directory-heading"
            className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl"
          >
            Prepare for Ethiopia’s Exit Exam and GAT
          </h2>
          <p className="mt-3 text-sm leading-6 text-ink-soft sm:text-base">
            Choose your department for university Exit Exam practice, or work on the verbal,
            quantitative and analytical reasoning skills tested in the GAT / NGAT.
          </p>
        </header>

        <div className="grid grid-cols-1 gap-9 lg:grid-cols-2 lg:gap-12">
          <section aria-labelledby="exit-exam-heading" className="min-w-0">
            <div className="border-b border-line pb-4">
              <h3 id="exit-exam-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
                Ethiopian University Exit Exam
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Practise with department-based past and model exams, review answers and explanations,
                and use timed tests to prepare. Official blueprints are linked where available.
              </p>
              <p className="mt-3 text-sm text-ink-soft">
                <span className="font-semibold tabular-nums text-ink">{format(exitDepartmentCount)}</span> departments
                <span className="mx-2 text-line" aria-hidden="true">·</span>
                <span className="font-semibold tabular-nums text-ink">{exitQuestionCount ? format(exitQuestionCount) : "—"}</span> practice questions
              </p>
            </div>

            <div className="pt-5">
              <div className="mb-2 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                <h4 className="text-sm font-semibold text-ink">Popular departments</h4>
                <p className="text-xs text-ink-soft">
                  Showing {format(exitDepartments.length)} of {format(exitDepartmentCount)}
                </p>
              </div>
              <ul className="divide-y divide-line">
                {exitDepartments.map((department) => (
                  <li key={department.id} className="min-w-0">
                    <Link
                      href={department.path}
                      className="flex min-h-11 items-center justify-between gap-3 py-2 text-sm hover:text-primary"
                    >
                      <span className="min-w-0 font-medium text-ink">{department.name}</span>
                      <span className="shrink-0 whitespace-nowrap text-xs tabular-nums text-ink-soft">
                        {format(department.examsCount)} exams
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href="/exams/exit-exam"
                className="mt-5 inline-flex min-h-10 items-center rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
              >
                Explore all Exit Exam departments
              </Link>
            </div>
          </section>

          <section aria-labelledby="gat-heading" className="min-w-0 lg:border-l lg:border-line lg:pl-10">
            <div className="border-b border-line pb-4">
              <h3 id="gat-heading" className="font-display text-xl font-bold text-ink sm:text-2xl">
                Ethiopian GAT and NGAT
              </h3>
              <p className="mt-2 text-sm leading-6 text-ink-soft">
                Practise verbal, quantitative and analytical reasoning. Review explanations and
                take timed mock exams to build accuracy and manage your time.
              </p>
              <p className="mt-3 text-sm text-ink-soft">
                <span className="font-semibold tabular-nums text-ink">{gatCategory || gatDepartments.length ? format(gatDepartmentCount) : "—"}</span> departments
                <span className="mx-2 text-line" aria-hidden="true">·</span>
                <span className="font-semibold tabular-nums text-ink">{gatQuestionCount ? format(gatQuestionCount) : "—"}</span> practice questions
              </p>
            </div>

            <div className="pt-5">
              <h4 className="mb-2 text-sm font-semibold text-ink">Practise by skill</h4>
              <ul className="divide-y divide-line">
                <li>
                  <Link href="/exams/gat#verbal-reasoning" className="flex min-h-11 items-center py-2 text-sm font-medium text-ink hover:text-primary">
                    Verbal reasoning and vocabulary
                  </Link>
                </li>
                <li>
                  <Link href="/exams/gat#quantitative-reasoning" className="flex min-h-11 items-center py-2 text-sm font-medium text-ink hover:text-primary">
                    Quantitative reasoning and mathematics
                  </Link>
                </li>
                <li>
                  <Link href="/exams/gat#analytical-reasoning" className="flex min-h-11 items-center py-2 text-sm font-medium text-ink hover:text-primary">
                    Analytical and logical reasoning
                  </Link>
                </li>
              </ul>
              <Link
                href="/exams/gat"
                className="mt-5 inline-flex min-h-10 items-center rounded-md border border-primary px-4 py-2.5 text-sm font-semibold text-primary hover:bg-mist"
              >
                Explore GAT / NGAT practice
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-9 border-t border-line pt-5">
          <h3 className="text-base font-semibold text-ink">
            Ofijan’s wider exam question bank
          </h3>
          <p className="mt-2 max-w-4xl text-sm leading-6 text-ink-soft">
            The wider library contains {format(overallQuestionCount)} practice questions across
            { " " }{format(overallDepartmentCount)} departments and multiple exam categories.
            Exit Exam and NGAT / GAT preparation are Ofijan’s main focus.
          </p>
        </div>
      </div>
    </section>
  );
}
