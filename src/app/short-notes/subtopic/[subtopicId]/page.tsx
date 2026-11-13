"use client";

import { useParams, useSearchParams } from "next/navigation";
import ShortNoteReader from "@features/short-notes/components/ShortNoteReader";

export default function SubtopicNotePage() {
  const params = useParams<{ subtopicId: string }>();
  const searchParams = useSearchParams();

  const subtopicId = Array.isArray(params?.subtopicId) ? params.subtopicId[0] : params?.subtopicId;
  const courseId = searchParams.get("courseId") || undefined;
  const chapterId = searchParams.get("chapterId") || undefined;
  const topicId = searchParams.get("topicId") || undefined;

  if (!subtopicId) return null;

  return (
    <ShortNoteReader
      subtopicId={subtopicId}
      initialCourseId={courseId}
      initialChapterId={chapterId}
      initialTopicId={topicId}
    />
  );
}
