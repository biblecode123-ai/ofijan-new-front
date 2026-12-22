import { permanentRedirect } from "next/navigation";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { findBySlug } from "@shared/lib/exitExamDepartments";
import { EXIT_EXAM_HUB_PATH } from "@shared/lib/exitExamDepartments";

interface LegacyExitExamPageProps {
  params: Promise<{ legacy: string[] }>;
}

/**
 * Resolve old URLs such as /exit-exam/Accounting/0 against the current
 * department directory. Old URLs that identify a real department go to its
 * canonical landing page; old mock-exam names and unknown aliases go to the
 * exit-exam directory instead of generating another 404.
 */
export default async function LegacyExitExamPage({ params }: LegacyExitExamPageProps) {
  const { legacy } = await params;
  const requestedSlug = Array.isArray(legacy) ? legacy[0] : "";
  const departments = await getExitExamIndex();
  const department = requestedSlug ? findBySlug(departments, requestedSlug) : undefined;

  permanentRedirect(department?.path ?? EXIT_EXAM_HUB_PATH);
}
