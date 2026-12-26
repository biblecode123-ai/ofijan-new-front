import Link from "next/link";
import type { HomeCategory, HomeDepartment } from "../../lib/homeTypes";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";
import { ArrowRight, BookOpen, GraduationCap } from "lucide-react";

type Props = {
  departments: HomeDepartment[];
  categories: HomeCategory[];
  overallQuestionCount: number;
  overallDepartmentCount: number;
};

/** Homepage directory counts are calculated from the same live API payload as the exam explorer. */
export default function HomeSeoSection({ departments, categories, overallQuestionCount, overallDepartmentCount }: Props) {
  const exitDepartments = buildExitExamDepartmentIndex(departments)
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
    const departmentCategory = String(department.category_slug ?? department.category_name ?? "").toLowerCase();
    const categoryMatches = gatCategory
      ? String(department.exam_category_id ?? department.category_id ?? "") === String(gatCategory.id)
      : false;
    return categoryMatches || /\b(?:ngat|gat)\b/.test(departmentCategory);
  });
  const exitDepartmentCount = buildExitExamDepartmentIndex(departments).length;
  const gatDepartmentCount = gatDepartments.length;
  const exitQuestionCount = exitCategory?.total_questions ?? 0;
  const gatQuestionCount = gatCategory?.total_questions ?? 0;
  const format = (value: number) => value.toLocaleString("en-US");
  const hasGatData = Boolean(gatCategory) || gatDepartmentCount > 0;

  return (
    <section aria-labelledby="home-seo-heading" className="border-t border-line bg-white">
      <div className="mx-auto w-full max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <div className="mb-7 max-w-3xl">
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-primary">Prepare with Ofijan</p>
          <h2 id="home-seo-heading" className="mt-2 font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Focused preparation for Ethiopia’s major exams
          </h2>
          <p className="mt-2 text-sm leading-6 text-ink-soft sm:text-base">
            Find department-based Exit Exam practice and build your reasoning skills for the GAT / NGAT.
            Explore questions, review explanations and practise under timed conditions.
          </p>
        </div>

        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2 lg:gap-5">
          <article className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <BookOpen className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-primary">Exit Exam</span>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink-soft">
                {format(exitDepartmentCount)} departments
              </span>
            </div>
            <h3 className="mt-4 font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
              Ethiopian University Exit Exam
            </h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Prepare with department-based past and model questions, answers, explanations and timed practice.
              Check the official blueprint where it is available.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-mist/70 px-3 py-2.5">
                <p className="text-lg font-bold tabular-nums text-ink">{format(exitDepartmentCount)}</p>
                <p className="text-xs text-ink-soft">Departments</p>
              </div>
              <div className="rounded-lg bg-mist/70 px-3 py-2.5">
                <p className="text-lg font-bold tabular-nums text-ink">{exitQuestionCount ? format(exitQuestionCount) : "—"}</p>
                <p className="text-xs text-ink-soft">Practice questions</p>
              </div>
            </div>
            <div className="mt-5">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-ink">Popular departments</h4>
                <span className="text-xs text-ink-soft">Showing {exitDepartments.length} of {format(exitDepartmentCount)}</span>
              </div>
              <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {exitDepartments.map((department) => (
                  <li key={department.id} className="min-w-0">
                    <Link href={department.path} className="flex min-h-10 items-center justify-between gap-2 rounded-md px-2 py-2 text-sm text-primary hover:bg-mist">
                      <span className="min-w-0 break-words font-medium">{department.name}</span>
                      <span className="shrink-0 whitespace-nowrap text-xs text-ink-soft">{format(department.examsCount)} exams</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
            <Link href="/exams/exit-exam" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark">
              Explore all Exit Exam departments <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>

          <article className="min-w-0 rounded-xl border border-line bg-white p-4 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gold/15 text-gold-deep">
                  <GraduationCap className="h-5 w-5" aria-hidden="true" />
                </span>
                <span className="text-xs font-bold uppercase tracking-wider text-gold-deep">GAT / NGAT</span>
              </div>
              <span className="rounded-full bg-mist px-3 py-1 text-xs font-semibold text-ink-soft">
                {hasGatData ? `${format(gatDepartmentCount)} departments` : "Department data unavailable"}
              </span>
            </div>
            <h3 className="mt-4 font-display text-xl font-bold leading-tight text-ink sm:text-2xl">
              Ethiopian GAT and NGAT Preparation
            </h3>
            <p className="mt-2 text-sm leading-6 text-ink-soft">
              Practise verbal, quantitative and analytical reasoning. Review explanations and use timed mock exams
              to improve accuracy, confidence and time management.
            </p>
            <div className="mt-4 grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-mist/70 px-3 py-2.5">
                <p className="text-lg font-bold tabular-nums text-ink">{hasGatData ? format(gatDepartmentCount) : "—"}</p>
                <p className="text-xs text-ink-soft">Departments</p>
              </div>
              <div className="rounded-lg bg-mist/70 px-3 py-2.5">
                <p className="text-lg font-bold tabular-nums text-ink">{gatQuestionCount ? format(gatQuestionCount) : "—"}</p>
                <p className="text-xs text-ink-soft">Practice questions</p>
              </div>
            </div>
            <div className="mt-5">
              <h4 className="mb-2 text-sm font-bold text-ink">Practise by skill</h4>
              <ul className="grid grid-cols-1 gap-1.5">
                <li><Link href="/exams/gat#verbal-reasoning" className="flex min-h-10 items-center rounded-md px-2 py-2 text-sm font-medium text-primary hover:bg-mist">Verbal reasoning and vocabulary <ArrowRight className="ml-auto h-4 w-4" aria-hidden="true" /></Link></li>
                <li><Link href="/exams/gat#quantitative-reasoning" className="flex min-h-10 items-center rounded-md px-2 py-2 text-sm font-medium text-primary hover:bg-mist">Quantitative reasoning and mathematics <ArrowRight className="ml-auto h-4 w-4" aria-hidden="true" /></Link></li>
                <li><Link href="/exams/gat#analytical-reasoning" className="flex min-h-10 items-center rounded-md px-2 py-2 text-sm font-medium text-primary hover:bg-mist">Analytical and logical reasoning <ArrowRight className="ml-auto h-4 w-4" aria-hidden="true" /></Link></li>
              </ul>
            </div>
            <Link href="/exams/gat" className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-semibold text-primary hover:bg-mist">
              Explore GAT / NGAT practice <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </div>

        <div className="mt-6 rounded-xl border border-line bg-mist/60 px-4 py-4 sm:px-5">
          <h3 className="text-sm font-bold text-ink sm:text-base">A broad exam question bank for Ethiopian students</h3>
          <p className="mt-1 max-w-4xl text-sm leading-6 text-ink-soft">
            Ofijan’s wider exam library contains {format(70000)}+ practice questions and covers over 170 departments
            across its exam categories. Exit Exam and NGAT/GAT preparation remain the platform’s main focus.
            Counts shown above are specific to each exam category.
          </p>
        </div>
      </div>
    </section>
  );
}
