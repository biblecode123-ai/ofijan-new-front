import Link from "next/link";
import { ChevronRight } from "lucide-react";
import {
  EXIT_EXAM_HUB_PATH,
  EXIT_EXAM_PASS_MARK,
  departmentCourses,
  departmentFaqs,
  type ExitExamDepartment,
} from "@shared/lib/exitExamDepartments";
import type { ServerExam } from "@shared/lib/exitExamServer";
import { breadcrumbJsonLd, faqJsonLd, itemListJsonLd } from "@shared/lib/seo";
import { departmentYearPath, examYearKey, yearLabel } from "@shared/lib/exitExamYears";
import { AMHARIC_TEXT_CLASS, amharicDepartmentHeading } from "@shared/lib/amharicExitExam";
import JsonLd from "./JsonLd";

const MAX_EXAMS = 80;
const MAX_RELATED = 10;

/**
 * Exams grouped by year, newest first. "2016" and "2016 E.C." are one year,
 * and an exit exam year links to its own page. Exams with no usable year
 * (or a year outside the exit exam range) go under "Other exams", last.
 */
function groupByYear(exams: ServerExam[]): { key: string | null; label: string; exams: ServerExam[] }[] {
  const groups = new Map<string, ServerExam[]>();
  const other: ServerExam[] = [];
  for (const exam of exams) {
    const key = examYearKey(exam.year);
    if (key === null) other.push(exam);
    else groups.set(key, [...(groups.get(key) ?? []), exam]);
  }
  const years = [...groups.entries()]
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([key, list]) => ({ key: key as string | null, label: yearLabel(key), exams: list }));
  return other.length > 0 ? [...years, { key: null, label: "Other exams", exams: other }] : years;
}

/**
 * Server-rendered content for one exit exam department page: the exam list
 * (so every exam is linked in the first HTML), what the exam covers, how to
 * prepare, FAQs, and links to related departments, plus matching JSON-LD.
 */
