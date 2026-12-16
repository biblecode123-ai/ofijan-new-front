import { Suspense } from "react";
import type { Metadata } from "next";
import YearExamsPage from "@apps/exams/pages/YearExamsPage";
import Loader from "@shared/components/Loader";
import { noIndexMetadata } from "@shared/lib/seo";

export const metadata: Metadata = noIndexMetadata("Exams Without a Year");

export default async function YearUnknownPage() {
  return (
    <Suspense fallback={<Loader />}>
      <YearExamsPage year="unknown" />
    </Suspense>
  );
}
