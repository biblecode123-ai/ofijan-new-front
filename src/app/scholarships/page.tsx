import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import ScholarshipPage from "@apps/scholarships/pages/ScholarshipPage";

export const metadata: Metadata = buildPageMetadata({
  title: "Scholarships for Ethiopian Students",
  description: "Current local and international scholarship opportunities for Ethiopian students, with deadlines and how to apply.",
  path: "/scholarships",
});

export default function Scholarships() {
  return <ScholarshipPage />;
}
