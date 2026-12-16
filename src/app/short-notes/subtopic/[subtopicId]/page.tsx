"use client";

import { Suspense } from "react";

import { useParams, useSearchParams } from "next/navigation";
import ShortNoteReader from "@features/short-notes/components/ShortNoteReader";

function SubtopicNotePageContent() {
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

// useSearchParams() needs a Suspense boundary of its own now that the root
// loading screen is gone (it was the only boundary before).
export default function SubtopicNotePage() {
  return (
    <Suspense fallback={null}>
      <SubtopicNotePageContent />
    </Suspense>
  );
}
