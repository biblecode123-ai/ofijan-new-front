import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import type { HeroPracticeSample } from "@apps/home/components/HeroPracticePreview";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import {
  getDepartmentExamsServer,
  getExamSampleServer,
  isFreeServerExam,
} from "@shared/lib/exitExamServer";
import type { HomepageViewModel } from "@apps/home/lib/homeTypes";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Prepare for Ethiopia's Exit Exam and NGAT (GAT) with 70,000+ practice questions across 100+ departments, model exams and timed tests.",
  path: "/",
  absoluteTitle: true,
});

// Keep the public landing page cached longer than its API refresh window.
export const revalidate = 300;

async function getHomepagePracticeSample(
  departments: HomepageViewModel["departments"],
): Promise<HeroPracticeSample | null> {
  const candidates = departments
    .filter((department) => {
      const rawCategoryId = department.exam_category_id ?? department.category_id;
      const categoryId = Number(rawCategoryId);
      const categorySlug = String(department.category_slug ?? "").toLowerCase();
      const categoryName = String(department.category_name ?? "").trim().toLowerCase();
      const isExitExam =
        rawCategoryId != null && rawCategoryId !== ""
          ? categoryId === 5
          : categorySlug === "exit-exam" || /^exit exams?$/.test(categoryName);
      return isExitExam && department.exams_count > 0;
    })
    .sort((a, b) => b.exams_count - a.exams_count || a.name.localeCompare(b.name))
    .slice(0, 3);

  // Reuse the homepage's already-fetched department directory. Only a small,
  // bounded number of public department exam lists and sample endpoints are
  // requested; the backend remains responsible for enforcing sample access.
  const departmentExamLists = await Promise.all(
    candidates.map((department) => getDepartmentExamsServer(String(department.id))),
  );
  const sampleCandidates = departmentExamLists.flatMap((exams, index) =>
    exams
      .filter(isFreeServerExam)
      .filter((exam) => (exam.questions ?? 0) > 0)
      .slice(0, 2)
      .map((exam) => ({ exam, department: candidates[index] })),
  );

  const lookups = await Promise.all(
    sampleCandidates.map(async ({ exam, department }) => ({
      exam,
      department,
      lookup: await getExamSampleServer(exam.id),
    })),
  );
  const available = lookups.find(({ lookup }) => lookup.status === "ok");
  if (!available || available.lookup.status !== "ok") return null;

  const question =
    available.lookup.sample.questions.find((item) => Boolean(item.explanation)) ??
    available.lookup.sample.questions[0];
  if (!question) return null;

  return {
    examId: available.exam.id,
    examTitle: available.exam.title,
    departmentName: available.department.name,
    questionNumber: question.number,
    totalQuestions: available.lookup.sample.totalQuestions,
    question: question.question,
    options: question.options.map((option) => ({
      id: option.label,
      text: option.text,
    })),
    correctId: question.options.find((option) => option.isCorrect)?.label ?? "",
    explanation: question.explanation,
  };
}

export default async function Home() {
  const homepage = await getHomepageDataServer();
  const practiceSample = await getHomepagePracticeSample(homepage.departments);

  return (
    <main>
      <HeroBanner sample={practiceSample} />
      {/* Exclusive title sponsor: renders nothing unless one is published
          and turned on for this page in the CMS. */}
      <TitleSponsor page="home" className="bg-mist pt-6" />
      {/* Pass the cached homepage response through so the homepage data is
          fetched only once for this render. */}
      <HomePage data={homepage} />
    </main>
  );
}
