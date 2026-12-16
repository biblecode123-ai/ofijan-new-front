import type { Metadata } from "next";
import ProtectedShortNoteViewer from "@apps/home/pages/ProtectedShortNoteViewer";
import { noIndexMetadata } from "@shared/lib/seo";

type Params = Promise<{ id: string }>;

/** The note itself is only served to signed-in students, so the page stays out of search. */
export const metadata: Metadata = noIndexMetadata(
  "Short Note",
  "A protected exit exam revision note for signed-in Ofijan students.",
);

export default async function ShortNoteDetailPage({ params }: { params: Params }) {
  const { id } = await params;
  return <ProtectedShortNoteViewer noteId={id} />;
}
