import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Prepare for Ethiopia's Exit Exam and NGAT (GAT) with 70,000+ practice questions across 100+ departments, model exams and timed tests.",
  path: "/",
  absoluteTitle: true,
});

// Keep the public landing page cached longer than its API refresh window.
export const revalidate = 300;

export default function Home() {
  return (
    <main>
      <HeroBanner />
      {/* Exclusive title sponsor: renders nothing unless one is published
          and turned on for this page in the CMS. */}
      <TitleSponsor page="home" className="bg-mist pt-6" />
      {/* Rendered in order, not streamed: crawlers that don't run JavaScript
          (most AI crawlers) read the sections where they are instead of a
          loading placeholder with the content after the footer. The page is
          cached (revalidate below), so visitors don't wait for the API calls. */}
      <HomePage />
    </main>
  );
}
