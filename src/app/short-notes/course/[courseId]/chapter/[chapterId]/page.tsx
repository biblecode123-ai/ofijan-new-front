import type { Metadata } from "next";
import TopicBrowser from "@features/short-notes/components/TopicBrowser";
import { getCurriculumNamesServer } from "@features/short-notes/lib/curriculumServer";
import { shortNotePageSeo } from "@features/short-notes/lib/shortNoteSeo";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = Promise<{ courseId: string; chapterId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { courseId, chapterId } = await params;
  const seo = shortNotePageSeo("chapter", await getCurriculumNamesServer("chapter", chapterId));
  return buildPageMetadata({ ...seo, path: `/short-notes/course/${courseId}/chapter/${chapterId}` });
}

export default async function ChapterTopicsPage({ params }: { params: Params }) {
  const { courseId, chapterId } = await params;
  return <TopicBrowser courseId={courseId} chapterId={chapterId} />;
}
