import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildPageMetadata } from "@shared/lib/seo";
import { quizFacts } from "@shared/lib/quizData";
import { getPublicQuizServer } from "@shared/lib/quizServer";
import QuizDetailClient from "./QuizDetailClient";

interface QuizPageProps {
  params: Promise<{ id: string }>;
}

/** Quiz windows open and close during the day; keep the rendered copy fresh. */
export const revalidate = 300;

export async function generateMetadata({ params }: QuizPageProps): Promise<Metadata> {
  const { id } = await params;
  const found = await getPublicQuizServer(id);
  if (found.status === "missing") notFound();

  if (found.status !== "ok") {
    return buildPageMetadata({
      title: "Timed Quiz",
      description: "Take a short timed quiz on Ofijan to practise exit exam and NGAT topics and earn XP.",
      path: `/quizzes/${id}`,
    });
  }

  const { quiz } = found;
  const facts = quizFacts(quiz);
  return buildPageMetadata({
    title: `${quiz.title} - Timed Quiz`,
    description: `Take the ${quiz.title} quiz on Ofijan${facts ? ` (${facts})` : ""}: one timed attempt in gaming mode that earns XP.`,
    path: `/quizzes/${id}`,
  });
}

export default async function QuizPage({ params }: QuizPageProps) {
  const { id } = await params;
  const found = await getPublicQuizServer(id);
  // Only a definite 404 from the backend; an outage still renders the page,
  // which then loads the quiz in the browser.
  if (found.status === "missing") notFound();
  return <QuizDetailClient quizId={id} initialQuiz={found.status === "ok" ? found.quiz : null} />;
}
