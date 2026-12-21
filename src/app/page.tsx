import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import type { Metadata } from "next";
import { Suspense } from "react";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Ofijan: Ethiopian Exit Exam and NGAT (GAT) Practice",
  description:
    "Practise Ethiopian university exit exams by department and NGAT (GAT) with questions, answers and timed mock tests.",
  path: "/",
  absoluteTitle: true,
});

// Keep the public landing page cached longer than its API refresh window.
export const revalidate = 300;

function HomePageFallback() {
  return (
    <section
      aria-label="Loading exam preparation sections"
      aria-busy="true"
      className="mx-auto w-full max-w-7xl space-y-8 px-4 py-10 sm:px-6 lg:px-8"
    >
      <span className="sr-only">Loading exam preparation sections…</span>
      <div className="h-8 w-56 animate-pulse rounded-lg bg-gray-200" />
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-40 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
      <div className="h-8 w-64 animate-pulse rounded-lg bg-gray-200" />
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    </section>
  );
}

export default function Home() {
  return (
    <main>
      <HeroBanner />
      {/* Do not make the hero wait for the homepage's several API requests.
          The async content streams in after the first useful screen is sent. */}
      <Suspense fallback={<HomePageFallback />}>
        <HomePage />
      </Suspense>
    </main>
  );
}
