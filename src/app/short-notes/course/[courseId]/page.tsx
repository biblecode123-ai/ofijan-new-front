import type { Metadata } from "next";
import ChapterBrowser from "@features/short-notes/components/ChapterBrowser";
import { getCurriculumNamesServer } from "@features/short-notes/lib/curriculumServer";
import { shortNotePageSeo } from "@features/short-notes/lib/shortNoteSeo";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = Promise<{ courseId: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { courseId } = await params;
  const seo = shortNotePageSeo("course", await getCurriculumNamesServer("course", courseId));
  return buildPageMetadata({ ...seo, path: `/short-notes/course/${courseId}` });
}

export default async function CourseChaptersPage({ params }: { params: Params }) {
  const { courseId } = await params;
  return <ChapterBrowser courseId={courseId} />;
}
