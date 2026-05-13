import HomePage from "@apps/home/pages/HomeEnhanced";
import { indexAPI } from "@shared/lib/apiClient";

export default async function Home() {
  // Prefetch data on the server for better performance and SEO
  const initialData = await indexAPI.getIndexData();
  
  return (
    <main>
      <HomePage initialData={initialData} />
    </main>
  );
}
