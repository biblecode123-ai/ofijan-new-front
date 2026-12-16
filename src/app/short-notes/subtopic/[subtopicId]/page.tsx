import type { Metadata } from "next";
import ShortNoteReader from "@features/short-notes/components/ShortNoteReader";
import { getCurriculumNamesServer } from "@features/short-notes/lib/curriculumServer";
import { shortNotePageSeo } from "@features/short-notes/lib/shortNoteSeo";
import { buildPageMetadata } from "@shared/lib/seo";

type Params = Promise<{ subtopicId: string }>;
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value) || undefined;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { subtopicId } = await params;
  const seo = shortNotePageSeo("subtopic", await getCurriculumNamesServer("subtopic", subtopicId));
  // The ?courseId=…&chapterId=… query only restores the sidebar; the canonical drops it.
  return buildPageMetadata({ ...seo, path: `/short-notes/subtopic/${subtopicId}` });
}

export default async function SubtopicNotePage({
  params,
  searchParams,
}: {
  params: Params;
  searchParams: SearchParams;
}) {
  const [{ subtopicId }, query] = await Promise.all([params, searchParams]);
  return (
    <ShortNoteReader
      subtopicId={subtopicId}
      initialCourseId={first(query.courseId)}
      initialChapterId={first(query.chapterId)}
      initialTopicId={first(query.topicId)}
    />
  );
}
