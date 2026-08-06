import { Suspense } from "react";
import type { Metadata } from "next";
import TutorMarketplacePage from "@apps/tutor-marketplace/TutorMarketplacePage";

export const metadata: Metadata = {
  title: "Tutor Marketplace",
  description:
    "Find the perfect tutor for grades 6–12, entrance, exit and COC exams — or become a tutor and earn. Request a tutor for free on Ofijan.",
};

export default function TutorMarketplace() {
  return (
    <Suspense fallback={<div>Loading Tutor Marketplace...</div>}>
      <TutorMarketplacePage />
    </Suspense>
  );
}
