import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import Loader from "@shared/components/Loader";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("exit-exam");

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
});

export default function ExamsExitExamPage() {
  return (
    <>
      <Suspense fallback={<Loader />}>
        <CategoryExamsPage slug="exit-exam" />
      </Suspense>
      <CategorySeoSection seo={seo} />
    </>
  );
}
