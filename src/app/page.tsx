import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import HomeFeatureCards from "@apps/home/components/HomeFeatureCards";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getHomepageDataServer } from "@shared/lib/serverApi";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Prepare for Ethiopia's Exit Exam and NGAT (GAT) with 100,000+ practice questions across 170+ departments, model exams and timed tests.",
  path: "/",
  absoluteTitle: true,
});

// Keep the public landing page cached longer than its API refresh window.
export const revalidate = 300;

export default async function Home() {
  const homepage = await getHomepageDataServer();

  return (
    <main>
      <HeroBanner />
      <TitleSponsor page="home" className="bg-mist pt-6" />
      <HomeFeatureCards />
      {/* Exclusive title sponsor: renders nothing unless one is published
          and turned on for this page in the CMS. */}
      <HomePage data={homepage} />
    </main>
  );
}
