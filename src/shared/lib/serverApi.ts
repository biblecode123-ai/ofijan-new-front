import "server-only";

import { cache } from "react";
import { buildIndexData, EMPTY_INDEX, type IndexData } from "./indexData";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "https://ofijan.barakaagroplc.com/api";

const FETCH_TIMEOUT_MS = 3_500;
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
    return (await res.json()) as T;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function fetchCategories(): Promise<unknown[]> {
  const statistics = await serverFetch<{ data?: unknown[] }>(
    "/exam-categories/statistics",
  );
  if (statistics?.data?.length) return statistics.data;

  const all = await serverFetch<{ data?: unknown[] }>("/exam-categories");
  return all?.data ?? [];
}

/** Cached server-side index payload — avoids broken /popular endpoint and long 404 waits. */
export const getIndexDataServer = cache(async (): Promise<IndexData> => {
  try {
    const [categories, examsRes, postsRes, scholarshipsRes, testimonialsRes, departmentsRes] =
      await Promise.all([
        fetchCategories(),
        serverFetch<{ data?: unknown[]; exams?: unknown[] }>("/exams/public"),
        serverFetch<{ data?: unknown[] }>("/posts?featured=true&per_page=6"),
        serverFetch<{ data?: unknown[] }>("/scholarships?status=active&per_page=6"),
        serverFetch<{ data?: unknown[] }>("/testimonials/published?per_page=3"),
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
      exams: examsRaw,
      posts: postsRes?.data,
      scholarships: scholarshipsRes?.data,
      testimonials: testimonialsRes?.data,
      departments: departmentsRaw,
    });
  } catch {
    return EMPTY_INDEX;
  }
});
