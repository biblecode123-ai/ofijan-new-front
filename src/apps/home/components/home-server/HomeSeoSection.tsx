import Link from "next/link";
import type { HomeDepartment } from "../../lib/homeTypes";
import { buildExitExamDepartmentIndex } from "@shared/lib/exitExamDepartments";
import { ArrowRight, BookOpen, GraduationCap } from "lucide-react";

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
        <div className="mb-8 rounded-2xl border border-primary/15 bg-mist/50 p-5 sm:p-6">
          <h2 className="font-display text-xl font-bold text-ink sm:text-2xl">
            A broad exam question bank for Ethiopian students
          </h2>
          <p className="mt-2 max-w-4xl text-sm leading-7 text-ink-soft sm:text-base">
            Ofijan&apos;s wider exam library contains more than 70,000 practice questions and covers
            over 100 departments across its exam categories. Exit Exam and NGAT/GAT preparation
            are the platform&apos;s main focus; the Exit Exam directory lists its own available
            departments separately.
          </p>
        </div>

        <div className="grid gap-6 lg:grid-cols-2 lg:gap-8">
          {/* Ethiopian University Exit Exam Preparation */}
          <article className="relative overflow-hidden rounded-2xl border border-line bg-mist/40 p-6 sm:p-8">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary" />
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <BookOpen className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                Exit Exam
              </span>
            </div>
            <h2
              id="home-seo-heading"
              className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl"
            >
              Ethiopian University Exit Exam Preparation
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Prepare for the Ethiopian university Exit Exam with department-based past and model
              questions, correct answers, explanations and timed practice. Choose your department
              to find available exams and, where published, its official exam blueprint.
            </p>
            <Link
              href="/exams/exit-exam"
              className="mt-4 inline-flex items-center gap-1.5 font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
            >
              Explore Ethiopian Exit Exam questions and answers
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>

            {featuredDepartments.length > 0 && (
              <div className="mt-7">
                <h3 className="font-display text-lg font-bold text-ink">Browse Exit Exam departments</h3>
                <ul className="mt-3 grid gap-x-5 gap-y-2 sm:grid-cols-2">
                  {featuredDepartments.map((department) => (
                    <li key={department.id}>
                      <Link
                        href={department.path}
                        className="group inline-flex items-center gap-1.5 text-sm font-medium text-primary underline-offset-4 hover:underline"
                      >
                        <span
                          aria-hidden="true"
                          className="h-1.5 w-1.5 rounded-full bg-primary/40 transition group-hover:bg-primary"
                        />
                        <span>{department.name} Exit Exam questions</span>
                        <span className="text-xs font-normal text-ink-soft">
                          {department.examsCount.toLocaleString("en-US")} practice exams
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </article>

          {/* Ethiopian GAT and NGAT Preparation */}
          <article className="relative overflow-hidden rounded-2xl border border-line bg-mist/40 p-6 sm:p-8">
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-gold" />
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gold/15 text-gold-deep">
                <GraduationCap className="h-5 w-5" aria-hidden="true" />
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-gold-deep">
                GAT / NGAT
              </span>
            </div>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink sm:text-3xl">
              Ethiopian GAT and NGAT Preparation
            </h2>
            <p className="mt-4 text-base leading-relaxed text-ink-soft">
              Practise for Ethiopia&apos;s National Graduate Admission Test (NGAT, also called GAT)
              with verbal, quantitative and analytical reasoning questions. Review answers and
              explanations, then use timed mock exams to build accuracy and time management.
            </p>
            <ul className="mt-5 space-y-2 text-sm">
              <li>
                <Link
                  href="/exams/gat#verbal-reasoning"
                  className="group inline-flex items-center gap-2 font-medium text-primary hover:underline"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary/40 transition group-hover:bg-primary" />
                  GAT verbal reasoning and vocabulary practice
                </Link>
              </li>
              <li>
                <Link
                  href="/exams/gat#quantitative-reasoning"
                  className="group inline-flex items-center gap-2 font-medium text-primary hover:underline"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary/40 transition group-hover:bg-primary" />
                  GAT quantitative reasoning and mathematics practice
                </Link>
              </li>
              <li>
                <Link
                  href="/exams/gat#analytical-reasoning"
                  className="group inline-flex items-center gap-2 font-medium text-primary hover:underline"
                >
                  <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-primary/40 transition group-hover:bg-primary" />
                  GAT analytical and logical reasoning practice
                </Link>
              </li>
            </ul>
            <Link
              href="/exams/gat"
              className="mt-5 inline-flex items-center gap-1.5 font-semibold text-primary underline underline-offset-4 hover:text-primary-dark"
            >
              Explore GAT / NGAT practice questions
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </article>
        </div>
      </div>
    </section>
  );
}
