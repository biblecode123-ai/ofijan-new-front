import { Suspense } from "react";
import Link from "next/link";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import DepartmentSampleQuestions from "@/components/SEO/DepartmentSampleQuestions";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";
import { getDepartmentSamplesServer, getPublicCategoryExamsServer, type ServerExam } from "@shared/lib/exitExamServer";

const seo = getCategorySeo("gat");

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
  keywords: [
    "Ethiopian GAT exam preparation",
    "NGAT practice questions Ethiopia",
    "GAT practice questions and answers",
    "GAT verbal reasoning questions",
    "GAT quantitative reasoning questions",
    "GAT analytical reasoning questions",
    "GAT vocabulary and analogy practice",
    "GAT reading comprehension practice",
    "GAT mathematics and logical reasoning",
  ],
});

export default async function ExamsGatPage() {
  const initial = await getPublicCategoryExamsServer(7);
  const sampleExams: ServerExam[] = initial.exams
    .filter((exam) => exam.id != null)
    .map((exam) => {
      const rawCount = Number(
        exam.questions_count ?? exam.question_count ?? exam.total_questions ?? exam.questions ?? 0,
      );
      const premiumValue = exam.is_premium ?? exam.isPremium;
      return {
        id: String(exam.id),
        title: String(exam.exam_title ?? exam.name ?? exam.title ?? "NGAT / GAT practice exam"),
        year:
          exam.academic_year == null || exam.academic_year === ""
            ? null
            : String(exam.academic_year),
        questions: Number.isFinite(rawCount) && rawCount > 0 ? rawCount : null,
        isPremium: premiumValue === true || premiumValue === 1 || premiumValue === "1",
        audience: String(exam.audience ?? "public").trim().toLowerCase(),
        updatedAt: typeof exam.updated_at === "string" ? exam.updated_at : null,
      };
    });
  const sampleGroups = await getDepartmentSamplesServer(sampleExams, {
    maxQuestions: 10,
    maxExams: 4,
  });
  return (
    <>
      {/* No spinner fallback: the page renders its heading and intro on the
          server and only the exam list waits for data. */}
      <div id="gat-practice-exams" className="scroll-mt-20">
        <Suspense fallback={null}>
          <CategoryExamsPage
            slug="gat"
            title="NGAT (GAT) practice questions and answers"
            intro="Practise for Ethiopia's National Graduate Admission Test (NGAT, also called GAT) with verbal, quantitative and analytical reasoning questions, in study mode or as a timed test."
            initialExams={initial.exams}
            initialTotal={initial.total}
            initialLastPage={initial.lastPage}
            sponsor={<TitleSponsor page="gat" className="mb-6" innerClassName="" />}
          />
        </Suspense>
      </div>
      <DepartmentSampleQuestions
        departmentName="NGAT / GAT"
        departmentPath="/exams/gat"
        groups={sampleGroups}
        heading="NGAT / GAT sample questions and answers"
        assessmentLabel="practice"
        educationalLevel="Graduate"
      />
      <SponsorSlot placement="gat_banner" category="gat" className="py-6" />
      <section className="border-t border-line bg-mist">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Preparation guide</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink">Build your NGAT reasoning skills</h2>
          <p className="mt-2 max-w-2xl leading-relaxed text-ink-soft">Learn how to prepare for verbal, quantitative and analytical reasoning, practise with a time strategy and review your mistakes.</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2">
            <Link href="/guides/ngat-gat-verbal-quantitative-analytical-preparation" className="font-semibold text-primary hover:underline">Complete NGAT preparation guide</Link>
            <Link href="/guides/ngat-verbal-reasoning-preparation" className="font-semibold text-primary hover:underline">Verbal reasoning</Link>
            <Link href="/guides/ngat-quantitative-reasoning-preparation" className="font-semibold text-primary hover:underline">Quantitative reasoning</Link>
            <Link href="/guides/ngat-analytical-reasoning-preparation" className="font-semibold text-primary hover:underline">Analytical reasoning</Link>
          </div>
        </div>
      </section>
      <CategorySeoSection seo={seo} />
    </>
  );
}
