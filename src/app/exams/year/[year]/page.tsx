import { Suspense } from "react";
import type { Metadata } from "next";
import YearExamsPage from "@apps/exams/pages/YearExamsPage";
import Loader from "@shared/components/Loader";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = { params: Promise<{ year: string }> };

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { year } = await params;
  const label = decodeURIComponent(year);
  return buildPageMetadata({
    title: `${label} Past Exams`,
    description: `Practise past exam papers from the ${label} academic year on Ofijan, with answers, explanations and timed mock tests.`,
    path: `/exams/year/${year}`,
  });
}

export default async function YearExams({ params }: Params) {
  const { year } = await params;
  return (
    <Suspense fallback={<Loader />}>
      <YearExamsPage year={year} />
    </Suspense>
  );
}