export default function ExitExamDepartmentSection({
  department,
  exams,
  related,
  hasBlueprint = false,
}: {
  department: ExitExamDepartment;
  exams: ServerExam[];
  related: ExitExamDepartment[];
  /** True only when the department has a published blueprint on Ofijan. */
  hasBlueprint?: boolean;
}) {
  const { name, path } = department;
  const listed = exams.slice(0, MAX_EXAMS);
  const examCount = exams.length || department.examsCount;
  const totalQuestions = exams.reduce((sum, e) => sum + (e.questions ?? 0), 0);
  const courses = departmentCourses(name);
  const faqs = departmentFaqs(name, examCount, hasBlueprint);
  const relatedLinks = related.filter((d) => d.id !== department.id && d.examsCount > 0).slice(0, MAX_RELATED);

  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Exit Exam", path: EXIT_EXAM_HUB_PATH },
      { name: `${name} Exit Exam`, path },
    ]),
    faqJsonLd(faqs),
    ...(listed.length > 0
      ? [itemListJsonLd(`${name} exit exam questions and answers`, path, listed.map((e) => ({ name: e.title, path: `/exam/${e.id}` })))]
      : []),
  ];

  return (
    <section aria-labelledby="exit-dept-heading" className="border-t border-line bg-white">
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li><Link href={EXIT_EXAM_HUB_PATH} className="hover:text-primary">Exit Exam</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">{name}</li>
          </ol>
        </nav>

        <h2 id="exit-dept-heading" className="font-display text-2xl font-bold text-ink sm:text-3xl">
          {name} exit exam questions and answers
        </h2>
        <p lang="am" className={`mt-2 text-lg text-ink-soft ${AMHARIC_TEXT_CLASS}`}>
          {amharicDepartmentHeading(name)}
        </p>
        <div className="mt-4 max-w-3xl space-y-4 text-base leading-relaxed text-ink-soft">
          <p>
            The {name} exit exam is the national exam that {name} students in Ethiopia sit before they graduate.
            You need {EXIT_EXAM_PASS_MARK}% or more to pass.{" "}
            {examCount > 0
              ? `Ofijan has ${examCount} ${name} past and model exam${examCount === 1 ? "" : "s"}${totalQuestions > 0 ? ` with ${totalQuestions.toLocaleString("en-US")} questions` : ""}, each with the correct answer and, for most questions, an explanation.`
              : `Ofijan is adding ${name} past and model exams; this page lists them as they are published.`}
          </p>
          <p>
            Open an exam in study mode to see the answer and explanation after each question, or take it in timed
            test mode to practise under real exam conditions and get a score at the end.
          </p>
        </div>

        {listed.length > 0 && (
          <div className="mt-10">
            <h3 className="font-display text-xl font-bold text-ink">{name} past and model exams</h3>
            {groupByYear(listed).map((group) => (
              <div key={group.label} className="mt-5">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-ink-soft">
                  {group.key ? (
                    <Link href={departmentYearPath(path, group.key)} className="hover:text-primary">
                      {name} exit exam {group.label}
                    </Link>
                  ) : (
                    group.label
                  )}
                </h4>
                <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                  {group.exams.map((exam) => (
                    <li key={exam.id}>
                      <Link
                        href={`/exam/${exam.id}`}
                        className="flex items-center justify-between gap-3 rounded-xl border border-line bg-white px-4 py-3 text-sm transition-colors hover:border-primary/40 hover:bg-mist"
                      >
                        <span className="font-medium text-ink">{exam.title}</span>
                        {exam.questions && <span className="shrink-0 text-xs text-ink-soft">{exam.questions} questions</span>}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}

        <div className="mt-12 grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16">
          <div>
            <h3 className="font-display text-xl font-bold text-ink">What the {name} exit exam covers</h3>
            {courses.length > 0 ? (
              <>
                <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                  The exam tests the core courses of the {name} degree. Ofijan&apos;s study guide suggests starting with
                  these areas (a general guide, not the official blueprint):
                </p>
                <ul className="mt-3 grid list-disc gap-1 pl-5 text-sm text-ink-soft sm:grid-cols-2">
                  {courses.map((course) => <li key={course}>{course}</li>)}
                </ul>
              </>
            ) : (
              <p className="mt-3 text-sm leading-relaxed text-ink-soft">
                The exam tests the core courses of the {name} degree, as set out in the exit exam blueprint for the department.
              </p>
            )}
            <Link
              href={hasBlueprint ? `/blueprint/department/${department.id}` : "/blueprint"}
              className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:text-primary-dark"
            >
              {hasBlueprint ? `See the ${name} exit exam blueprint` : "See the exit exam blueprints by department"}
              <ChevronRight aria-hidden="true" className="h-4 w-4" />
            </Link>

            <div className="mt-7 rounded-2xl border border-line bg-mist/60 p-5">
              <h4 className="font-display text-lg font-bold text-ink">Course-by-course revision resources</h4>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Use the published blueprint to identify the courses and topics for your programme. Open a course resource
                where available, revise the relevant material, then return here to practise department-specific exam questions.
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/short-notes" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-primary ring-1 ring-line hover:bg-mist">
                  Browse course short notes <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link href="/guides/ethiopian-exit-exam-study-plan" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-primary ring-1 ring-line hover:bg-mist">
                  Build a study plan <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
                <Link href="/guides/ethiopian-exit-exam-questions-and-answers-practice" className="inline-flex items-center gap-1.5 rounded-lg bg-white px-3 py-2 text-sm font-semibold text-primary ring-1 ring-line hover:bg-mist">
                  Learn how to practise questions <ChevronRight aria-hidden="true" className="h-4 w-4" />
                </Link>
              </div>
            </div>

            <h3 className="mt-10 font-display text-xl font-bold text-ink">How to prepare</h3>
            <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm leading-relaxed text-ink-soft">
              <li>Check the blueprint for your department to see which courses carry the most questions.</li>
              <li>Work through the newest past exam in study mode and read every explanation.</li>
              <li>Take model exams in timed test mode and aim to score well above {EXIT_EXAM_PASS_MARK}%.</li>
              <li>Review the questions you got wrong and repeat the weakest courses before exam week.</li>
            </ol>
          </div>

          <div>
            <h3 className="font-display text-xl font-bold text-ink">{name} exit exam FAQ</h3>
            <div className="mt-4 divide-y divide-line rounded-[var(--radius-card)] border border-line bg-mist/60">
              {faqs.map((faq) => (
                <details key={faq.question} className="group px-5 py-4">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-4 font-semibold text-ink marker:hidden">
                    <span>{faq.question}</span>
                    <ChevronRight aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-primary transition-transform group-open:rotate-90" />
                  </summary>
                  <p className="mt-3 text-sm leading-relaxed text-ink-soft">{faq.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </div>

        {relatedLinks.length > 0 && (
          <div className="mt-12">
            <h3 className="font-display text-xl font-bold text-ink">Related exit exams</h3>
            <ul className="mt-4 flex flex-wrap gap-2">
              {relatedLinks.map((d) => (
                <li key={d.id}>
                  <Link href={d.path} className="inline-block rounded-full border border-line px-4 py-2 text-sm text-ink hover:border-primary/40 hover:bg-mist">
                    {d.name} exit exam
                  </Link>
                </li>
              ))}
              <li>
                <Link href={EXIT_EXAM_HUB_PATH} className="inline-block rounded-full border border-primary/30 px-4 py-2 text-sm font-semibold text-primary hover:bg-mist">
                  All departments
                </Link>
              </li>
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}
