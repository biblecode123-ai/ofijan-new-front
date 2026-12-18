import Link from "next/link";
import type { HomeDepartment } from "../../lib/homeTypes";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";

/**
 * Server-rendered homepage links for the two exam areas Ofijan focuses on.
 * These links remain in the initial HTML even when the interactive homepage
 * directory hydrates in the browser.
 */
export default function HomeSeoSection({ departments }: { departments: HomeDepartment[] }) {
  const featuredDepartments = buildExitExamDepartmentIndex(departments)
    .filter((department) => department.examsCount > 0)
    .sort((a, b) => b.examsCount - a.examsCount || a.name.localeCompare(b.name))
    .slice(0, 12);

  return (
    <section aria-labelledby="home-seo-heading" className="border-t border-line bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div>
            <h2 id="home-seo-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Ethiopian University Exit Exam Preparation
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Prepare for the Ethiopian university Exit Exam with department-based past and model
              questions, correct answers, explanations and timed practice. Choose your department
              to find available exams and, where published, its official exam blueprint.
            </p>
            <Link
              href="/exams/exit-exam"
              className="mt-4 inline-flex items-center font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
            >
              Explore Ethiopian Exit Exam questions and answers
            </Link>

            {featuredDepartments.length > 0 && (
              <div className="mt-7">
                <h3 className="font-display text-lg font-bold text-ink">Browse Exit Exam departments</h3>
                <ul className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                  {featuredDepartments.map((department) => (
                    <li key={department.id}>
                      <Link
                        href={department.path}
                        className="text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        {department.name} Exit Exam questions
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          <div>
            <h2 className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Ethiopian GAT and NGAT Preparation
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Practise for Ethiopia&apos;s National Graduate Admission Test (NGAT, also called GAT)
              with verbal, quantitative and analytical reasoning questions. Review answers and
              explanations, then use timed mock exams to build accuracy and time management.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li><Link href="/exams/gat#verbal-reasoning" className="font-medium text-primary hover:underline">GAT verbal reasoning and vocabulary practice</Link></li>
              <li><Link href="/exams/gat#quantitative-reasoning" className="font-medium text-primary hover:underline">GAT quantitative reasoning and mathematics practice</Link></li>
              <li><Link href="/exams/gat#analytical-reasoning" className="font-medium text-primary hover:underline">GAT analytical and logical reasoning practice</Link></li>
            </ul>
            <Link
              href="/exams/gat"
              className="mt-5 inline-flex items-center font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
            >
              Explore GAT / NGAT practice questions
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
