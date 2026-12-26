import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import HomeFeatureCards from "@apps/home/components/HomeFeatureCards";
import TitleSponsor from "@shared/components/ads/TitleSponsor";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getHomepageDataServer } from "@shared/lib/serverApi";

const HOMEPAGE_TITLE = "Ethiopian Exit Exam & NGAT Practice | Ofijan";

export async function generateMetadata(): Promise<Metadata> {
  const homepage = await getHomepageDataServer();
  const stats = homepage.stats;
  const format = (value: number) => value.toLocaleString("en-US");
  const facts = [
    stats.questionCount > 0 ? `${format(stats.questionCount)} practice questions` : null,
    stats.departmentCount > 0 ? `${format(stats.departmentCount)} departments` : null,
    stats.exitExamDepartmentCount > 0
      ? `${format(stats.exitExamDepartmentCount)} Exit Exam departments with active exams`
      : null,
  ].filter((value): value is string => Boolean(value));
  const description =
    "Prepare for Ethiopia's Exit Exam and NGAT/GAT with timed practice, model exams and explanations." +
    (facts.length ? ` Current totals: ${facts.join(", ")}.` : "");

  return buildPageMetadata({
    title: HOMEPAGE_TITLE,
    description,
    path: "/",
    absoluteTitle: true,
  });
}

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
