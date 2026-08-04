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
  tree: (bpId: number | string) => `blueprint-tree-${bpId}`,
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

async function fetchBlueprintTree(blueprintId: number | string) {
  // The tree endpoint takes departmentId, so we fetch all trees and pick the right one
  // OR we fetch the single blueprint detail
  const res = await blueprintAPI.getBlueprint(blueprintId);
  return res.data || null;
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

/** Fetch the full blueprint tree (themes → courses → outcomes). */
export function useBlueprintTree(blueprintId: number | string | null) {
  const { data, error, isLoading, mutate } = useSWR(
    blueprintId ? key.tree(blueprintId) : null,
    () => fetchBlueprintTree(blueprintId!),
    {
      revalidateOnFocus: false,
      dedupingInterval: 120_000,
      errorRetryCount: 1,
    },
  );
  return { blueprint: data as Blueprint | null, error, isLoading, refresh: mutate };
}
