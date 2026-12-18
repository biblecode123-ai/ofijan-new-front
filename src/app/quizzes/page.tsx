import type { Metadata } from "next";
import { buildPageMetadata, itemListJsonLd } from "@shared/lib/seo";
import { getPublicQuizzesServer } from "@shared/lib/quizServer";
import { groupQuizzes } from "@shared/lib/quizSchedule";
import JsonLd from "@/components/SEO/JsonLd";
import QuizzesClient from "./QuizzesClient";

const TITLE = "Timed Quizzes for Exit Exam and NGAT Practice";
const DESCRIPTION =
  "Short timed quizzes on Ofijan for Exit Exam and NGAT practice. Play while a quiz is open to earn XP, keep your streak and climb the leagues.";

/** Quiz windows open and close during the day; keep the rendered list fresh. */
export const revalidate = 300;

/**
 * While no quiz is open or coming up, the page is an empty schedule, so it
 * asks search engines not to index it (links are still followed). If the
 * backend is unavailable, the schedule cannot be verified and stays noindex.
 */
export async function generateMetadata(): Promise<Metadata> {
  const firstPage = await getPublicQuizzesServer();
  const groups = firstPage ? groupQuizzes(firstPage.quizzes) : null;
  const empty = groups !== null && groups.open.length === 0 && groups.upcoming.length === 0;
  return buildPageMetadata({ title: TITLE, description: DESCRIPTION, path: "/quizzes", noIndex: firstPage == null || empty });
}

/**
 * The public quiz list is fetched here so quiz titles are in the server
 * HTML. When the backend can't be reached the list loads in the browser;
 * either way the browser refreshes it once sign-in state is known.
 */
export default async function Page() {
  const firstPage = await getPublicQuizzesServer();
  const groups = firstPage ? groupQuizzes(firstPage.quizzes) : null;
  const listed = groups ? [...groups.open, ...groups.upcoming] : [];
  return (
    <>
      {listed.length > 0 && (
        <JsonLd
          data={itemListJsonLd(
            "Ofijan quizzes",
            "/quizzes",
            listed.map((quiz) => ({ name: quiz.title, path: `/quizzes/${quiz.id}` })),
          )}
        />
      )}
      <QuizzesClient
        initialQuizzes={firstPage?.quizzes ?? null}
        initialMeta={firstPage?.meta ? { current_page: firstPage.meta.current_page, last_page: firstPage.meta.last_page } : null}
      />
    </>
  );
}
