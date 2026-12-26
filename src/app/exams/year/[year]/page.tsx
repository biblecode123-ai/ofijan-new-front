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
  const label = decodeURIComponent(year);
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <h1 className="font-display text-3xl font-bold text-gray-900">{label} past exams</h1>
          <p className="mt-2 text-gray-600">Loading past exams for {label}...</p>
          <Loader />
        </div>
      }
    >
      <YearExamsPage year={year} />
    </Suspense>
  );
}
