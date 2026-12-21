import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import JsonLd from "@/components/SEO/JsonLd";
import { SITE_NAME, absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { findById } from "@shared/lib/exitExamDepartments";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import {
  INSIGHTS_PATH,
  formatRate,
  hardestCourses,
  hasPublishableInsights,
} from "@shared/lib/exitExamInsights";
import { getExitExamInsightsServer } from "@shared/lib/exitExamInsightsServer";

/** The backend refreshes these figures every few hours. */
export const revalidate = 21600;

const TITLE = "Hardest Exit Exam Courses by Department";

export async function generateMetadata(): Promise<Metadata> {
  const insights = await getExitExamInsightsServer();
  const ready = hasPublishableInsights(insights);
  const top = ready ? hardestCourses(insights, 1)[0] : null;
  return buildPageMetadata({
    title: TITLE,
    description:
      ready && top
        ? `Which Ethiopian exit exam courses students get wrong most, from ${insights.totals.answers.toLocaleString("en-US")} practice answers on Ofijan. Hardest so far: ${top.courseName} (${top.departmentName}), ${formatRate(top.correctRate)} correct.`
        : "Which Ethiopian exit exam courses students get wrong most, by department, from practice answers on Ofijan.",
    path: INSIGHTS_PATH,
    keywords: ["hardest exit exam courses", "exit exam difficult courses", "exit exam statistics Ethiopia"],
    // Nothing to show yet (or the backend is unreachable): keep it out of the index.
    noIndex: !ready,
  });
}

export default async function ExitExamInsightsPage() {
  const [insights, index] = await Promise.all([getExitExamInsightsServer(), getExitExamIndex()]);
  const ready = hasPublishableInsights(insights);
  const hardest = ready ? hardestCourses(insights, 10) : [];
  const updated = insights?.generatedAt ? new Date(insights.generatedAt) : null;
  const updatedLabel = updated
    ? updated.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "Africa/Addis_Ababa" })
    : null;
  const practicePath = (departmentId: string) => findById(index, departmentId)?.path ?? null;

  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Exit Exam", path: "/exams/exit-exam" },
      { name: "Hardest courses", path: INSIGHTS_PATH },
    ]),
    ...(ready
      ? [
          {
            "@context": "https://schema.org",
            "@type": "Dataset",
            name: "Ethiopian exit exam practice results by department and course",
            description:
              "Share of answers correct in exit exam practice on Ofijan, by department and by course. Aggregate figures only, published when a course has enough answers from enough students.",
            url: absoluteUrl(INSIGHTS_PATH),
            creator: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
            isAccessibleForFree: true,
            spatialCoverage: { "@type": "Place", name: "Ethiopia" },
            ...(insights.generatedAt ? { dateModified: insights.generatedAt } : {}),
            variableMeasured: ["Share of answers correct (%)", "Number of answers", "Number of students"],
            measurementTechnique: "Graded answers in exit exam practice exams taken on Ofijan",
          },
        ]
      : []),
  ];

  return (
    <main className="bg-white">
      <JsonLd data={structuredData} />

      <section className="border-b border-line bg-mist">
        <div className="mx-auto max-w-5xl px-4 pb-10 pt-6 sm:px-6 sm:pt-8 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
            <ol className="flex flex-wrap items-center gap-1.5">
              <li><Link href="/" className="hover:text-primary">Home</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li><Link href="/exams/exit-exam" className="hover:text-primary">Exit Exam</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page" className="font-medium text-ink">Hardest courses</li>
            </ol>
          </nav>
          <h1 className="mt-8 max-w-3xl font-display text-[2rem] font-extrabold leading-[1.1] text-ink sm:text-5xl">
            The hardest exit exam courses, by department
          </h1>
          {ready ? (
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-ink sm:text-lg">
              From <strong className="font-semibold">{insights.totals.answers.toLocaleString("en-US")}</strong> graded
              answers by <strong className="font-semibold">{insights.totals.students.toLocaleString("en-US")}</strong>{" "}
              students practising for the exit exam on Ofijan, these are the courses where the fewest answers were
              correct.
              {hardest[0] && (
                <>
                  {" "}The hardest so far is <strong className="font-semibold">{hardest[0].courseName}</strong> in{" "}
                  {hardest[0].departmentName}, where {formatRate(hardest[0].correctRate)} of answers were correct.
                </>
              )}
              {updatedLabel && <> Figures updated {updatedLabel}.</>}
            </p>
          ) : (
            <p className="mt-5 max-w-3xl text-base leading-relaxed text-ink sm:text-lg">
              There isn&apos;t enough practice data to publish yet. Each course needs a minimum number of answers from
              enough different students before it appears here.
            </p>
          )}
        </div>
      </section>

      {ready && (
        <div className="mx-auto max-w-5xl space-y-16 px-4 py-12 sm:px-6 lg:px-8">
          <section aria-labelledby="hardest-overall">
            <h2 id="hardest-overall" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              Hardest courses overall
            </h2>
            <div className="mt-6 overflow-x-auto rounded-2xl border border-line">
              <table className="w-full min-w-[34rem] text-left text-[0.95rem]">
                <caption className="sr-only">Courses with the lowest share of correct answers, across all departments</caption>
                <thead className="bg-mist text-sm text-ink-soft">
                  <tr>
                    <th scope="col" className="px-4 py-3 font-semibold">Course</th>
                    <th scope="col" className="px-4 py-3 font-semibold">Department</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Answers correct</th>
                    <th scope="col" className="px-4 py-3 text-right font-semibold">Answers</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {hardest.map((c) => (
                    <tr key={`${c.departmentId}-${c.courseId}`}>
                      <th scope="row" className="px-4 py-3 font-semibold text-ink">{c.courseName}</th>
                      <td className="px-4 py-3 text-ink-soft">{c.departmentName}</td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums text-ink">{formatRate(c.correctRate)}</td>
                      <td className="px-4 py-3 text-right tabular-nums text-ink-soft">{c.answers.toLocaleString("en-US")}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          <section aria-labelledby="by-department">
            <h2 id="by-department" className="font-display text-2xl font-bold text-ink sm:text-3xl">
              By department
            </h2>
            <div className="mt-6 space-y-10">
              {insights.departments
                .filter((d) => d.courses.length > 0)
                .map((d) => {
                  const href = practicePath(d.departmentId);
                  return (
                    <div key={d.departmentId} className="grid gap-4 lg:grid-cols-[14rem_1fr] lg:gap-10">
                      <div>
                        <h3 className="font-display text-lg font-bold leading-snug text-ink">{d.departmentName}</h3>
                        <p className="mt-1 text-sm text-ink-soft">
                          {formatRate(d.correctRate)} correct overall, from {d.answers.toLocaleString("en-US")} answers by{" "}
                          {d.students.toLocaleString("en-US")} students
                        </p>
                        {href && (
                          <Link href={href} className="mt-2 inline-block text-sm font-semibold text-primary hover:underline">
                            Practise {d.departmentName}
                          </Link>
                        )}
                      </div>
                      <ul className="divide-y divide-line rounded-2xl border border-line">
                        {d.courses.map((c) => (
                          <li key={c.courseId} className="flex items-baseline justify-between gap-4 px-4 py-3">
                            <span className="text-ink">{c.courseName}</span>
                            <span className="shrink-0 text-sm tabular-nums text-ink-soft">
                              <strong className="font-semibold text-ink">{formatRate(c.correctRate)}</strong> of{" "}
                              {c.answers.toLocaleString("en-US")}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  );
                })}
            </div>
          </section>

          <section aria-labelledby="method" className="rounded-2xl bg-mist p-6 sm:p-8">
            <h2 id="method" className="font-display text-xl font-bold text-ink">How these figures are made</h2>
            <ul className="mt-4 list-disc space-y-2 pl-5 leading-relaxed text-ink-soft">
              <li>Every graded answer in exit exam practice exams on Ofijan counts, grouped by the course its question belongs to.</li>
              <li>
                A course appears only with at least {insights.thresholds.minCourseAnswers} answers from at least{" "}
                {insights.thresholds.minCourseStudents} different students, and a department only with at least{" "}
                {insights.thresholds.minDepartmentStudents} students. Nothing here identifies a student.
              </li>
              <li>
                These are practice results on Ofijan, not national exit exam results. Official results come from the
                Ministry of Education and each university.
              </li>
              <li>Questions without a recorded course are left out of the course figures.</li>
            </ul>
          </section>
        </div>
      )}
    </main>
  );
}
