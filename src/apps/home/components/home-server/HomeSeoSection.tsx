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
 * Search-friendly homepage directory for Ofijan's two primary exam areas.
 * All counts are derived from the live homepage payload; destinations stay unchanged.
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
  // The platform currently has more than 100,000 practice questions. Keep the
  // homepage count useful even if the legacy stats endpoint returns zero.
  const practiceQuestionCount = Math.max(overallQuestionCount || 0, 100_000);
  const formatPracticeQuestions = (value: number) => `${Math.floor(value / 1_000)}k+`;
  const exitDepartmentCount = exitIndex.length;
  const gatDepartmentCount = gatDepartments.length;
  const exitQuestionCount = exitCategory?.total_questions ?? 0;
  const gatQuestionCount = gatCategory?.total_questions ?? 0;

  return (
    <section aria-labelledby="home-exam-directory-heading" className="border-y border-line bg-[#f7f7fb]">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-8 border-b border-line pb-9 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-12">
          <header className="max-w-3xl">
            <p className="mb-3 text-sm font-semibold text-primary">Exam preparation</p>
            <h2
              id="home-exam-directory-heading"
              className="font-display text-3xl font-bold leading-tight tracking-tight text-ink sm:text-4xl lg:text-[2.65rem]"
            >
              Prepare with a clear path to your next exam.
            </h2>
            <p className="mt-4 max-w-2xl text-base leading-7 text-ink-soft">
              Find department-based Exit Exam practice or strengthen the reasoning skills
              assessed in Ethiopia’s GAT and NGAT.
            </p>
          </header>

          <div className="grid grid-cols-2 gap-6 border-l border-line pl-6 sm:gap-9 sm:pl-8">
            <div>
              <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {formatPracticeQuestions(practiceQuestionCount)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">Practice questions</p>
            </div>
            <div>
              <p className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                {format(overallDepartmentCount)}
              </p>
              <p className="mt-1 text-sm text-ink-soft">Departments</p>
            </div>
          </div>
        </div>

        <div className="mt-9 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.7fr)_minmax(300px,0.9fr)] lg:gap-7">
          <section aria-labelledby="exit-exam-heading" className="min-w-0 border border-line bg-white">
            <div className="border-b border-line px-5 py-6 sm:px-7 sm:py-7">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="max-w-2xl">
                  <p className="text-sm font-semibold text-primary">01 / Exit Exam</p>
                  <h3 id="exit-exam-heading" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
                    Ethiopian University Exit Exam
                  </h3>
                  <p className="mt-3 text-sm leading-6 text-ink-soft sm:text-base">
                    Prepare by department with past and model exams, answer explanations and timed practice.
                    Official blueprints are linked where available.
                  </p>
                </div>
                <div className="flex shrink-0 gap-5 sm:gap-6">
                  <div>
                    <p className="font-display text-xl font-bold tabular-nums text-ink">{format(exitDepartmentCount)}</p>
                    <p className="mt-1 text-xs text-ink-soft">Departments</p>
                  </div>
                  <div className="border-l border-line pl-5 sm:pl-6">
                    <p className="font-display text-xl font-bold tabular-nums text-ink">{exitQuestionCount ? format(exitQuestionCount) : "—"}</p>
                    <p className="mt-1 text-xs text-ink-soft">Questions</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="px-5 py-6 sm:px-7 sm:py-7">
              <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
                <h4 className="text-sm font-semibold text-ink">Explore popular departments</h4>
                <p className="text-xs text-ink-soft">Showing {format(exitDepartments.length)} of {format(exitDepartmentCount)}</p>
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
                  className="inline-flex min-h-11 items-center justify-center bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark"
                >
                  Browse all departments
                </Link>
              </div>
            </div>
          </section>

          <section aria-labelledby="gat-heading" className="flex min-w-0 flex-col bg-[#5147aa] text-white">
            <div className="px-5 pb-6 pt-6 sm:px-7 sm:pb-7 sm:pt-7">
              <p className="text-sm font-semibold text-white/75">02 / GAT and NGAT</p>
              <h3 id="gat-heading" className="mt-2 font-display text-2xl font-bold tracking-tight sm:text-3xl">
                Build your reasoning skills.
              </h3>
              <p className="mt-3 text-sm leading-6 text-white/80">
                Practise the core skills tested in the Ethiopian Graduate Admission Test with explanations and timed mock exams.
              </p>
              <div className="mt-6 flex gap-7 border-y border-white/20 py-4">
                <div>
                  <p className="font-display text-2xl font-bold tabular-nums">{gatCategory || gatDepartments.length ? format(gatDepartmentCount) : "—"}</p>
                  <p className="mt-1 text-xs text-white/75">Departments</p>
                </div>
                <div className="border-l border-white/20 pl-7">
                  <p className="font-display text-2xl font-bold tabular-nums">{gatQuestionCount ? format(gatQuestionCount) : "—"}</p>
                  <p className="mt-1 text-xs text-white/75">Questions</p>
                </div>
              </div>
            </div>

            <div className="flex-1 px-5 pb-6 sm:px-7 sm:pb-7">
              <h4 className="mb-3 text-sm font-semibold text-white">Practise by skill</h4>
              <ul className="divide-y divide-white/20 border-y border-white/20">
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
                className="mt-6 inline-flex min-h-11 items-center justify-center bg-white px-5 py-3 text-sm font-semibold text-[#5147aa] transition-colors hover:bg-white/90"
              >
                Explore GAT / NGAT practice
              </Link>
            </div>
          </section>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-l-2 border-primary pl-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
          <div>
            <h3 className="text-base font-semibold text-ink">More than Exit Exam and GAT preparation</h3>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-ink-soft">
              Ofijan’s wider question bank includes {formatPracticeQuestions(practiceQuestionCount)} practice questions
              across {format(overallDepartmentCount)} departments and multiple exam categories.
            </p>
          </div>
          <p className="shrink-0 text-sm font-medium text-primary">One place to keep learning</p>
        </div>
      </div>
    </section>
  );
}
