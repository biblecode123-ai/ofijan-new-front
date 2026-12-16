import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import DepartmentTutorialPage from "@/shared/pages/DepartmentTutorialPage";

/**
 * The exam list here depends on the signed-in student's department, so
 * guests and crawlers only ever see the sign-in prompt: keep it out of the
 * index (links on it are still followed).
 */
export const metadata: Metadata = buildPageMetadata({
  title: "Your Department Exams and Tutorials",
  description: "Department-focused exams and tutorial resources included in the Ofijan Tutorial Package.",
  path: "/tutorial",
  noIndex: true,
});

export default function Page() {
  return <DepartmentTutorialPage />;
}
