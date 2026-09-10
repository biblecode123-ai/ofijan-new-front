"use client";

import { useCallback, useEffect, useState } from "react";
import { API_BASE_URL, API_VERSION } from "@shared/lib/config";
import { EXAM_CATEGORY_LIST } from "@shared/lib/examCategories";

/**
 * Runtime exam-category list shared by every tab surface (Short Notes,
 * Blueprint, student blueprint picker, Home departments grid, Exams page).
 *
 * The list is fetched from the backend `/exam-categories` endpoint and cached
 * at module level, so new categories added in the backend appear without a
 * code change. When the API is unreachable (or returns nothing usable), it
 * falls back to the bundled `EXAM_CATEGORY_LIST` from
 * `@shared/lib/examCategories`.
 *
 * Cache busting (so a backend deploy reaches an open SPA without a full page
 * reload):
 *  - The cache carries a TTL (mirroring the backend's own 300s index cache).
 *    A mount past the TTL serves the cached list immediately (no spinner) and
 *    revalidates in the background.
 *  - Every mounted consumer subscribes to updates, so one revalidation
 *    refreshes every tab surface at once.
 *  - Returning to the tab (focus/visibility) revalidates when stale — a
 *    long-lived tab picks up a deploy the next time the user looks at it.
 *  - `refresh()` / `refreshExamCategories()` force an immediate re-fetch
 *    (e.g. right after an admin creates/updates/deletes a category).
 */

export interface ExamCategoryItem {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  exam_count?: number;
  question_count?: number;
}

/** Mirrors the backend's 300s exam_categories_index_* cache. */
const CACHE_TTL_MS = 5 * 60 * 1000;

let cache: ExamCategoryItem[] | null = null;
let cacheIsFallback = false;
let cacheFetchedAt = 0;
let inflight: Promise<ExamCategoryItem[]> | null = null;

/** All mounted hook consumers — revalidation pushes to every one of them. */
const listeners = new Set<(list: ExamCategoryItem[], isFallback: boolean) => void>();

function isStale(): boolean {
  return cache === null || Date.now() - cacheFetchedAt > CACHE_TTL_MS;
}

function notifyListeners(): void {
  if (!cache) return;
  for (const listener of listeners) {
    listener(cache, cacheIsFallback);
  }
}

async function loadCategories(force = false): Promise<ExamCategoryItem[]> {
  // Fresh enough — serve the cache as-is (stale-while-revalidate below
  // handles the expired case without blocking the UI).
  if (cache && !force && !isStale()) return cache;
  if (inflight) return inflight;

  inflight = (async () => {
    let result: ExamCategoryItem[];
    try {
      const res = await fetch(`${API_BASE_URL}/${API_VERSION}/exam-categories`, {
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);

      const json = await res.json();
      const list = (Array.isArray(json) ? json : json?.data ?? []) as Array<Record<string, unknown>>;

      const categories = list
        .filter((c) => c && c.id != null && String(c.name ?? "").trim() !== "")
        .map((c) => ({
          id: typeof c.id === "number" ? c.id : Number(c.id),
          name: String(c.name).trim(),
          slug: c.slug ? String(c.slug) : undefined,
          description: c.description ? String(c.description) : undefined,
          exam_count: typeof c.exam_count === "number" ? c.exam_count : undefined,
          question_count: typeof c.question_count === "number" ? c.question_count : undefined,
        }))
        .filter((c) => Number.isFinite(c.id));

      if (categories.length === 0) throw new Error("empty category list");
      cache = categories;
      cacheIsFallback = false;
      cacheFetchedAt = Date.now();
      result = categories;
    } catch {
      if (cache === null) {
        // API unreachable on first load — fall back to the bundled static
        // list so the UI still renders tabs.
        cache = [...EXAM_CATEGORY_LIST];
        cacheIsFallback = true;
        cacheFetchedAt = Date.now();
      }
      // Refresh failure with an existing list: keep serving the old data and
      // leave the timestamp untouched so the next mount/focus retries.
      result = cache;
    } finally {
      inflight = null;
    }

    notifyListeners();
    return result;
  })();

  return inflight;
}

/**
 * Force an immediate re-fetch of the category list. Safe to call from
 * anywhere (hooks or plain modules) — e.g. after admin category CRUD.
 */
export function refreshExamCategories(): Promise<ExamCategoryItem[]> {
  return loadCategories(true);
}

// One global focus/visibility hook for the whole app, attached lazily the
// first time any consumer mounts. Revalidating only when stale keeps this
// free (at most one background fetch per TTL window per return-to-tab).
let lifecycleListenerAttached = false;
function ensureLifecycleListener(): void {
  if (lifecycleListenerAttached || typeof window === "undefined") return;
  lifecycleListenerAttached = true;

  const revalidateIfStale = () => {
    if (isStale()) void loadCategories();
  };

  window.addEventListener("focus", revalidateIfStale);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible") revalidateIfStale();
  });
}

export function useExamCategories(): {
  categories: ExamCategoryItem[];
  isLoading: boolean;
  /** True when the API was unreachable and the bundled list is being used. */
  isFallback: boolean;
  /** Force an immediate re-fetch (e.g. after admin category CRUD). */
  refresh: () => Promise<ExamCategoryItem[]>;
} {
  const [categories, setCategories] = useState<ExamCategoryItem[]>(cache ?? []);
  const [isLoading, setIsLoading] = useState(cache === null);
  const [isFallback, setIsFallback] = useState(cacheIsFallback);

  useEffect(() => {
    let active = true;
    const listener = (list: ExamCategoryItem[], fallback: boolean) => {
      setCategories(list);
      setIsFallback(fallback);
      setIsLoading(false);
    };
    listeners.add(listener);
    ensureLifecycleListener();

    // Resolves with cached data immediately, or with fresh data once the
    // (TTL-expired) background revalidation lands — either way the listener
    // above has already pushed the latest list into state.
    loadCategories().then((list) => {
      if (!active) return;
      listener(list, cacheIsFallback);
    });

    return () => {
      active = false;
      listeners.delete(listener);
    };
  }, []);

  const refresh = useCallback(() => refreshExamCategories(), []);

  return { categories, isLoading, isFallback, refresh };
}
