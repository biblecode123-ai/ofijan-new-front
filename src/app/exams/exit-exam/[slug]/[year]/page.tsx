import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DepartmentSampleQuestions from "@/components/SEO/DepartmentSampleQuestions";
import JsonLd from "@/components/SEO/JsonLd";
import {
  ExamLinkList,
  FaqList,
  OtherYearLinks,
  YearHero,
  departmentYearJsonLd,
} from "@/components/SEO/ExitExamYearSections";
import { EXIT_EXAM_HUB_PATH, findBySlug } from "@shared/lib/exitExamDepartments";
import {
  getDepartmentExamsServer,
  getDepartmentSamplesServer,
  getExitExamIndex,
  isFreeServerExam,
} from "@shared/lib/exitExamServer";
import {
  departmentYearFaqs,
  departmentYearPath,
  departmentYearTitle,
  examsForYear,
  gregorianSpan,
  groupExamsByExitYear,
  isExitExamYear,
  yearLabel,
} from "@shared/lib/exitExamYears";
import { buildPageMetadata } from "@shared/lib/seo";
import { getBlueprintDirectoryServer } from "@shared/lib/blueprintServer";
import { amharicDepartmentYearHeading, amharicDepartmentYearKeywords } from "@shared/lib/amharicExitExam";

type Params = { params: Promise<{ slug: string; year: string }> };

/** Department exam lists change when encoders publish; refresh with the canonical five-minute inventory window. */
export const revalidate = 300;

/**
 * One department's exit exams from one academic year, for searches such as
 * "accounting exit exam 2016". The page exists only when the department has
 * exams tagged with that year; any other year is a 404.
 */
async function resolve(slug: string, year: string) {
  if (!isExitExamYear(year)) return null;
  const index = await getExitExamIndex();
  // An empty index means the backend was unreachable: fail this render
  // instead of caching a "not found" page.
  if (index.length === 0) throw new Error("Exit exam departments are unavailable");
  const department = findBySlug(index, slug);
  if (!department) return null;
  const all = await getDepartmentExamsServer(department.id);
  const exams = examsForYear(all, year);
  if (exams.length === 0) return null;
  const years = groupExamsByExitYear(all).map((g) => g.year);
  return { department, exams, years, path: departmentYearPath(department.path, year) };
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug, year } = await params;
  const found = await resolve(slug, year);
  if (!found) notFound();
  const { department, exams, path } = found;
  const label = yearLabel(year);
  const count = exams.length;
  return buildPageMetadata({
    title: departmentYearTitle(department.name, year),
    description: `${count} ${department.name} exit exam${count === 1 ? "" : "s"} from ${label} (${gregorianSpan(year)} G.C.) with answers and explanations: ${exams
      .slice(0, 2)
      .map((e) => e.title)
      .join("; ")}. Practise in study mode or as a timed test on Ofijan.`,
    path,
    keywords: [
      `${department.name} exit exam ${year}`,
      `${department.name} exit exam ${label}`,
      `${department.name} exit exam ${year} questions and answers`,
      `exit exam ${year} ${department.name}`,
      `${department.name} exit exam ${Number(year) + 8}`,
      ...amharicDepartmentYearKeywords(department.name, year),
    ],
  });
}

async function DepartmentYearSamples({
  department,
  exams,
  path,
  year,
}: {
  department: NonNullable<Awaited<ReturnType<typeof resolve>>>["department"];
  exams: NonNullable<Awaited<ReturnType<typeof resolve>>>["exams"];
  path: string;
  year: string;
}) {
  const samples = await getDepartmentSamplesServer(exams, { maxQuestions: 10, maxExams: 3 });
  return (
    <DepartmentSampleQuestions
      departmentName={department.name}
      departmentPath={path}
      groups={samples}
      heading={`${department.name} exit exam ${year} sample questions and answers`}
    />
  );
}

export default async function DepartmentYearPage({ params }: Params) {
  const { slug, year } = await params;
  const found = await resolve(slug, year);
  if (!found) notFound();

  const { department, exams, years, path } = found;
  const label = yearLabel(year);
  const freeCount = exams.filter(isFreeServerExam).length;
  const totalQuestions = exams.reduce((sum, e) => sum + (e.questions ?? 0), 0);
  // Link the blueprint only when one is published; a failed lookup just drops the link.
  const hasBlueprint = await getBlueprintDirectoryServer()
    .then((list) => list.some((d) => String(d.id) === String(department.id)))
    .catch(() => false);
  const faqs = departmentYearFaqs({
    name: department.name,
    year,
    examCount: exams.length,
    freeCount,
    otherYears: years,
  });

  return (
    <>
      <JsonLd data={departmentYearJsonLd({ department, year, path, exams, faqs })} />
      <YearHero
        heading={`${department.name} Exit Exam ${label} Questions and Answers`}
        headingAm={amharicDepartmentYearHeading(department.name, year)}
        crumbs={[
          { name: "Home", path: "/" },
          { name: "Exit Exam", path: EXIT_EXAM_HUB_PATH },
          { name: department.name, path: department.path },
          { name: label },
        ]}
      >
        <p>
          Ofijan has {exams.length} {department.name} exam{exams.length === 1 ? "" : "s"} from {label} (
          {gregorianSpan(year)} G.C.)
          {totalQuestions > 0 ? ` with ${totalQuestions.toLocaleString("en-US")} questions` : ""}. Each question has
          its correct answer, and most have an explanation.
        </p>
        <p className="text-sm text-white/90">
          Each exam&apos;s title identifies whether it is a national exit exam paper or a university model exam. Check
          current examination instructions from your university or the relevant examination authority for pass
          requirements.
        </p>
      </YearHero>

      <section className="bg-white">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-ink">
            {department.name} exit exam {label} papers
          </h2>
          <p className="mt-2 text-sm text-ink-soft">
            Open an exam in study mode to see each answer as you go, or in test mode to practise against the clock.
          </p>
          <div className="mt-6">
            <ExamLinkList exams={exams} />
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <DepartmentYearSamples department={department} exams={exams} path={path} year={year} />
      </Suspense>

      <section className="border-t border-line bg-white">
        <div className="mx-auto max-w-7xl px-4 pb-14 sm:px-6 lg:px-8">
          <OtherYearLinks department={department} year={year} years={years} hasBlueprint={hasBlueprint} />
          <FaqList faqs={faqs} heading={`${department.name} exit exam ${year}: common questions`} />
        </div>
      </section>
    </>
  );
}
