import type { Metadata } from "next";
import { permanentRedirect } from "next/navigation";
import YearExamsPage from "@apps/exams/pages/YearExamsPage";
import { noIndexMetadata } from "@shared/lib/seo";
import { isExitExamYear, yearHubPath } from "@shared/lib/exitExamYears";

type Params = { params: Promise<{ year: string }> };

// This legacy page loads a student-scoped, client-side exam list and is not a
// public SEO landing page. Valid Exit Exam years now have a crawlable public
// server-rendered destination under /exams/exit-exam/{year}.
export const metadata: Metadata = noIndexMetadata("Exams by Year");

export default async function YearExams({ params }: Params) {
  const { year } = await params;
  if (isExitExamYear(year)) permanentRedirect(yearHubPath(year));
  return <YearExamsPage year={year} />;
}
