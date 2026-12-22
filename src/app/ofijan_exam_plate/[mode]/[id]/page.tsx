import { notFound, permanentRedirect } from "next/navigation";
import { getPublicExamServer } from "@shared/lib/exitExamServer";

interface LegacyExamPlayerProps {
  params: Promise<{ mode: string; id: string }>;
}

/**
 * Old exam-player links were previously redirected without checking the ID.
 * Resolve them here so removed exams return a real 404 instead of redirecting
 * Google to another broken URL. A temporary API outage preserves the existing
 * destination; the canonical exam page has its own outage-safe rendering.
 */
export default async function LegacyExamPlayer({ params }: LegacyExamPlayerProps) {
  const { mode, id } = await params;

  if (!["testmode", "studymode"].includes(mode.toLowerCase()) || !/^\d+$/.test(id)) {
    notFound();
  }

  const exam = await getPublicExamServer(id);
  if (exam.status === "missing") notFound();

  permanentRedirect(`/exam/${encodeURIComponent(id)}`);
}
