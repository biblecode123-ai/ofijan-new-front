"use client";

import { createRuntimeListStore, useRuntimeList } from "@shared/lib/runtimeListStore";
import { API_BASE_URL, API_VERSION } from "@shared/lib/config";
import { EXAM_CATEGORY_LIST, isStudentFacingCategory } from "@shared/lib/examCategories";

/**
 * Runtime exam-category list shared by every tab surface (Short Notes,
 * Blueprint, student blueprint picker, Home departments grid, Exams page).
 *
 * Built on the shared `createRuntimeListStore` factory (module cache,
 * TTL-based stale-while-revalidate, listener fan-out, focus/visibility
 * revalidation, `refresh()` escape hatch — see runtimeListStore.ts).
 *
 * Cache busting (so a backend deploy reaches an open SPA without a full page
 * reload): a mount past the TTL serves the cached list immediately and
 * revalidates in the background; returning to the tab revalidates when stale;
 * `refreshExamCategories()` forces an immediate re-fetch.
 *
 * Propagation of CMS admin edits (category CRUD lives in ofijan-cms, a
 * separate app that cannot reach into this browser): every backend mutation
 * (store/update/activate/deactivate/destroy) busts the backend's cached
 * listing, so the next TTL/focus revalidation here serves fresh data — no
 * reload needed. `refreshExamCategories()` exists for any SPA surface that
 * itself learns of a category change (e.g. future in-SPA admin features).
 */

export interface ExamCategoryItem {
  id: number;
  name: string;
  slug?: string;
  description?: string;
  exam_count?: number;
  question_count?: number;
}

function fetchExamCategories(): Promise<ExamCategoryItem[]> {
  return (async () => {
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
      .filter((c) => Number.isFinite(c.id))
      // Hide admin/non-student categories (Grade 6/8, COC, Real Exam, …)
      // for EVERY consumer of this hook — one visibility decision, applied
      // at the source instead of per page.
      .filter((c) => isStudentFacingCategory(c.slug ?? c.name));

    if (categories.length === 0) throw new Error("empty category list");
    return categories;
  })();
}

export const examCategoriesStore = createRuntimeListStore<ExamCategoryItem>({
  fetcher: fetchExamCategories,
  // API unreachable on first load — fall back to the bundled static list so
  // the UI still renders tabs (same student-facing visibility rule).
  fallback: () =>
    EXAM_CATEGORY_LIST.filter((c) => isStudentFacingCategory(c.slug)).map((c) => ({
      id: c.id,
      name: c.name,
      slug: c.slug,
    })),
});

/**
 * Force an immediate re-fetch of the category list. Safe to call from
 * anywhere (hooks or plain modules) — e.g. after an in-SPA category change.
 */
export function refreshExamCategories(): Promise<ExamCategoryItem[]> {
  return examCategoriesStore.refresh();
}

export function useExamCategories(): {
  categories: ExamCategoryItem[];
  isLoading: boolean;
  /** True when the API was unreachable and the bundled list is being used. */
  isFallback: boolean;
  /** Force an immediate re-fetch (e.g. after admin category CRUD). */
  refresh: () => Promise<ExamCategoryItem[]>;
} {
  const { data, isLoading, isFallback, refresh } = useRuntimeList(examCategoriesStore);
  return { categories: data, isLoading, isFallback, refresh };
}
