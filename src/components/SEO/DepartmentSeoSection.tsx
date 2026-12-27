import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { HomeDepartment, HomeExam } from "@apps/home/lib/homeTypes";
import { breadcrumbJsonLd, itemListJsonLd } from "@shared/lib/seo";
import JsonLd from "./JsonLd";

const MAX_EXAMS = 60;

function examTitle(exam: HomeExam): string {
  return String(exam.exam_title || exam.name || exam.title || "").trim();
}

/**
 * Server-rendered summary under a department's exam list: breadcrumbs, a
 * short description and crawlable links to the department's exams, so the
 * page has real content for crawlers that do not run JavaScript.
 */
export default function DepartmentSeoSection({
  department,
  categoryName,
  exams,
  hasBlueprint = false,
}: {
  department: HomeDepartment;
  categoryName: string | null;
  exams: HomeExam[];
  hasBlueprint?: boolean;
}) {
  const path = `/exams/department/${department.id}`;
  const label = categoryName ? `${department.name} ${categoryName}` : department.name;
  const listed = exams
    .filter((e) => examTitle(e))
    .slice(0, MAX_EXAMS)
    .map((e) => ({
      name: examTitle(e),
      path: `/exam/${e.id}`,
      meta: e.totalQuestions ? `${e.totalQuestions} questions` : undefined,
    }));

  return (
    <section aria-labelledby="department-about-heading" className="border-t border-line bg-white">
      <JsonLd
        data={[
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "Exams", path: "/exams" },
            { name: department.name, path },
          ]),
          ...(listed.length > 0 ? [itemListJsonLd(`${label} exams`, path, listed)] : []),
        ]}
      />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li>
              <Link href="/" className="hover:text-primary">
                Home
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li>
              <Link href="/exams" className="hover:text-primary">
                Exams
              </Link>
            </li>
            <li aria-hidden="true">
              <ChevronRight className="h-3.5 w-3.5" />
            </li>
            <li aria-current="page" className="font-medium text-ink">
              {department.name}
            </li>
          </ol>
        </nav>
        <h2
          id="department-about-heading"
          className="font-display text-2xl font-bold text-ink sm:text-3xl"
        >
          {label} practice exams
        </h2>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-ink-soft">
          Practise past and model {label} questions on Ofijan. Open any exam in study mode to see
          answers and explanations as you go, or in timed test mode to practise under real exam
          conditions.
          {hasBlueprint
            ? " The department blueprint shows which courses and topics the exam covers."
            : ""}
        </p>
        {listed.length > 0 && (
          <ul className="mt-8 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {listed.map((item) => (
              <li key={item.path}>
                <Link
                  href={item.path}
                  className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
                >
                  <span className="font-medium text-ink">{item.name}</span>
                  {item.meta && <span className="shrink-0 text-xs text-ink-soft">{item.meta}</span>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {hasBlueprint && (
          <Link
            href={`/blueprint/department/${department.id}`}
            className="mt-8 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
          >
            See the {department.name} exam blueprint
            <ChevronRight aria-hidden="true" className="h-4 w-4" />
          </Link>
        )}
      </div>
    </section>
  );
}
