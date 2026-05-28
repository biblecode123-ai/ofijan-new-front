import { Suspense } from "react";
import PublicExamBrowser from "@apps/exams/pages/PublicExamBrowser";
import StudentLayout from "@shared/components/StudentLayout";

export const dynamic = 'force-dynamic';

export default function StudentExamsPage() {
  return (
    <StudentLayout>
      <Suspense fallback={<div>Loading Exams...</div>}>
        <PublicExamBrowser />
      </Suspense>
    </StudentLayout>
  );
}
