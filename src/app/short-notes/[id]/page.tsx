"use client";

import ProtectedShortNoteViewer from "@apps/home/pages/ProtectedShortNoteViewer";
import { useParams } from "next/navigation";

export default function ShortNoteDetailPage() {
  const params = useParams<{ id: string }>();
  const id = Array.isArray(params?.id) ? params.id[0] : params?.id;
  if (!id) return null;
  return <ProtectedShortNoteViewer noteId={id} />;
}
