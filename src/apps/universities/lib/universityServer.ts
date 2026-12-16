import "server-only";

import { cache } from "react";
import { API_BASE_URL } from "@shared/lib/config";
import { buildDirectory, toDirectoryUniversity, type DirectoryUniversity } from "./universityDirectory";

const FETCH_TIMEOUT_MS = 10_000;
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

/**
 * Every published university, fetched on the server so the directory is in
 * the first HTML. Same public endpoint the browser already uses through
 * /api/universities; no new backend API. Empty when the backend is down.
 */
export const getUniversityDirectoryServer = cache(async (): Promise<DirectoryUniversity[]> => {
  const result = await fetchJson("/v1/universities?per_page=200");
  return result?.json ? buildDirectory(result.json) : [];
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
