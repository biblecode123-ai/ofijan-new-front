import "server-only";

import { cache } from "react";
import { normalizeHomepage } from "@apps/home/lib/normalizeHomeData";
import type { HomepageViewModel } from "@apps/home/lib/homeTypes";
import { buildIndexData, EMPTY_INDEX, type IndexData } from "./indexData";
import { cookies } from "next/headers";
import { API_BASE_URL } from './config';

const BASE_URL = API_BASE_URL;

/** When the Laravel API exposes GET /homepage, use it (one upstream round-trip). */
const HOMEPAGE_BUNDLE_PATH =
  process.env.NEXT_PUBLIC_HOMEPAGE_BUNDLE_PATH || "/homepage-disabled";

/**
 * Optional endpoint returning the most-attempted exams (e.g. "/v1/exams/popular"
 * or "/v1/most-attempted-exams"). When configured, its attempt counts are merged
 * into the exam list as `attempt_count` for downstream ranking.
 * Leave unset when the backend has no such endpoint.
 */
const POPULAR_EXAMS_PATH =
  (process.env.NEXT_PUBLIC_POPULAR_EXAMS_PATH || "")
    .replace(/^\/+|\/+$/g, "")
    .trim() || "";

/**
 * Lightweight Laravel endpoint returning only the top exams ranked by real
 * completed-attempt counts. Avoid downloading the full homepage bundle just
 * to extract this small ranking summary.
 */
const HOMEPAGE_MOST_ATTEMPTED_PATH = "/v1/homepage/most-attempted";
const HOMEPAGE_DEPARTMENTS_PATH = "/v1/homepage/departments";

const FETCH_TIMEOUT_MS = 10_000;
const REVALIDATE_SECONDS = 60;
// Public marketing/index data changes less often than signed-in dashboard data.
// A five-minute cache prevents every short ISR refresh from stampeding the Laravel API.
const PUBLIC_INDEX_REVALIDATE_SECONDS = 300;

type JsonRecord = Record<string, unknown>;

async function serverFetch<T = JsonRecord>(
  endpoint: string,
  revalidateSeconds = REVALIDATE_SECONDS,
): Promise<T | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: revalidateSeconds },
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
  const all = await serverFetch<{ data?: unknown[] }>("/exam-categories", PUBLIC_INDEX_REVALIDATE_SECONDS);
  return all?.data ?? [];
}

type HomepageApiResponse = Partial<IndexData> & { data?: Partial<IndexData> & { stats?: IndexData["stats"] } };

