import { Suspense } from "react";
import HomePage from "@apps/home/pages/HomePage";
import HomeSkeleton from "@apps/home/components/HomeSkeleton";
import { getHomepageDataServer } from "@shared/lib/serverApi";

export const revalidate = 60;

async function HomeWithData() {
  const data = await getHomepageDataServer();
  return <HomePage data={data} />;
}

export default function Home() {
  return (
    <main>
      <Suspense fallback={<HomeSkeleton />}>
        <HomeWithData />
      </Suspense>
    </main>
  );
}
