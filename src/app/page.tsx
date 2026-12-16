import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan – Ethiopian University Exit Exam and GAT Preparation",
  description:
    "Prepare for Ethiopia's university Exit Exam and GAT with department-based past and model questions, verified answers, detailed explanations and realistic timed practice.",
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
