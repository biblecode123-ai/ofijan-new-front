import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Practise Ethiopian university exit exams by department and NGAT (GAT) with questions, answers and timed mock tests.",
  path: "/",
  absoluteTitle: true,
});

export const revalidate = 60;

export default async function Home() {
  const data = await getHomepageDataServer();

  return (
    <main>
      <HeroBanner />
      <HomePage data={data} />
    </main>
  );
}
