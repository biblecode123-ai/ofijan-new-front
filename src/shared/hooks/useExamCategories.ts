"use client";

import { useEffect, useState } from "react";
import { API_BASE_URL, API_VERSION } from "@shared/lib/config";
import { EXAM_CATEGORY_LIST } from "@shared/lib/examCategories";

/**
 * Runtime exam-category list shared by every tab surface (Short Notes,
 * Blueprint, student blueprint picker, Home departments grid).
 *
 * The list is fetched from the backend `/exam-categories` endpoint once per
 * session and cached at module level, so new categories added in the backend
 * appear without a code change. When the API is unreachable (or returns
 * nothing usable), it falls back to the bundled `EXAM_CATEGORY_LIST` from
 * `@shared/lib/examCategories`.
 */

export interface ExamCategoryItem {
  id: number;
  name: string;
  slug?: string;
  exam_count?: number;
  question_count?: number;
}

let cache: ExamCategoryItem[] | null = null;
let cacheIsFallback = false;
let inflight: Promise<ExamCategoryItem[]> | null = null;

async function loadCategories(): Promise<ExamCategoryItem[]> {
  if (cache) return cache;

  inflight ??= (async () => {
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
          exam_count: typeof c.exam_count === "number" ? c.exam_count : undefined,
          question_count: typeof c.question_count === "number" ? c.question_count : undefined,
        }))
        .filter((c) => Number.isFinite(c.id));

      if (categories.length === 0) throw new Error("empty category list");
      cache = categories;
      cacheIsFallback = false;
    } catch {
      // API unreachable — fall back to the bundled static list for this session.
      cache = [...EXAM_CATEGORY_LIST];
      cacheIsFallback = true;
    } finally {
      inflight = null;
    }

    return cache;
  })();

  return inflight;
}

export function useExamCategories(): {
  categories: ExamCategoryItem[];
  isLoading: boolean;
  /** True when the API was unreachable and the bundled list is being used. */
  isFallback: boolean;
} {
  const [categories, setCategories] = useState<ExamCategoryItem[]>(cache ?? []);
  const [isLoading, setIsLoading] = useState(cache === null);
  const [isFallback, setIsFallback] = useState(cacheIsFallback);

  useEffect(() => {
    let active = true;
    loadCategories().then((list) => {
      if (!active) return;
      setCategories(list);
      setIsFallback(cacheIsFallback);
      setIsLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  return { categories, isLoading, isFallback };
}
