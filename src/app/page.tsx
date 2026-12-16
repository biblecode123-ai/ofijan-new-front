import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Practise Ethiopian university exit exam questions by department and NGAT (GAT) questions, with past and model exams, answers, explanations and timed mock tests on Ofijan.",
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
