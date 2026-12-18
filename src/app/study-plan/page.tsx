import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import StudyPlanClient from "./StudyPlanClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Exit Exam and NGAT Study Plan",
  description: "Build a day-by-day study plan for the Ethiopian university Exit Exam or NGAT/GAT on Ofijan and track your preparation progress.",
  path: "/study-plan",
});

export default function Page() {
  return <StudyPlanClient />;
}
