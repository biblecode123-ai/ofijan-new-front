import CategoryExamsPage from "@apps/exams/pages/CategoryExamsPage";

export default async function ExamCategoryPage({ params }: { params: Promise<{ category: string }> }) {
  const { category } = await params;
  return <CategoryExamsPage slug={category} />;
}
