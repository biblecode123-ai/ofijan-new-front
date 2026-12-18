import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("real-exam");

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
  // Ofijan's public search focus is Exit Exam and NGAT/GAT only.
  noIndex: true,
});

export default function RealExamPage() {
  return (
    <>
      {/* No spinner fallback: the page renders its heading and intro on the
          server and only the exam list waits for data. */}
      <Suspense fallback={null}>
        <CategoryExamsPage
          slug="real-exam"
          title="Real exam simulation: full timed mock exams"
          intro={seo.intro[0]}
        />
      </Suspense>
      <CategorySeoSection seo={seo} />
    </>
  );
}
