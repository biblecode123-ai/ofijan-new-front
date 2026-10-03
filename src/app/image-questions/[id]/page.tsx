"use client";

import ImageExamViewerPage from "@/features/image-questions/pages/ImageExamViewerPage";
import { useParams } from "next/navigation";

export default function ImageQuestionExamViewerRoute() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;

  if (!id) return null;

  return <ImageExamViewerPage examId={id} />;
}
