"use client";

import useSWR from "swr";
import { blueprintAPI, apiClient } from "@shared/lib/apiClient";
import type { Blueprint } from "@shared/lib/apiTypes";

// ---------------------------------------------------------------------------
// SWR key generators
// ---------------------------------------------------------------------------

const key = {
  departments: () => "blueprint-departments",
  departmentBlueprints: (deptId: number | string) => `blueprint-list-${deptId}`,
  tree: (deptId: number | string) => `blueprint-tree-${deptId}`,
};

// ---------------------------------------------------------------------------
// Fetchers
// ---------------------------------------------------------------------------

async function fetchDepartments() {
  try {
    const res = await fetch("/api/departments");
    if (res.ok) {
      const json = await res.json();
      return json.data || [];
    }
  } catch { /* fallback */ }
  const res = await apiClient.index.getDepartments();
  return res.data || [];
}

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

/** Fetch all departments (for the department selector). */
export function useDepartments() {
  const { data, error, isLoading, mutate } = useSWR(
    key.departments(),
    fetchDepartments,
    {
      revalidateOnFocus: false,
      dedupingInterval: 300_000, // 5 min cache
      errorRetryCount: 2,
    },
  );
  return { departments: data || [], error, isLoading, refresh: mutate };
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
