import { Suspense } from "react";
import OpportunitiesPage from "@apps/opportunities/OpportunitiesPage";

export default function Opportunities() {
  return (
    <Suspense fallback={<div>Loading Opportunities...</div>}>
      <OpportunitiesPage />
    </Suspense>
  );
}
