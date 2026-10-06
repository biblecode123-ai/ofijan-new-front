import PublicTestMode from "@apps/exams/pages/PublicTestMode";
import StudentLayout from "@shared/components/StudentLayout";

export default async function StudentExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <StudentLayout>
      <PublicTestMode examId={id} />
    </StudentLayout>
  );
}
