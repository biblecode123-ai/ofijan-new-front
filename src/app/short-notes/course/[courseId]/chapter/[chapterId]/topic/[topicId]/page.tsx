import type { Metadata } from "next";
import SubtopicBrowser from "@features/short-notes/components/SubtopicBrowser";
import { getCurriculumNamesServer } from "@features/short-notes/lib/curriculumServer";
import { shortNotePageSeo } from "@features/short-notes/lib/shortNoteSeo";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = Promise<{ courseId: string; chapterId: string; topicId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { courseId, chapterId, topicId } = await params;
  const seo = shortNotePageSeo("topic", await getCurriculumNamesServer("topic", topicId));
  return buildPageMetadata({
    ...seo,
    path: `/short-notes/course/${courseId}/chapter/${chapterId}/topic/${topicId}`,
  });
}

export default async function TopicSubtopicsPage({ params }: { params: Params }) {
  const { courseId, chapterId, topicId } = await params;
  return <SubtopicBrowser courseId={courseId} chapterId={chapterId} topicId={topicId} />;
}
