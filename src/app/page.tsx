import { Suspense } from "react";
import HomePage from "@apps/home/pages/HomeEnhanced";
import HomeSkeleton from "@apps/home/components/HomeSkeleton";
import { getIndexDataServer } from "@shared/lib/serverApi";

export const revalidate = 60;

async function HomeWithData() {
  const initialData = await getIndexDataServer();
  return <HomePage initialData={initialData} />;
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
