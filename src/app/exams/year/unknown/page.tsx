import { Suspense } from "react";
import YearExamsPage from "@apps/exams/pages/YearExamsPage";

export default async function YearUnknownPage() {
  return (
    <Suspense fallback={<div>Loading Exams...</div>}>
      <YearExamsPage year="unknown" />
    </Suspense>
  );
}
