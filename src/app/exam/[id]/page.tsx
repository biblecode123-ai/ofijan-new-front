import PublicTestMode from "@apps/exams/pages/PublicTestMode";
import { Suspense } from "react";

export default async function PublicExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div>Loading Exam...</div>}>
      <PublicTestMode examId={id} />
    </Suspense>
  );
}
