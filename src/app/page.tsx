import HomeLanding from "@apps/home/components/landing/HomeLanding";
import type { FreeExamLink } from "@apps/home/components/landing/FreeExams";
import type { TryQuestionProps } from "@apps/home/components/landing/TryQuestion";
import { pickHomeQuestion } from "@apps/home/lib/homeSample";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import { fetchPastPaperSets } from "@apps/past-papers/api";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { groupExamsByExitYear } from "@shared/lib/exitExamYears";
import {
  getExitExamDepartmentListsServer,
  getExamSampleServer,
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
/** Free exams checked for a question to show, eight at a time. */
const MAX_SAMPLE_LOOKUPS = 24;
const FREE_EXAMS_SHOWN = 4;

/**
 * A real, keyless question from a free exam, popular departments first.
 * The homepage never grades this preview; students receive feedback only
 * after submitting an answer through the authenticated exam flow.
 */
async function findSample(lists: DepartmentExamList[]): Promise<TryQuestionProps | null> {
  const candidates = lists
    .flatMap(({ department, exams }) => {
      const exam = exams.find(isFreeServerExam);
      return exam ? [{ department, exam }] : [];
    })
    .slice(0, MAX_SAMPLE_LOOKUPS);
  for (let start = 0; start < candidates.length; start += 8) {
    const batch = candidates.slice(start, start + 8);
    const lookups = await Promise.all(batch.map(({ exam }) => getExamSampleServer(exam.id)));
    for (const [i, lookup] of lookups.entries()) {
      if (lookup.status !== "ok") continue;
      const question = pickHomeQuestion(lookup.sample.questions);
      if (!question) continue;
      return {
        question: question.question,
        options: question.options,
        departmentName: batch[i].department.name,
        examPath: `/exam/${batch[i].exam.id}`,
      };
    }
  }
  return null;
}

/** One free exam from each of the most popular departments that has one. */
function pickFreeExams(lists: DepartmentExamList[]): FreeExamLink[] {
  return lists
    .flatMap(({ department, exams }) => {
      const exam = exams.find((e) => isFreeServerExam(e) && (e.questions ?? 0) > 0);
      return exam ? [{ id: exam.id, title: exam.title, departmentName: department.name, questions: exam.questions }] : [];
    })
    .slice(0, FREE_EXAMS_SHOWN);
}

export default async function Home() {
  // The same cached department lists the exit exam hub and year pages use.
  const [lists, homepage, pastPapers] = await Promise.all([
    getExitExamDepartmentListsServer(),
    getHomepageDataServer(),
    fetchPastPaperSets(undefined, revalidate),
  ]);
  const byPopularity = [...lists].sort(
    (a, b) => b.exams.length - a.exams.length || a.department.name.localeCompare(b.department.name),
  );
  const popularLists = byPopularity.slice(0, POPULAR_DEPARTMENTS);
  // Let the question preview resolve after the primary homepage shell can stream.
  const sample = findSample(byPopularity);
  const years = groupExamsByExitYear(lists.flatMap((l) => l.exams)).map((g) => g.year);

  return (
    <>
      <HomeLanding
        departments={lists.map((l) => l.department)}
        popular={popularLists.map((l) => ({ ...l.department, examCount: l.exams.length }))}
        years={years.slice(0, YEARS_SHOWN)}
        sample={sample}
        freeExams={pickFreeExams(byPopularity)}
        pastPapers={(pastPapers ?? []).map(({ slug, year_ec }) => ({ slug, year: year_ec }))}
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
