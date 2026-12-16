import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("gat");

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
});

export default function ExamsGatPage() {
  return (
    <>
      {/* No spinner fallback: the page renders its heading and intro on the
          server and only the exam list waits for data. */}
      <Suspense fallback={null}>
        <CategoryExamsPage
          slug="gat"
          title="NGAT practice questions and answers"
          intro="Practise for Ethiopia's National Graduate Admission Test (NGAT, also called GAT) with verbal, quantitative and analytical reasoning questions, in study mode or as a timed test."
        />
      </Suspense>
      <CategorySeoSection seo={seo} />
    </>
  );
}