/** Fetch examId -> attempt-count map from the optional popular-exams endpoint. */
async function fetchPopularExamAttempts(): Promise<Map<string, number>> {
  const attempts = new Map<string, number>();
  if (!POPULAR_EXAMS_PATH) return attempts;

  const raw = await serverFetch<{ data?: unknown[]; exams?: unknown[] }>(
    `/${POPULAR_EXAMS_PATH}`, PUBLIC_INDEX_REVALIDATE_SECONDS,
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

/**
 * examId -> completed-attempt-count for the top most-attempted exams, read
 * from the homepage bundle's `most_attempted_exams` block. Empty map when the
 * endpoint is unavailable or returns nothing — ranking then falls back to the
 * API order instead of failing the page.
 */
async function fetchMostAttemptedCounts(): Promise<Map<string, number>> {
  const attempts = new Map<string, number>();

  // Prefer the small endpoint. If the backend has not been deployed yet (or
  // is rolling back), fall back to the original cached homepage bundle so
  // featured-exam ranking remains unchanged during the rollout.
  let raw = await serverFetch<HomepageApiResponse>(
    HOMEPAGE_MOST_ATTEMPTED_PATH,
    PUBLIC_INDEX_REVALIDATE_SECONDS,
  );

  if (!raw) {
    raw = await serverFetch<HomepageApiResponse>(
      "/v1/homepage",
      PUBLIC_INDEX_REVALIDATE_SECONDS,
    );
  }

  const payload = (raw?.data ?? raw) as JsonRecord | null;
  const list = payload?.most_attempted_exams;
  if (!Array.isArray(list)) return attempts;

  for (const item of list) {
    const rec = item as Record<string, unknown>;
    const id = rec.exam_id ?? rec.id;
    if (id == null) continue;
    const count = Number(rec.attempt_count ?? rec.attempts_count ?? rec.total_attempts ?? 0);
    if (count > 0) attempts.set(String(id), count);
  }
  return attempts;
}

/** Approved reviews, featured first; filtered to Exit Exam and GAT on our side. */
const TESTIMONIALS_PATH = "/v1/testimonials/published?per_page=20&featured_first=1";

async function fetchHomepageBundle(): Promise<IndexData | null> {
  const raw = await serverFetch<HomepageApiResponse>(HOMEPAGE_BUNDLE_PATH, PUBLIC_INDEX_REVALIDATE_SECONDS);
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

/** Fetch compact homepage departments, falling back to the legacy full directory during rollout. */
async function fetchHomepageDepartments(): Promise<JsonRecord | null> {
  const compact = await serverFetch<JsonRecord>(
    HOMEPAGE_DEPARTMENTS_PATH,
    PUBLIC_INDEX_REVALIDATE_SECONDS,
  );
  if (compact) return compact;

  return serverFetch<JsonRecord>("/dept-list", PUBLIC_INDEX_REVALIDATE_SECONDS);
}

/** Cached server-side index payload — avoids broken /popular endpoint and long 404 waits. */
export const getIndexDataServer = cache(async (): Promise<IndexData> => {
  try {
    const [attemptCounts, popularCounts] = await Promise.all([
      fetchMostAttemptedCounts(),
      fetchPopularExamAttempts(),
    ]);
    // Either source may be empty; the merge prefers the popular endpoint's
    // value when both provide a count for the same exam.
    const merged = new Map([...attemptCounts, ...popularCounts]);

    // Reviews are fetched on their own: the homepage bundle returns only the
    // 3 newest, and after keeping just Exit Exam and GAT reviews that can be
    // none. A wider list lets toPublicTestimonials pick the right ones.
    const [bundled, reviewsRes] = await Promise.all([
      fetchHomepageBundle(),
      serverFetch<{ data?: unknown[] }>(TESTIMONIALS_PATH, PUBLIC_INDEX_REVALIDATE_SECONDS),
    ]);
    const reviews = Array.isArray(reviewsRes?.data) ? reviewsRes.data : null;
    if (bundled) {
      return {
        ...bundled,
        exams: applyAttemptCounts(bundled.exams, merged),
        testimonials: reviews ?? bundled.testimonials,
      };
    }

    const [categories, examsRes, postsRes, scholarshipsRes, testimonialsRes, departmentsRes, statsRes] =
      await Promise.all([
        fetchCategories(),
        serverFetch<{ data?: unknown[]; exams?: unknown[] }>("/v1/allexams", PUBLIC_INDEX_REVALIDATE_SECONDS),
        serverFetch<{ data?: unknown[] }>("/posts?featured=true&per_page=6", PUBLIC_INDEX_REVALIDATE_SECONDS),
        serverFetch<{ data?: unknown[] }>("/scholarships?status=active&per_page=6", PUBLIC_INDEX_REVALIDATE_SECONDS),
        Promise.resolve(reviewsRes),
        fetchHomepageDepartments(),
        serverFetch<IndexData["stats"]>("/v1/platform-stats", PUBLIC_INDEX_REVALIDATE_SECONDS),
      ]);

    const examsRaw =
      examsRes?.data ?? examsRes?.exams ?? (Array.isArray(examsRes) ? examsRes : []);

    const departmentsRaw = departmentsRes
      ? (departmentsRes as { data?: unknown[] }).data ??
        (Array.isArray(departmentsRes) ? departmentsRes : [])
      : [];

    return buildIndexData({
      categories,
      exams: applyAttemptCounts(examsRaw, merged),
      posts: postsRes?.data,
      scholarships: scholarshipsRes?.data,
      testimonials: testimonialsRes?.data,
      departments: departmentsRaw,
      stats: statsRes ?? undefined,
    });
  } catch {
    return EMPTY_INDEX;
  }
});

/**
 * Single aggregated, normalized homepage payload for SSR and /api/homepage.
 */
export const getHomepageDataServer = cache(async (): Promise<HomepageViewModel> => {
  const index = await getIndexDataServer();
  return normalizeHomepage(index);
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
