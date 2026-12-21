"use client";

import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

import { adsAPI } from "../lib/apiClient";
import type { AdRequestContext } from "../lib/ads/adDelivery";
import type { AdItem } from "../lib/apiTypes";
import { useAdFree } from "./useAdFree";

export type AdSlotStatus = "idle" | "loading" | "ready" | "empty";

export interface AdSlotContext {
  category?: string | number | null;
  departmentId?: string | number | null;
  limit?: number | null;
  /** Wait (ms) before fetching, e.g. for floating cards. */
  delayMs?: number;
  /** False to skip fetching (for example until a popup may open). */
  enabled?: boolean;
}

export interface AdSlot {
  items: AdItem[];
  status: AdSlotStatus;
  /** True when this visitor sees no ads here (no request was made). */
  adFree: boolean;
}

/**
 * Sponsored items for one placement. Respects useAdFree (no request when
 * ad-free), sends the current path so the backend can exclude study pages,
 * and treats any error as "no ads" without logging noise.
 */
export function useAdSlot(placementKey: string, context: AdSlotContext = {}): AdSlot {
  const adFree = useAdFree();
  const pathname = usePathname();
  const { category = null, departmentId = null, limit = null, delayMs = 0, enabled = true } = context;
  const requestKey = JSON.stringify([placementKey, category, departmentId, limit, pathname]);
  const active = enabled && !adFree;
  const [result, setResult] = useState<{ key: string; items: AdItem[] } | null>(null);

  useEffect(() => {
    if (!active) return;
    let cancelled = false;
    const run = () => {
      const ctx: AdRequestContext = { channel: "website", category, departmentId, path: pathname, limit };
      adsAPI.getActiveAds(placementKey, ctx).then((res) => {
        if (cancelled) return;
        setResult({ key: requestKey, items: res.adFree ? [] : res.data });
      });
    };
    const timer = delayMs > 0 ? setTimeout(run, delayMs) : null;
    if (!timer) run();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
    // requestKey covers placementKey, category, departmentId, limit and path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, requestKey, delayMs]);

  if (!active) return { items: [], status: "idle", adFree };
  if (!result || result.key !== requestKey) return { items: [], status: "loading", adFree };
  return { items: result.items, status: result.items.length > 0 ? "ready" : "empty", adFree };
}
