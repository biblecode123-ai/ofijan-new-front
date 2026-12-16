import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import StudyPlanClient from "./StudyPlanClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Exam Study Plan",
  description: "Build a day-by-day study plan for your exit exam or national exam on Ofijan and track your progress.",
  path: "/study-plan",
});

export default function Page() {
  return <StudyPlanClient />;
}
