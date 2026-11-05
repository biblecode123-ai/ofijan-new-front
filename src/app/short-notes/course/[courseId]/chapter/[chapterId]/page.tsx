"use client";

import { useParams } from "next/navigation";
import TopicBrowser from "@features/short-notes/components/TopicBrowser";

export default function ChapterTopicsPage() {
  const params = useParams<{ courseId: string; chapterId: string }>();
  const courseId = Array.isArray(params?.courseId) ? params.courseId[0] : params?.courseId;
  const chapterId = Array.isArray(params?.chapterId) ? params.chapterId[0] : params?.chapterId;

  if (!courseId || !chapterId) return null;

  return <TopicBrowser courseId={courseId} chapterId={chapterId} />;
}
