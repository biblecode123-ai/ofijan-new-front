import { Suspense } from "react";
import type { Metadata } from "next";
import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";
import CategorySeoSection from "@/components/SEO/CategorySeoSection";
import Loader from "@shared/components/Loader";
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
      <Suspense fallback={<Loader />}>
        <CategoryExamsPage slug="gat" />
      </Suspense>
      <CategorySeoSection seo={seo} />
    </>
  );
}
