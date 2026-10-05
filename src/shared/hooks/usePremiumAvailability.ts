"use client";

import { useEffect, useState } from "react";

import { useAuth } from "../contexts/AuthContext";
import { paymentApi } from "../lib/apiClient";
import type { PremiumAvailability } from "../lib/accessRules";

/**
 * Department Premium eligibility for the logged-in student's department.
 *
 * The backend computes BOTH numbers (distinct available questions from the
 * database + the configured threshold) — nothing is hardcoded here. Every
 * upgrade surface (premium page, upgrade modal, exam gate, access dialog,
 * sidebar banner) reads through this hook so the eligibility endpoint is hit
 * at most once per department per session.
 *
 * Fails OPEN on error: if the endpoint is unreachable the UI keeps its
 * normal upgrade flow, because the backend is the authoritative gate — a
 * purchase attempt would still be rejected server-side.
 */
type AvailabilityState = {
  loading: boolean;
  /** null = unknown (guest, no department selected, or fetch failed). */
  availability: PremiumAvailability | null;
  /** True only when the server answered and said the dept is not there yet. */
  ineligible: boolean;
};

const cache = new Map<string, PremiumAvailability>();

export function usePremiumAvailability(): AvailabilityState {
  const { user, isLoggedIn } = useAuth();
  const departmentId = user?.department_id ?? null;
  const cacheKey = departmentId != null && departmentId !== "" ? String(departmentId) : null;

  const [loading, setLoading] = useState<boolean>(false);
  const [availability, setAvailability] = useState<PremiumAvailability | null>(
    cacheKey && cache.has(cacheKey) ? cache.get(cacheKey)! : null,
  );

  useEffect(() => {
    if (!isLoggedIn || !cacheKey) {
      setAvailability(null);
      return;
    }

    const cached = cache.get(cacheKey);
    if (cached) {
      setAvailability(cached);
      return;
    }

    let cancelled = false;
    setLoading(true);

    paymentApi
      .getPremiumEligibility(departmentId as number | string)
      .then((res: any) => {
        const data = (res?.data ?? res) as PremiumAvailability | null;
        if (cancelled) return;
        if (data && typeof data.eligible === "boolean") {
          cache.set(cacheKey, data);
          setAvailability(data);
        }
      })
      .catch(() => {
        // Fail open — see docblock.
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, cacheKey, departmentId]);

  return {
    loading,
    availability,
    ineligible: availability != null && !availability.eligible,
  };
}

/** Drop the cached eligibility (e.g. after the student changes department). */
export function resetPremiumAvailabilityCache(): void {
  cache.clear();
}
