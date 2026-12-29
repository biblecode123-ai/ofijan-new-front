import "server-only";

import { cache } from "react";
import { API_BASE_URL } from "@shared/lib/config";
import { buildDirectory, extractUniversityRecords, toDirectoryUniversity, type DirectoryUniversity } from "./universityDirectory";

const FETCH_TIMEOUT_MS = 10_000;
const UNIVERSITY_DIRECTORY_PAGE_SIZE = 200;
const MAX_UNIVERSITY_DIRECTORY_PAGES = 50;
/** University profiles change rarely; an hour is fresh enough for crawlers. */
export const UNIVERSITY_REVALIDATE_SECONDS = 3600;

async function fetchJson(path: string): Promise<{ status: number; json: unknown } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${path}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: UNIVERSITY_REVALIDATE_SECONDS },
    });
    if (!res.ok) return { status: res.status, json: null };
    return { status: res.status, json: await res.json() };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function lastPageOf(json: unknown): number {
  if (!json || typeof json !== "object") return 1;
  const root = json as Record<string, unknown>;
  const data = root.data && typeof root.data === "object" && !Array.isArray(root.data)
    ? root.data as Record<string, unknown>
    : null;
  const meta = (root.meta && typeof root.meta === "object" ? root.meta : data?.meta) as Record<string, unknown> | undefined;
  const page = Number(meta?.last_page ?? root.last_page ?? data?.last_page ?? 1);
  return Number.isFinite(page) && page > 0 ? Math.min(Math.floor(page), MAX_UNIVERSITY_DIRECTORY_PAGES) : 1;
}

/**
 * Fetch every page of the public directory. The old single-page request could
 * silently omit institutions after the first 200, leaving their profiles out
 * of the server-rendered directory, related links and sitemap.
 */
export const getUniversityDirectoryServer = cache(async (): Promise<DirectoryUniversity[]> => {
  const first = await fetchJson(`/v1/universities?per_page=${UNIVERSITY_DIRECTORY_PAGE_SIZE}&page=1`);
  if (!first?.json) return [];

  const records = [...extractUniversityRecords(first.json)];
  const lastPage = lastPageOf(first.json);
  // Keep backend pressure bounded while avoiding a long serial chain of requests.
  // If a page in a batch fails, retain successful records and stop later batches.
  const pageConcurrency = 5;
  for (let start = 2; start <= lastPage; start += pageConcurrency) {
    const pages = Array.from(
      { length: Math.min(pageConcurrency, lastPage - start + 1) },
      (_, index) => start + index,
    );
    const results = await Promise.all(
      pages.map((page) => fetchJson(`/v1/universities?per_page=${UNIVERSITY_DIRECTORY_PAGE_SIZE}&page=${page}`)),
    );
    let batchComplete = true;
    for (const result of results) {
      if (!result?.json) {
        batchComplete = false;
        continue;
      }
      records.push(...extractUniversityRecords(result.json));
    }
    if (!batchComplete) break;
  }

  return buildDirectory(records);
});

export type UniversityLookup =
  | { status: "found"; university: DirectoryUniversity }
  | { status: "missing" }
  | { status: "unavailable" };

/** One university by slug or numeric id (the backend accepts both). */
export const getUniversityServer = cache(async (slugOrId: string): Promise<UniversityLookup> => {
  const result = await fetchJson(`/v1/universities/${encodeURIComponent(slugOrId)}`);
  if (!result) return { status: "unavailable" };
  if (result.status === 404) return { status: "missing" };
  const raw = (result.json as Record<string, unknown> | null)?.data ?? result.json;
  const university = toDirectoryUniversity(raw);
  if (university) return { status: "found", university };
  return result.status >= 500 || !result.json ? { status: "unavailable" } : { status: "missing" };
});
