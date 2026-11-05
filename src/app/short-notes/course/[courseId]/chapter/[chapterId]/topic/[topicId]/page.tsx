"use client";

import { useParams } from "next/navigation";
import SubtopicBrowser from "@features/short-notes/components/SubtopicBrowser";

export default function TopicSubtopicsPage() {
  const params = useParams<{ courseId: string; chapterId: string; topicId: string }>();
  const courseId = Array.isArray(params?.courseId) ? params.courseId[0] : params?.courseId;
  const chapterId = Array.isArray(params?.chapterId) ? params.chapterId[0] : params?.chapterId;
  const topicId = Array.isArray(params?.topicId) ? params.topicId[0] : params?.topicId;

  if (!courseId || !chapterId || !topicId) return null;

  return <SubtopicBrowser courseId={courseId} chapterId={chapterId} topicId={topicId} />;
}
