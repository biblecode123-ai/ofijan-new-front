import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <DepartmentExamsPage id={id} />;
}
