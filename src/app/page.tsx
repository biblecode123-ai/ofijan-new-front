import HomePage from "@apps/home/pages/HomePage";
import HeroBanner from "@apps/home/components/HeroBanner";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import type { Metadata } from 'next';

export const revalidate = 60;

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

export const metadata: Metadata = {
  alternates: {
    canonical: siteUrl,
  },
};

export default async function Home() {
  // The page is ISR-cached (revalidate=60), so the data fetch normally resolves
  // from cache instantly. Everything used to sit behind a <Suspense> skeleton,
  // which forced the browser to paint a placeholder and then swap the entire
  // page (measured CLS 1.0) — far worse than letting the cached HTML arrive
  // complete. The static hero is also extracted (HeroBanner) so the LCP banner
  // and headline are in the first paint regardless of fetch timing.
  const data = await getHomepageDataServer();

  return (
    <main>
      <HeroBanner />
      <HomePage data={data} />
    </main>
  );
}
