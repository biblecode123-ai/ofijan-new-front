import type { Metadata } from "next";
import { noIndexMetadata } from "@shared/lib/seo";

// Quiz Hub is a signed-in page (guests are sent to the login page) and shows
// each student's own XP, streak and quizzes, so it stays out of search
// results. A title and description still help when someone shares the link.
export const metadata: Metadata = noIndexMetadata(
  "Quiz Hub",
  "Play Ofijan's daily Exit Exam and NGAT quizzes, earn XP, keep your streak and climb your league's board.",
);

export default function QuizHubLayout({ children }: { children: React.ReactNode }) {
  return children;
}
