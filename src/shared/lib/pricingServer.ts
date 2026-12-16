import "server-only";

import { cache } from "react";
import { API_BASE_URL_WITH_VERSION } from "./config";

export interface PricingPlan {
  id: number;
  name: string;
  price: number;
  currency: string;
  duration_days: number;
  billing_cycle: string;
  is_premium: boolean;
  description: string | null;
  is_active: boolean;
  features: Record<string, unknown>;
}

const FETCH_TIMEOUT_MS = 8_000;

function toList(payload: unknown): PricingPlan[] {
  if (Array.isArray(payload)) return payload as PricingPlan[];
  if (!payload || typeof payload !== "object") return [];
  const rec = payload as Record<string, unknown>;
  if (Array.isArray(rec.data)) return rec.data as PricingPlan[];
  if (Array.isArray(rec.plans)) return rec.plans as PricingPlan[];
  const inner = rec.data as Record<string, unknown> | undefined;
  if (inner && Array.isArray(inner.data)) return inner.data as PricingPlan[];
  return [];
}

/**
 * The public plan list (GET /v1/plans, the endpoint the pricing page already
 * calls in the browser), fetched on the server so the price is in the first
 * HTML. Returns null when the backend can't be reached; the page then loads
 * the plans in the browser as before.
 */
export const getPlansServer = cache(async (): Promise<PricingPlan[] | null> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL_WITH_VERSION}/plans`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 600 },
    });
    if (!res.ok) return null;
    const plans = toList(await res.json());
    return plans.length > 0 ? plans : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
});
