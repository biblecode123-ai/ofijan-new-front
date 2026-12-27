import HomeLanding from "@apps/home/components/landing/HomeLanding";
import type { TryQuestionProps } from "@apps/home/components/landing/TryQuestion";
import { homeExplanation, pickHomeQuestion } from "@apps/home/lib/homeSample";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { groupExamsByExitYear } from "@shared/lib/exitExamYears";
import {
  getExamSampleServer,
  getExitExamDepartmentListsServer,
  isFreeServerExam,
  type DepartmentExamList,
} from "@shared/lib/exitExamServer";
import { getHomepageDataServer } from "@shared/lib/serverApi";

const HOMEPAGE_TITLE = "Ethiopian Exit Exam & NGAT Practice | Ofijan";

export async function generateMetadata(): Promise<Metadata> {
  const homepage = await getHomepageDataServer();
  const stats = homepage.stats;
  const format = (value: number) => value.toLocaleString("en-US");
  const facts = [
    stats.questionCount > 0 ? `${format(stats.questionCount)} practice questions` : null,
    stats.departmentCount > 0 ? `${format(stats.departmentCount)} departments` : null,
    stats.exitExamDepartmentCount > 0
      ? `${format(stats.exitExamDepartmentCount)} Exit Exam departments with active exams`
      : null,
  ].filter((value): value is string => Boolean(value));
  const description =
    "Prepare for Ethiopia's Exit Exam and NGAT/GAT with timed practice, model exams and explanations." +
    (facts.length ? ` Current totals: ${facts.join(", ")}.` : "");

  return buildPageMetadata({
    title: HOMEPAGE_TITLE,
    description,
    path: "/",
    absoluteTitle: true,
  });
}

// Keep the public landing page cached longer than its API refresh window.
export const revalidate = 300;

const POPULAR_DEPARTMENTS = 12;
const YEARS_SHOWN = 4;
/** Free exams tried before giving up on showing a question. */
const MAX_SAMPLE_LOOKUPS = 6;

/** A real question from a free exam of one of the popular departments. */
async function findSample(lists: DepartmentExamList[]): Promise<TryQuestionProps | null> {
  const candidates = lists
    .flatMap(({ department, exams }) => {
      const exam = exams.find(isFreeServerExam);
      return exam ? [{ department, exam }] : [];
    })
    .slice(0, MAX_SAMPLE_LOOKUPS);
  const lookups = await Promise.all(candidates.map(({ exam }) => getExamSampleServer(exam.id)));
  for (const [i, lookup] of lookups.entries()) {
    const question = lookup.status === "ok" ? pickHomeQuestion(lookup.sample.questions) : null;
    if (!question) continue;
    return {
      question: question.question,
      options: question.options,
      explanation: homeExplanation(question.explanation),
      departmentName: candidates[i].department.name,
      examPath: `/exam/${candidates[i].exam.id}`,
    };
  }
  return null;
}

export default async function Home() {
  // The same cached department lists the exit exam hub and year pages use.
  const [lists, homepage] = await Promise.all([getExitExamDepartmentListsServer(), getHomepageDataServer()]);
  const popularLists = [...lists]
    .sort((a, b) => b.exams.length - a.exams.length || a.department.name.localeCompare(b.department.name))
    .slice(0, POPULAR_DEPARTMENTS);
  const years = groupExamsByExitYear(lists.flatMap((l) => l.exams)).map((g) => g.year);

  return (
    <>
      <HomeLanding
        departments={lists.map((l) => l.department)}
        popular={popularLists.map((l) => l.department)}
        years={years.slice(0, YEARS_SHOWN)}
        sample={await findSample(popularLists)}
        stats={homepage.stats}
        testimonials={homepage.testimonials}
      />
      {/* Sold sponsorships only: these render nothing unless one is published
          for this page in the CMS. */}
      <TitleSponsor page="home" className="bg-white pt-6" />
      <SponsorSlot placement="homepage_top" className="bg-white py-6" />
      <SponsorSlot placement="homepage_middle" className="bg-white py-6" />
    </>
  );
}
