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
    <Suspense fallback={<div>Loading Opportunities...</div>}>
      <OpportunitiesPage />
    </Suspense>
  );
}
