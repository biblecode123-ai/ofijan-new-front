import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import ExitExamDepartmentSection from "@/components/SEO/ExitExamDepartmentSection";
import { findBySlug } from "@shared/lib/exitExamDepartments";
import { getDepartmentExamsServer, getExitExamIndex } from "@shared/lib/exitExamServer";
import { peekBlueprintDirectory } from "@shared/lib/blueprintServer";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = { params: Promise<{ slug: string }> };

/**
 * Compact redundant or long department labels for the search title only.
 * The visible H1 and department name remain unchanged on the page.
 */
function departmentSeoTitle(name: string): string {
  const compactName = name
    .replace(/\s*\/\s*Business Management$/i, "")
    .replace(/^Life Long Learning/i, "Lifelong Learning")
    .replace(/\s*\/\s*/g, " & ")
    .replace(/\s+and\s+/gi, " & ")
    .replace(/\s+/g, " ")
    .trim();
  const withExam = `${compactName} Exit Exam`;
  if (withExam.length <= 51) return withExam;
  if (compactName.length <= 51) return compactName;
  const candidate = compactName.slice(0, 50);
  const lastSpace = candidate.lastIndexOf(" ");
  return `${(lastSpace > 30 ? candidate.slice(0, lastSpace) : candidate).trim()}…`;
}

/** Department exam lists change when encoders publish; refresh hourly. */
export const revalidate = 3600;

async function resolve(slug: string) {
  const index = await getExitExamIndex();
  // An empty index means the backend was unreachable: fail this render
  // instead of caching a "not found" page for every department.
  if (index.length === 0) throw new Error("Exit exam departments are unavailable");
  const department = findBySlug(index, slug);
  return department ? { department, index } : null;
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params;
  const found = await resolve(slug);
  if (!found) notFound();

  const { department } = found;
  // The index already contains the published exam count. Avoid an additional
  // department API request during metadata generation; the page body fetches
  // the actual exam list once below.
  const count = department.examsCount;
  return buildPageMetadata({
    // Keep the department name and core search intent; remove the redundant
    // "Questions and Answers" phrase so most department titles fit SERP limits.
    title: departmentSeoTitle(department.name),
    description:
      count > 0
        ? `Practise ${count} ${department.name} exit exam questions with answers and explanations on Ofijan.`
        : `${department.name} exit exam preparation, practice questions and answers for Ethiopian university students.`,
    path: department.path,
    keywords: [
      `${department.name} exit exam`,
      `${department.name} exit exam questions and answers`,
      `${department.name} exit exam pdf`,
      `${department.name} model exit exam`,
      `${department.name} exit exam past papers`,
    ],
    noIndex: count === 0,
  });
}

async function DepartmentPageContent({
  department,
  index,
  hasBlueprint,
}: {
  department: NonNullable<Awaited<ReturnType<typeof resolve>>>["department"];
  index: NonNullable<Awaited<ReturnType<typeof resolve>>>["index"];
  hasBlueprint: boolean;
}) {
  const exams = await getDepartmentExamsServer(String(department.id));
  const related = index.filter((d) => d.field === department.field && d.id !== department.id);

  return (
    <>
      <DepartmentExamsPage
        id={String(department.id)}
        heading={`${department.name} Exit Exam`}
        departmentName={department.name}
        initialExams={exams.length > 0 ? exams : undefined}
      />
      <SponsorSlot placement="exit_exam_banner" category="exit-exam" departmentId={department.id} className="py-6" />
      <ExitExamDepartmentSection department={department} exams={exams} related={related} hasBlueprint={hasBlueprint} />
    </>
  );
}

function DepartmentPageFallback({ heading }: { heading: string }) {
  return (
    <section
      aria-label={`Loading ${heading} content`}
      aria-busy="true"
      className="min-h-[70vh] bg-gray-50"
    >
      <span className="sr-only">Loading department exams and study information…</span>
      <div className="bg-gradient-to-br from-violet-700 via-purple-700 to-indigo-700 px-4 py-12 text-white sm:py-16">
        <div className="mx-auto max-w-7xl">
          <h1 className="text-3xl font-extrabold sm:text-4xl">{heading}</h1>
          <p className="mt-2 text-white">Browse exams and study materials for this department.</p>
        </div>
      </div>
      <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="h-10 w-48 animate-pulse rounded-xl bg-gray-200" />
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {[0, 1, 2, 3, 4, 5].map((item) => (
            <div key={item} className="h-44 animate-pulse rounded-2xl border border-gray-200 bg-white" />
          ))}
        </div>
      </div>
    </section>
  );
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  const found = await resolve(slug);
  if (!found) notFound();

  const { department, index } = found;
  // This cache lookup never waits. The department hero can stream while the
  // public exam list is fetched, instead of making every visitor wait for it.
  const hasBlueprint = (peekBlueprintDirectory() ?? []).some((d) => String(d.id) === String(department.id));
  const heading = `${department.name} Exit Exam`;

  return (
    <Suspense fallback={<DepartmentPageFallback heading={heading} />}>
      <DepartmentPageContent department={department} index={index} hasBlueprint={hasBlueprint} />
    </Suspense>
  );
}
