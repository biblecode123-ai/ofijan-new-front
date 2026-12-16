import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import BlueprintPage from "@shared/pages/BlueprintPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Department Exam Blueprints",
  description: "See the courses, chapters and topics each department's exam covers, with question weights and expected item counts, to plan your exit exam study.",
  path: "/blueprint",
});

export default function Blueprint() {
  return <BlueprintPage />;
}
