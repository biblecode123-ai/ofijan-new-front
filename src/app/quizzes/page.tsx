import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import QuizzesClient from "./QuizzesClient";

export const metadata: Metadata = buildPageMetadata({
  title: "Daily Quizzes and Timed Practice",
  description: "Take short timed quizzes on Ofijan to practise exit exam, GAT and Grade 12 topics and track your scores.",
  path: "/quizzes",
});

export default function Page() {
  return <QuizzesClient />;
}
