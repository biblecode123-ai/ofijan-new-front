import { Suspense } from "react";
import YearExamsPage from "@apps/exams/pages/YearExamsPage";

export default async function YearExams({ params }: { params: Promise<{ year: string }> }) {
  const { year } = await params;
  console.log("Params in page.tsx:", year);
  return (
    <Suspense fallback={<div>Loading Exams for {year}...</div>}>
      <YearExamsPage year={year} />
    </Suspense>
  );
}
