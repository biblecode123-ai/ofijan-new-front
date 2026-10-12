"use client";

import useSWR from "swr";
import { blueprintAPI, fetchAPI } from "@shared/lib/apiClient";
import { createRuntimeListStore, useRuntimeList } from "@shared/lib/runtimeListStore";
import type { DepartmentItem } from "@shared/hooks/useDepartments";
import type { Blueprint } from "@shared/lib/apiTypes";
import { hasDepartmentBlueprint } from "./constants";

// ---------------------------------------------------------------------------
// SWR key generators
// ---------------------------------------------------------------------------

const key = {
  departmentBlueprints: (deptId: number | string) => `blueprint-list-${deptId}`,
  tree: (deptId: number | string) => `blueprint-tree-${deptId}`,
};

// ---------------------------------------------------------------------------
// Fetchers
// ---------------------------------------------------------------------------

async function fetchDepartmentBlueprints(deptId: number | string) {
  const res = await blueprintAPI.getDepartmentBlueprints(deptId);
  return res.data || [];
}

async function fetchBlueprintTree(departmentId: number | string) {
  // The tree endpoint is department-scoped and returns every blueprint for the
  // department fully nested (themes → courses → item distribution → outcomes).
  const res = await blueprintAPI.getDepartmentTree(departmentId);
  return res.data || [];
}

/**
 * Fetch ONLY departments that have official blueprints.
 *
 * For the student blueprint roadmap selector (/student/blueprint), departments
 * without blueprints must never be fetched or displayed.
 */
async function fetchBlueprintDepartments(): Promise<DepartmentItem[]> {
  try {
    const res = await fetch("/api/departments?has_blueprints=1", { cache: "no-store" });
    if (res.ok) {
      const json = await res.json();
      const raw = (Array.isArray(json) ? json : json?.data ?? []) as DepartmentItem[];
      const depts = raw
        .map((d: any) => ({
          ...d,
          id: (d.id ?? d.name ?? "") as number | string,
          name: String(d.name || d.department_name || ""),
        }))
        .filter((d: DepartmentItem) => {
          if (!d.name) return false;
          const count = (d as any).blueprints_count;
          if (count != null) return Number(count) > 0;
          return hasDepartmentBlueprint(d.id);
        });
      if (depts.length > 0) return depts;
    }
  } catch {
    /* fall through to backend API */
  }

  // Fallback 1: Direct backend /blueprints/departments endpoint
  try {
    const res = await fetchAPI<{ data?: unknown }>('/blueprints/departments');
    const raw = (Array.isArray(res?.data) ? res.data : []) as any[];
    if (raw.length > 0) {
      return raw
        .map((d) => ({
          ...d,
          id: (d.id ?? d.name ?? "") as number | string,
          name: String(d.name || d.department_name || ""),
        }))
        .filter((d) => d.name);
    }
  } catch {
    /* fall through */
  }

  // Fallback 2: Direct backend /departments filtered strictly by hasDepartmentBlueprint
  const res = await fetchAPI<{ data?: unknown }>('/departments');
  const raw = (Array.isArray(res?.data) ? res.data : []) as any[];
  return raw
    .map((d) => ({
      ...d,
      id: (d.id ?? d.name ?? "") as number | string,
      name: String(d.name || d.department_name || ""),
    }))
    .filter((d) => d.name && hasDepartmentBlueprint(d.id));
}

export const blueprintDepartmentsStore = createRuntimeListStore<DepartmentItem>({
  fetcher: fetchBlueprintDepartments,
  fallback: () => [],
});

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * Fetch ONLY departments that have official blueprints (for DepartmentSelector).
 */
export function useDepartments(): {
  departments: DepartmentItem[];
  isLoading: boolean;
  isFallback: boolean;
  error: unknown;
  refresh: () => Promise<DepartmentItem[]>;
} {
  const { data, isLoading, isFallback, error, refresh } = useRuntimeList(blueprintDepartmentsStore);
  return { departments: data, isLoading, isFallback, error, refresh };
}

/** Fetch blueprints for a specific department. */
export function useDepartmentBlueprints(departmentId: number | string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    departmentId ? key.departmentBlueprints(departmentId) : null,
    () => fetchDepartmentBlueprints(departmentId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 60_000,
      errorRetryCount: 1,
    },
  );
  return { blueprints: (data || []) as Blueprint[], error, isLoading, refresh: mutate };
}

/** Fetch the full department roadmap — every blueprint (themes → courses → outcomes). */
export function useBlueprintTree(departmentId: number | string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    departmentId ? key.tree(departmentId) : null,
    () => fetchBlueprintTree(departmentId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 120_000,
      errorRetryCount: 1,
    },
  );
  return { blueprints: (data || []) as Blueprint[], error, isLoading, refresh: mutate };
}
