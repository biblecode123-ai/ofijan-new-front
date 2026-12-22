import { permanentRedirect } from "next/navigation";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { findBySlug, EXIT_EXAM_HUB_PATH } from "@shared/lib/exitExamDepartments";

interface LegacyModelExamProps {
  params: Promise<{ legacy: string[] }>;
}

/**
 * Old model-exam department URLs are consolidated into the current Exit Exam
 * directory. A matching department gets its canonical landing page; unknown
 * or obsolete aliases go to the Exit Exam directory rather than a dead URL.
 */
export default async function LegacyModelExam({ params }: LegacyModelExamProps) {
  const { legacy } = await params;
  const requested = Array.isArray(legacy) ? legacy[0] : "";
  const slug = requested.toLowerCase().replace(/_/g, "-");
  const departments = await getExitExamIndex();
  const department = slug ? findBySlug(departments, slug) : undefined;

  permanentRedirect(department?.path ?? EXIT_EXAM_HUB_PATH);
}
