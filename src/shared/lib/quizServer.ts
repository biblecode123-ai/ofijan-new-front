import "server-only";

import { cache } from "react";
import { API_BASE_URL_WITH_VERSION } from "./config";
import type { QuizEngineQuiz } from "./apiTypes";
import { extractPublicQuiz, extractPublicQuizList, type PublicQuizPage } from "./quizData";

const FETCH_TIMEOUT_MS = 8_000;
/**
 * Quiz windows open and close during the day and the list carries a
 * countdown, so keep the cached copy short. The browser still reloads the
 * list (with the student's own attempts) after it starts.
 */
const REVALIDATE_SECONDS = 300;

async function getJson(path: string): Promise<{ status: number; json: unknown } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL_WITH_VERSION}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return { status: res.status, json: null };
    return { status: res.status, json: await res.json() };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * The first page of the public quiz list (GET /v1/quizzes/public, the
 * endpoint guests already load in the browser), so quiz titles are in the
 * first HTML. Null when the backend can't be reached.
 */
export const getPublicQuizzesServer = cache(async (): Promise<PublicQuizPage | null> => {
  const res = await getJson("/quizzes/public");
  if (!res || res.json == null) return null;
  return extractPublicQuizList(res.json);
});

export type PublicQuizLookup =
  | { status: "ok"; quiz: QuizEngineQuiz }
  /** The backend answered 404: no such quiz. */
  | { status: "missing" }
  /** The backend could not be reached or answered with an error. */
  | { status: "error" };

/**
 * One quiz (GET /v1/quizzes/public/{id}, the endpoint the detail page uses
 * for guests). "missing" only on a 404, so an outage never 404s a real quiz.
 */
export const getPublicQuizServer = cache(async (id: string): Promise<PublicQuizLookup> => {
  if (!/^\d{1,12}$/.test(id)) return { status: "missing" };
  const res = await getJson(`/quizzes/public/${encodeURIComponent(id)}`);
  if (!res) return { status: "error" };
  if (res.status === 404) return { status: "missing" };
  if (res.json == null) return { status: "error" };
  const quiz = extractPublicQuiz(res.json);
  return quiz ? { status: "ok", quiz } : { status: "error" };
});
