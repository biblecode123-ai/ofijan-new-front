import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import SponsorSlot from "@shared/components/ads/SponsorSlot";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";
import { getPublicCategoryExamsServer } from "@shared/lib/exitExamServer";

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
  return (
    <>
      {/* No spinner fallback: the page renders its heading and intro on the
          server and only the exam list waits for data. */}
      <div id="gat-practice-exams" className="scroll-mt-20">
        <Suspense fallback={null}>
          <CategoryExamsPage
            slug="gat"
            title="NGAT practice questions and answers"
            intro="Practise for Ethiopia's National Graduate Admission Test (NGAT, also called GAT) with verbal, quantitative and analytical reasoning questions, in study mode or as a timed test."
            initialExams={initial.exams}
            initialTotal={initial.total}
            initialLastPage={initial.lastPage}
            sponsor={<TitleSponsor page="gat" className="mb-6" innerClassName="" />}
          />
        </Suspense>
      </div>
      <SponsorSlot placement="gat_banner" category="gat" className="py-6" />
      <CategorySeoSection seo={seo} />
    </>
  );
}
