import "server-only";

import { cache } from "react";
import { normalizeHomepage } from "@apps/home/lib/normalizeHomeData";
import type { HomepageViewModel } from "@apps/home/lib/homeTypes";
import { buildIndexData, EMPTY_INDEX, type IndexData } from "./indexData";
import { cookies } from "next/headers";
import { API_BASE_URL } from './config';
import { getExamAttemptRanking } from "./examAttempts";

const BASE_URL = API_BASE_URL;

/** When the Laravel API exposes GET /homepage, use it (one upstream round-trip). */
const HOMEPAGE_BUNDLE_PATH =
  process.env.NEXT_PUBLIC_HOMEPAGE_BUNDLE_PATH || "/homepage-disabled";

/**
 * Optional endpoint returning the most-attempted exams (e.g. "/v1/exams/popular"
 * or "/v1/most-attempted-exams"). When configured, its attempt counts are merged
 * into the exam list so the homepage "Featured Exams" ranks by real attempts.
 * Leave unset when the backend has no such endpoint — ranking then falls back to
 * any attempt-count field the exam payloads already include (or API order).
 */
const POPULAR_EXAMS_PATH =
  (process.env.NEXT_PUBLIC_POPULAR_EXAMS_PATH || "")
    .replace(/^\/+|\/+$/g, "")
    .trim() || "";

const FETCH_TIMEOUT_MS = 10_000;
const REVALIDATE_SECONDS = 60;

type JsonRecord = Record<string, unknown>;

async function serverFetch<T = JsonRecord>(
  endpoint: string,
): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });

    if (!res.ok) return null;
    const data = await res.json();
    return (Array.isArray(data) ? { data } : data) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchCategories(): Promise<unknown[]> {
  // Always fetch from /exam-categories to get all categories
  const all = await serverFetch<{ data?: unknown[] }>("/exam-categories");
  return all?.data ?? [];
}

type HomepageApiResponse = Partial<IndexData> & { data?: Partial<IndexData> & { stats?: IndexData["stats"] } };

/** Fetch examId -> attempt-count map from the optional popular-exams endpoint. */
async function fetchPopularExamAttempts(): Promise<Map<string, number>> {
  const attempts = new Map<string, number>();
  if (!POPULAR_EXAMS_PATH) return attempts;

  const raw = await serverFetch<{ data?: unknown[]; exams?: unknown[] }>(
    `/${POPULAR_EXAMS_PATH}`,
  );
  const list = raw?.data ?? raw?.exams ?? (Array.isArray(raw) ? raw : []);
  if (!Array.isArray(list)) return attempts;

  for (const item of list) {
    const rec = item as Record<string, unknown>;
    const id = rec.exam_id ?? rec.id;
    if (id == null) continue;
    const count = Number(
      rec.attempt_count ??
        rec.attempts_count ??
        rec.total_attempts ??
        rec.times_attempted ??
        rec.times_taken ??
        rec.taken_count ??
        rec.popularity ??
        0,
    );
    if (count > 0) attempts.set(String(id), count);
  }
  return attempts;
}

/** Merge the attempt-count map into a raw exam array (as `attempt_count`). */
function applyAttemptCounts(
  exams: unknown[],
  attempts: Map<string, number>,
): unknown[] {
  if (attempts.size === 0) return exams;
  return (exams ?? []).map((exam) => {
    const rec = exam as Record<string, unknown>;
    const id = rec.exam_id ?? rec.id;
    const count = id != null ? attempts.get(String(id)) : undefined;
    if (count == null) return exam;
    return { ...rec, attempt_count: count };
  });
}

async function fetchHomepageBundle(): Promise<IndexData | null> {
  const raw = await serverFetch<HomepageApiResponse>(HOMEPAGE_BUNDLE_PATH);
  if (!raw) return null;

  const payload = raw.data ?? raw;
  const hasContent =
    (Array.isArray(payload.categories) && payload.categories.length > 0) ||
    (Array.isArray(payload.exams) && payload.exams.length > 0);

  if (!hasContent) return null;

  return buildIndexData({
    categories: payload.categories,
    exams: payload.exams,
    posts: payload.posts,
    scholarships: payload.scholarships,
    testimonials: payload.testimonials,
    departments: payload.departments,
    stats: payload.stats as IndexData["stats"],
  });
}

