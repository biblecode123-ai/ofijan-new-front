"use client";

import { createRuntimeListStore, useRuntimeList } from "@shared/lib/runtimeListStore";
import { FALLBACK_UNIVERSITIES } from "@shared/lib/universitiesFallback";

/**
 * Runtime university list (id + name) shared by the profile academic-info
 * form and any future picker. Built on the shared `createRuntimeListStore`
 * factory (module cache, TTL-based stale-while-revalidate, listener fan-out,
 * focus/visibility revalidation, `refresh()` escape hatch — see
 * runtimeListStore.ts).
 *
 * Fetch route mirrors `universityAPI.getUniversities()`: the Next.js
 * `/api/universities` proxy, normalized to `{ id, name }`. When the API is
 * unreachable the bundled 50-entry fallback list keeps the dropdown usable.
 */

export interface UniversityItem {
  id: number | string;
  name: string;
}

function fetchUniversities(): Promise<UniversityItem[]> {
  return (async () => {
    const res = await fetch("/api/universities", { cache: "no-store" });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const json = await res.json();
    // The proxy serves its own static list with HTTP 200 + fallback:true when
    // the backend is down — that is NOT real data, so treat it as failure so
    // the store records isFallback/error (consumers gate on isFallback).
    if (json?.fallback === true) throw new Error("university proxy served fallback");
    const list = (Array.isArray(json) ? json : json?.data ?? []) as Array<Record<string, unknown>>;
    const universities = list
      .map((u) => ({
        id: (u.id ?? u.name_en ?? u.name) as number | string,
        name: String(u.name_en || u.name_am || u.name || ""),
      }))
      .filter((u) => u.name);
    if (universities.length === 0) throw new Error("empty university list");
    return universities;
  })();
}

export const universitiesStore = createRuntimeListStore<UniversityItem>({
  fetcher: fetchUniversities,
  // API unreachable on first load — the bundled static list keeps the
  // profile dropdown usable (same entries the universities module ships).
  fallback: () =>
    FALLBACK_UNIVERSITIES.map((u) => ({ id: u.id, name: u.name_en })),
});

/** Force an immediate re-fetch (e.g. after an admin university change). */
export function refreshUniversities(): Promise<UniversityItem[]> {
  return universitiesStore.refresh();
}

export function useUniversities(): {
  universities: UniversityItem[];
  isLoading: boolean;
  isFallback: boolean;
  error: unknown;
  refresh: () => Promise<UniversityItem[]>;
} {
  const { data, isLoading, isFallback, error, refresh } = useRuntimeList(universitiesStore);
  return { universities: data, isLoading, isFallback, error, refresh };
}
