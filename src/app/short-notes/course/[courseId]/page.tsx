"use client";

import { useParams } from "next/navigation";
import ChapterBrowser from "@features/short-notes/components/ChapterBrowser";

export default function CourseChaptersPage() {
  const params = useParams<{ courseId: string }>();
  const courseId = Array.isArray(params?.courseId) ? params.courseId[0] : params?.courseId;

  if (!courseId) return null;

  return <ChapterBrowser courseId={courseId} />;
}
