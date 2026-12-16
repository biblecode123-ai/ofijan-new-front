import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import DepartmentTutorialPage from "@/shared/pages/DepartmentTutorialPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Your Department Exams and Tutorials",
  description: "Department-focused exams and tutorial resources included in the Ofijan Tutorial Package.",
  path: "/tutorial",
});

export default function Page() {
  return <DepartmentTutorialPage />;
}