/** Cached server-side index payload — avoids broken /popular endpoint and long 404 waits. */
export const getIndexDataServer = cache(async (): Promise<IndexData> => {
  try {
    const attemptCounts = await fetchPopularExamAttempts();

    const bundled = await fetchHomepageBundle();
    if (bundled) return { ...bundled, exams: applyAttemptCounts(bundled.exams, attemptCounts) };

    const [categories, examsRes, postsRes, scholarshipsRes, testimonialsRes, departmentsRes] =
      await Promise.all([
        fetchCategories(),
        serverFetch<{ data?: unknown[]; exams?: unknown[] }>("/v1/allexams"),
        serverFetch<{ data?: unknown[] }>("/posts?featured=true&per_page=6"),
        serverFetch<{ data?: unknown[] }>("/scholarships?status=active&per_page=6"),
        serverFetch<{ data?: unknown[] }>("/v1/testimonials/published?per_page=3"),
        serverFetch<JsonRecord>("/dept-list"),
      ]);

    const examsRaw =
      examsRes?.data ?? examsRes?.exams ?? (Array.isArray(examsRes) ? examsRes : []);

    const departmentsRaw = departmentsRes
      ? (departmentsRes as { data?: unknown[] }).data ??
        (Array.isArray(departmentsRes) ? departmentsRes : [])
      : [];

    return buildIndexData({
      categories,
      exams: applyAttemptCounts(examsRaw, attemptCounts),
      posts: postsRes?.data,
      scholarships: scholarshipsRes?.data,
      testimonials: testimonialsRes?.data,
      departments: departmentsRaw,
    });
  } catch {
    return EMPTY_INDEX;
  }
});

/**
 * Single aggregated, normalized homepage payload for SSR and /api/homepage.
 *
 * Exams are re-ordered so the most-attempted appear first: the backend exposes
 * no per-exam attempt counts, so the homepage "Featured Exams" slice is ranked
 * by attempts recorded in this app (see /api/exam-attempts).
 */
export const getHomepageDataServer = cache(async (): Promise<HomepageViewModel> => {
  const index = await getIndexDataServer();
  const homepage = normalizeHomepage(index);

  const ranking = getExamAttemptRanking();
  if (ranking.size > 0) {
    homepage.exams.sort((a, b) => {
      const rankA = ranking.get(String(a.id)) ?? 0;
      const rankB = ranking.get(String(b.id)) ?? 0;
      return rankB - rankA;
    });
  }

  return homepage;
});

/** Server-side data fetching for student dashboard */
export const getStudentDashboardDataServer = cache(async () => {
  try {
    const [categoriesRes, departmentsRes, examsRes, testimonialsRes] = await Promise.all([
      serverFetch<{ data?: unknown[] }>("/exam-categories/statistics"),
      serverFetch<JsonRecord>("/departments?per_page=1000"),
      serverFetch<{ data?: unknown[]; exams?: unknown[] }>("/v1/allexams"),
      serverFetch<{ data?: unknown[] }>("/v1/testimonials/published?per_page=3"),
    ]);

    const categories = categoriesRes?.data ?? [];
    const departmentsRaw = departmentsRes
      ? (departmentsRes as { data?: unknown[] }).data ??
        (Array.isArray(departmentsRes) ? departmentsRes : [])
      : [];
    const examsRaw = examsRes?.data ?? examsRes?.exams ?? (Array.isArray(examsRes) ? examsRes : []);
    const testimonials = testimonialsRes?.data ?? [];

    return {
      categories,
      departments: departmentsRaw,
      exams: examsRaw,
      testimonials,
    };
  } catch {
    return {
      categories: [],
      departments: [],
      exams: [],
      testimonials: [],
    };
  }
});
