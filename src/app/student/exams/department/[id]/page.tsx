import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";
import StudentLayout from "@shared/components/StudentLayout";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <StudentLayout>
      <DepartmentExamsPage id={id} />
    </StudentLayout>
  );
}
