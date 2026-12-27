import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import DepartmentLanding from "@apps/exams/components/DepartmentLanding";
import JsonLd from "@/components/SEO/JsonLd";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import ExitExamDepartmentSection from "@/components/SEO/ExitExamDepartmentSection";
import DepartmentSampleQuestions from "@/components/SEO/DepartmentSampleQuestions";
import ExitExamYearHub, { yearHubMetadata } from "@/components/SEO/ExitExamYearHub";
import { findBySlug } from "@shared/lib/exitExamDepartments";
import {
  getDepartmentExamsLookupServer,
  getDepartmentExamsServer,
  getDepartmentPremiumSampleServer,
  getDepartmentSamplesServer,
  getExitExamIndex,
} from "@shared/lib/exitExamServer";
import { peekBlueprintDirectory } from "@shared/lib/blueprintServer";
import { amharicDepartmentKeywords } from "@shared/lib/amharicExitExam";
import { breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";
import { groupExamsByExitYear, isExitExamYear, yearRangeLabel } from "@shared/lib/exitExamYears";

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
  if (withExam.length <= 50) return withExam;
  if (compactName.length <= 50) return compactName;
  const candidate = compactName.slice(0, 49);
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
  // "/exams/exit-exam/2016": every department's exams from that year. No
  // department slug is a bare year, so the two never clash.
  if (isExitExamYear(slug)) return yearHubMetadata(slug);
  const found = await resolve(slug);
  if (!found) notFound();

  const { department } = found;
  // Same cached request the page body makes below, so this adds no extra call.
  const lookup = await getDepartmentExamsLookupServer(String(department.id));
  const exams = lookup.exams;
  const count = exams.length;
  const years = groupExamsByExitYear(exams).map((g) => g.year);
  const range = yearRangeLabel(years);
  return buildPageMetadata({
    // Keep the department name and core search intent; remove the redundant
    // "Questions and Answers" phrase so most department titles fit SERP limits.
    title: departmentSeoTitle(department.name),
    description:
      count > 0
        ? `Practise ${count} ${department.name} exit exam${count === 1 ? "" : "s"}${range ? `, including exams from ${range},` : ""} with answers and explanations on Ofijan.`
        : `${department.name} exit exam preparation, practice questions and answers for Ethiopian university students.`,
    path: department.path,
    keywords: [
      `${department.name} exit exam`,
      `${department.name} exit exam questions and answers`,
      `${department.name} exit exam pdf`,
      `${department.name} model exit exam`,
      `${department.name} exit exam past papers`,
      ...years.slice(0, 3).map((y) => `${department.name} exit exam ${y}`),
      ...amharicDepartmentKeywords(department.name),
    ],
    // Only a confirmed successful empty list is grounds for noindex. An API
    // outage or malformed response must not deindex a real department page.
    noIndex: lookup.status === "ok" && count === 0,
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
  // Answered questions from this department's free exams. A department with
  // no free sample gets up to 10 questions from one premium exam instead
  // (owner-approved, Dec 2026); the backend enforces which exam and how many.
  const freeSamples = await getDepartmentSamplesServer(exams);
  const premiumSample =
    freeSamples.length === 0 ? await getDepartmentPremiumSampleServer(String(department.id), exams) : null;
  const samples = premiumSample ? [premiumSample] : freeSamples;
  const related = index.filter((d) => d.field === department.field && d.id !== department.id);

  return (
    <>
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Exit Exam", path: "/exams/exit-exam" },
          { name: `${department.name} Exit Exam`, path: department.path },
        ])}
      />
      <DepartmentLanding
        department={department}
        exams={exams}
        sponsor={<TitleSponsor page="exit_exam_department" innerClassName="" />}
      />
      <DepartmentSampleQuestions departmentName={department.name} departmentPath={department.path} groups={samples} />
      <SponsorSlot placement="exit_exam_banner" category="exit-exam" departmentId={department.id} className="py-6" />
      <ExitExamDepartmentSection department={department} exams={exams} related={related} hasBlueprint={hasBlueprint} />
    </>
  );
}

function DepartmentPageFallback({ heading }: { heading: string }) {
  return (
    <div aria-label={`${heading} page content`} aria-busy="true" className="min-h-[70vh] bg-white">
      <div className="bg-primary px-4 py-12 text-white sm:px-6 lg:px-8">
        {/* Not an h1: this placeholder and the streamed page are both in the
            server HTML, and the page's own heading is the h1. */}
        <p className="mx-auto max-w-7xl font-display text-[1.75rem] font-bold leading-tight sm:text-5xl">{heading}</p>
      </div>
      <div className="mx-auto max-w-7xl space-y-4 px-4 py-8 sm:px-6 lg:px-8">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-20 rounded-2xl bg-mist motion-safe:animate-pulse" />
        ))}
      </div>
    </div>
  );
}

export default async function Page({ params }: Params) {
  const { slug } = await params;
  if (isExitExamYear(slug)) return <ExitExamYearHub year={slug} />;
  const found = await resolve(slug);
  if (!found) notFound();

  const { department, index } = found;
  // This cache lookup never waits. The department hero can stream while the
  // public exam list is fetched, instead of making every visitor wait for it.
  const hasBlueprint = (peekBlueprintDirectory() ?? []).some((d) => String(d.id) === String(department.id));
  const heading = `${department.name} Exit Exam Questions and Answers`;

  return (
    <Suspense fallback={<DepartmentPageFallback heading={heading} />}>
      <DepartmentPageContent department={department} index={index} hasBlueprint={hasBlueprint} />
    </Suspense>
  );
}
