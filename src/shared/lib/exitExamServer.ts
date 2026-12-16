import "server-only";

import { cache } from "react";
import { API_BASE_URL } from "./config";
import { getHomepageDataServer } from "./serverApi";
import { buildExitExamDepartmentIndex, type ExitExamDepartment } from "./exitExamDepartments";

const FETCH_TIMEOUT_MS = 10_000;
/** Department exam lists change when encoders publish; an hour is fresh enough for crawlers. */
const REVALIDATE_SECONDS = 3600;

/**
 * Every exit exam department with its readable slug, from the same cached
 * department list the homepage uses (no extra backend call). Empty when the
 * backend is unreachable.
 */
export const getExitExamIndex = cache(async (): Promise<ExitExamDepartment[]> => {
  try {
    const data = await getHomepageDataServer();
    return buildExitExamDepartmentIndex(data.departments);
  } catch {
    return [];
  }
});

export interface ServerExam {
  id: string;
  title: string;
  year: string | null;
  questions: number | null;
  isPremium: boolean;
}

function toServerExam(raw: Record<string, unknown>): ServerExam | null {
  const id = raw?.id;
  const title = String(raw?.exam_title ?? raw?.name ?? raw?.title ?? "").trim();
  if (id == null || !title) return null;
  const year = raw.academic_year ?? raw.year ?? null;
  const count = Number(raw.questions_count ?? raw.question_count ?? raw.total_questions ?? NaN);
  return {
    id: String(id),
    title,
    year: year == null || year === "" ? null : String(year),
    questions: Number.isFinite(count) && count > 0 ? count : null,
    isPremium: Boolean(raw.is_premium ?? raw.isPremium),
  };
}

/**
 * One department's exams, fetched on the server so the exam links are in the
 * first HTML (the homepage bundle only carries the first page of exams, so
 * most departments showed none to crawlers). Uses the same public endpoint
 * the department page already calls in the browser; no new backend API.
 */
export const getDepartmentExamsServer = cache(async (id: string): Promise<ServerExam[]> => {
  for (const endpoint of [`/v1/departments/${encodeURIComponent(id)}`, `/departments/${encodeURIComponent(id)}`]) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as Record<string, unknown>;
      const data = (json?.data ?? json) as Record<string, unknown>;
      const dept = (data?.department ?? data) as Record<string, unknown>;
      const rawExams = (Array.isArray(dept?.exams) ? dept.exams : Array.isArray(data?.exams) ? data.exams : []) as Record<string, unknown>[];
      const exams = rawExams.map(toServerExam).filter((e): e is ServerExam => e !== null);
      if (exams.length > 0) {
        // Newest academic year first, then by title.
        return exams.sort(
          (a, b) => String(b.year ?? "").localeCompare(String(a.year ?? "")) || a.title.localeCompare(b.title),
        );
      }
    } catch {
      // Try the next endpoint.
    } finally {
      clearTimeout(timeout);
    }
  }
  return [];
});
