"use client";

import { useEffect, useState, useRef } from "react";
import { apiClient } from "@shared/lib/apiClient";

/**
 * Hook that fetches short notes for a department, with race-condition-safe
 * department switching.
 *
 * The key insight: a naive approach uses two effects — one to clear notes
 * when `id` changes, another to fetch. But if React batches these, the
 * fetch effect might read stale state. This hook uses a ref to track the
 * *current* department id, so stale fetches are discarded regardless of
 * React's batching behavior.
 */
export function useDepartmentNotes(
  id: string,
  sectionTab: "exams" | "notes",
) {
  const [notes, setNotes] = useState<any[]>([]);
  const [notesLoading, setNotesLoading] = useState(false);

  // Track the latest department id so stale fetches can be discarded.
  const currentIdRef = useRef(id);
  currentIdRef.current = id;

  useEffect(() => {
    // If we're not on the notes tab, clear and bail.
    if (sectionTab !== "notes") {
      setNotes([]);
      return;
    }

    let cancelled = false;
    setNotesLoading(true);
    setNotes([]);

    apiClient.studyMaterials
      .list({ page: 1, department_id: id })
      .then((res: any) => {
        // Discard results if the department changed while we were fetching.
        if (cancelled || currentIdRef.current !== id) return;
        const list = Array.isArray(res?.data) ? res.data : res?.data?.data || [];
        setNotes(
          list.filter((m: any) => m.is_active !== 0 && m.is_active !== false),
        );
      })
      .catch(() => {
        if (!cancelled && currentIdRef.current === id) setNotes([]);
      })
      .finally(() => {
        if (!cancelled && currentIdRef.current === id) setNotesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id, sectionTab]);

  return { notes, notesLoading };
}
