import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import Loader from "@shared/components/Loader";
import { categoryPath, getCategorySeo } from "@shared/lib/categorySeo";
import { buildPageMetadata } from "@shared/lib/seo";

const seo = getCategorySeo("freshman-exam");

export const metadata: Metadata = buildPageMetadata({
  title: seo.title,
  description: seo.description,
  path: categoryPath(seo),
  // Ofijan now covers only the exit exam and NGAT: this page stays reachable
  // for existing links but is kept out of search results and the sitemap.
  noIndex: true,
});

export default function ExamsFreshmanExamPage() {
  return (
    <>
      <Suspense fallback={<Loader />}>
        <CategoryExamsPage slug="freshman-exam" />
      </Suspense>
      <CategorySeoSection seo={seo} />
    </>
  );
}
