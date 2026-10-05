"use client";

import useSWR from "swr";
import { blueprintAPI } from "@shared/lib/apiClient";
import { useDepartments as useSharedDepartments } from "@shared/hooks/useDepartments";
import type { Blueprint } from "@shared/lib/apiTypes";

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

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/**
 * Fetch all departments (for the department selector).
 *
 * Delegates to the shared runtime-list hook (module cache, TTL-based
 * stale-while-revalidate, focus/visibility revalidation, `refresh()`),
 * replacing the former private SWR hook that had `revalidateOnFocus: false`
 * and a separate fetch path.
 */
export function useDepartments() {
  return useSharedDepartments();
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
