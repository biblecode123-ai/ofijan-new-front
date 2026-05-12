import ExamModeHandler from "@apps/exams/pages/ExamModeHandler";

export default async function ExamModePage({ 
  params 
}: { 
  params: Promise<{ id: string; mode: string }> 
}) {
  const { id, mode } = await params;
  return <ExamModeHandler examId={id} mode={mode} />;
}
