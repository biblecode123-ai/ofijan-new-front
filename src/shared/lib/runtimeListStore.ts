"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Module-level runtime list store shared by every mounted consumer of one
 * dataset (exam categories, departments, universities).
 *
 * This is the pattern proven on useExamCategories, extracted so other
 * runtime-fetched shared data behaves identically:
 *
 *  - Cached at module level, fetched once per session and deduplicated across
 *    concurrent mounts (single in-flight request).
 *  - TTL-based stale-while-revalidate: a mount past the TTL serves the cached
 *    list instantly (no spinner) and revalidates in the background.
 *  - Every mounted consumer subscribes, so one revalidation refreshes every
 *    surface at once.
 *  - Window focus / tab visibility revalidates when stale — long-lived tabs
 *    pick up backend changes on return without a reload.
 *  - `refresh()` forces an immediate re-fetch (cache bust) even within TTL.
 *  - Failure semantics: a failed refresh keeps serving the old list and does
 *    NOT bump the timestamp, so the next mount/focus retries automatically.
 *    A failed first load serves the built-in fallback and stamps the clock so
 *    the API is not hammered (retry happens after the TTL).
 */

/** Mirrors the backend's 300s listing caches. */
export const RUNTIME_LIST_TTL_MS = 5 * 60 * 1000;

export interface RuntimeListState<T> {
  /** Current list (empty until the first load resolves). */
  data: T[];
  /** True while the first load is in flight (no data at all yet). */
  isLoading: boolean;
  /** True when the list came from the built-in fallback, not the API. */
  isFallback: boolean;
  /** Last load error (null after any successful load). */
  error: unknown;
}

export interface RuntimeListStore<T> {
  /** Load via cache/SWR semantics. Safe to call concurrently. */
  load: (force?: boolean) => Promise<T[]>;
  /** Force an immediate re-fetch, bypassing the TTL. */
  refresh: () => Promise<T[]>;
  /** Read-only snapshot (also the initial hook state). */
  snapshot: () => RuntimeListState<T>;
  /** Subscribe to state changes; returns an unsubscribe function. */
  subscribe: (listener: (state: RuntimeListState<T>) => void) => () => void;
}

export function createRuntimeListStore<T>(options: {
  fetcher: () => Promise<T[]>;
  /** Returned when the first load fails and no cache exists yet. */
  fallback: () => T[];
}): RuntimeListStore<T> {
  const { fetcher, fallback } = options;

  let cache: T[] | null = null;
  let isFallbackData = false;
  let fetchedAt = 0;
  let lastError: unknown = null;
  let inflight: Promise<T[]> | null = null;
  const listeners = new Set<(state: RuntimeListState<T>) => void>();

  const snapshot = (): RuntimeListState<T> => ({
    data: cache ?? [],
    isLoading: cache === null,
    isFallback: isFallbackData,
    error: lastError,
  });

  const emit = () => {
    const state = snapshot();
    for (const listener of listeners) listener(state);
  };

  async function load(force = false): Promise<T[]> {
    if (cache !== null && !force && Date.now() - fetchedAt <= RUNTIME_LIST_TTL_MS) {
      return cache;
    }
    if (inflight) return inflight;

    inflight = (async () => {
      try {
        const list = await fetcher();
        cache = list;
        isFallbackData = false;
        fetchedAt = Date.now();
        lastError = null;
      } catch (err) {
        lastError = err;
        if (cache === null) {
          const fb = fallback();
          if (fb.length > 0) {
            // First load failed — serve the fallback and stamp the clock so
            // the API is not hammered; the next mount/focus past the TTL
            // retries.
            cache = fb;
            isFallbackData = true;
          } else {
            // Empty fallback is a legitimate "no data" result — cache it so
            // isLoading becomes false and the UI can show an empty state
            // instead of spinning forever.
            cache = [];
            isFallbackData = false;
          }
          fetchedAt = Date.now();
        }
        // Refresh failure with existing data: keep serving it and leave the
        // timestamp untouched so the next mount/focus retries immediately.
      } finally {
        inflight = null;
      }
      emit();
      // Never rejects: on failure this resolves with the cached/fallback list,
      // or [] when even the fallback is empty (cache stays null so mounts keep
      // retrying) — promise consumers must never see null.
      return cache ?? ([] as T[]);
    })();

    return inflight;
  }

  return {
    load,
    refresh: () => load(true),
    snapshot,
    subscribe: (listener) => {
      listeners.add(listener);
      // Late subscribers (and mounts racing a completed cache-hit load) get
      // the current state immediately — a cache-hit load() resolves without
      // emitting.
      if (cache !== null) listener(snapshot());
      return () => listeners.delete(listener);
    },
  };
}

/**
 * Hook body shared by every runtime-list hook. Subscribes to the store,
 * triggers the (TTL-guarded) load, and revalidates on window focus / tab
 * visibility. The load call is a within-TTL cache hit, so focus events cost
 * nothing unless the data is actually stale.
 */
export function useRuntimeList<T>(
  store: RuntimeListStore<T>,
): RuntimeListState<T> & { refresh: () => Promise<T[]> } {
  const [state, setState] = useState<RuntimeListState<T>>(store.snapshot);

  useEffect(() => {
    let active = true;
    const unsubscribe = store.subscribe((next) => {
      if (active) setState(next);
    });

    const revalidate = () => void store.load();
    window.addEventListener("focus", revalidate);
    const onVisibility = () => {
      if (document.visibilityState === "visible") revalidate();
    };
    document.addEventListener("visibilitychange", onVisibility);

    void store.load();

    return () => {
      active = false;
      unsubscribe();
      window.removeEventListener("focus", revalidate);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [store]);

  const refresh = useCallback(() => store.refresh(), [store]);

  return { ...state, refresh };
}
