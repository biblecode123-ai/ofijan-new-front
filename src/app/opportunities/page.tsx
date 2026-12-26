import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from "react";
import OpportunitiesPage from "@apps/opportunities/OpportunitiesPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Opportunities for Students",
  description: "Internships, trainings and other opportunities for Ethiopian students and graduates, collected by Ofijan.",
  path: "/opportunities",
});

export default function Opportunities() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
            <h1 className="text-3xl sm:text-4xl font-bold text-gray-900 mb-2">Education Opportunities</h1>
            <p className="text-gray-500 text-lg">Discover scholarships, internships, jobs, and more</p>
          </div>
        </div>
      }
    >
      <OpportunitiesPage />
    </Suspense>
  );
}
