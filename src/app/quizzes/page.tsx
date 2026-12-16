import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { getPublicQuizzesServer } from "@shared/lib/quizServer";
import QuizzesClient from "./QuizzesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Daily Quizzes and Timed Practice",
  description: "Take short timed quizzes on Ofijan to practise exit exam and NGAT topics and track your scores.",
  path: "/quizzes",
});

/** Quiz windows open and close during the day; keep the rendered list fresh. */
export const revalidate = 300;

/**
 * The public quiz list is fetched here so quiz titles are in the server
 * HTML. When the backend can't be reached the list loads in the browser as
 * before; either way the browser refreshes it once sign-in state is known.
 */
export default async function Page() {
  const firstPage = await getPublicQuizzesServer();
  return (
    <QuizzesClient
      initialQuizzes={firstPage?.quizzes ?? null}
      initialMeta={firstPage?.meta ? { current_page: firstPage.meta.current_page, last_page: firstPage.meta.last_page } : null}
    />
  );
}
