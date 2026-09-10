"use client";

import { createRuntimeListStore, useRuntimeList } from "@shared/lib/runtimeListStore";
import { apiClient } from "@shared/lib/apiClient";

/**
 * Runtime department list shared by every surface that needs the full list
 * (StudentDashboard, ExamsCategoriesPage departments tab, PublicExamBrowser,
 * StudyPlanPage guest preview, the blueprint DepartmentSelector).
 *
 * Built on the shared `createRuntimeListStore` factory (module cache,
 * TTL-based stale-while-revalidate, listener fan-out, focus/visibility
 * revalidation, `refresh()` escape hatch — see runtimeListStore.ts).
 *
 * Fetch route mirrors the blueprint hook's proven path: the Next.js
 * `/api/departments` proxy (server-side caching + dept-list fallback), with a
 * direct `indexAPI.getDepartments()` call as a second fallback. Rows are
 * normalized so `id`/`name` are always present (consumers read `.name`,
 * `.exam_category_id`, `.exams`, `.college?.name`).
 */

export interface DepartmentItem {
  id: number | string;
  name: string;
  exam_category_id?: number | string | null;
  [key: string]: unknown;
}

/** Minimal shape the normalization relies on; extra fields pass through. */
type RawDepartment = {
  id?: unknown;
  name?: unknown;
  department_name?: unknown;
  [key: string]: unknown;
};

const normalizeDepartment = (d: RawDepartment): DepartmentItem => ({
  ...d,
  id: (d.id ?? d.name ?? "") as number | string,
  name: String(d.name || d.department_name || ""),
});

function fetchDepartments(): Promise<DepartmentItem[]> {
  return (async () => {
    try {
      const res = await fetch("/api/departments", { cache: "no-store" });
      if (res.ok) {
        const json = await res.json();
        const raw = (Array.isArray(json) ? json : json?.data ?? []) as RawDepartment[];
        const list = raw.map(normalizeDepartment).filter((d) => d.name);
        if (list.length === 0) throw new Error("empty department list");
        return list;
      }
    } catch {
      /* fall through to the direct API */
    }
    const res = await apiClient.index.getDepartments();
    const raw = (Array.isArray(res.data) ? res.data : []) as RawDepartment[];
    const list = raw.map(normalizeDepartment).filter((d) => d.name);
    if (list.length === 0) throw new Error("empty department list");
    return list;
  })();
}

export const departmentsStore = createRuntimeListStore<DepartmentItem>({
  fetcher: fetchDepartments,
  // No bundled department list exists — an unreachable API yields an empty
  // list (consumers already render their own empty states).
  fallback: () => [],
});

/** Force an immediate re-fetch (e.g. after an admin department change). */
export function refreshDepartments(): Promise<DepartmentItem[]> {
  return departmentsStore.refresh();
}

export function useDepartments(): {
  departments: DepartmentItem[];
  isLoading: boolean;
  isFallback: boolean;
  error: unknown;
  refresh: () => Promise<DepartmentItem[]>;
} {
  const { data, isLoading, isFallback, error, refresh } = useRuntimeList(departmentsStore);
  return { departments: data, isLoading, isFallback, error, refresh };
}
