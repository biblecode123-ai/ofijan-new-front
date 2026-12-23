import { Suspense } from "react";
import Link from "next/link";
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
