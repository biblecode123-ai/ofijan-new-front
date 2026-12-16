import "server-only";

import { cache } from "react";
import { API_BASE_URL } from "@shared/lib/config";
import { curriculumNamesFrom, type CurriculumLevel, type CurriculumNames } from "./shortNoteSeo";

const FETCH_TIMEOUT_MS = 5_000;
/** Curriculum names rarely change. */
const REVALIDATE_SECONDS = 3600;

const ENDPOINT: Record<CurriculumLevel, string> = {
  course: "/curriculum/courses",
  chapter: "/curriculum/chapters",
  topic: "/curriculum/topics",
  subtopic: "/curriculum/subtopics",
};

/**
 * The name of one course, chapter, topic or subtopic, for the page title.
 * One GET to the same endpoint the browse page already calls in the browser
 * (sent without a token). Null when the id isn't numeric, the backend can't
 * be reached or the record isn't public; the page then uses a plain title.
 */
export const getCurriculumNamesServer = cache(
  async (level: CurriculumLevel, id: string): Promise<CurriculumNames | null> => {
    if (!/^\d{1,12}$/.test(id)) return null;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE_URL}${ENDPOINT[level]}/${id}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS },
      });
      if (!res.ok) return null;
      return curriculumNamesFrom(level, await res.json());
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  },
);
