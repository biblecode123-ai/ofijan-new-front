import HomePage from "@apps/home/pages/HomeEnhanced";
import { indexAPI } from "@shared/lib/apiClient";

export const revalidate = 60;

export default async function Home() {
  const initialData = await indexAPI.getIndexData();
  
  return (
    <main>
      <HomePage initialData={initialData} />
    </main>
  );
}
