"use client";

import { useCallback, useRef, type MouseEvent } from "react";

import { adsAPI } from "../lib/apiClient";
import { clickDestination, servedKey } from "../lib/ads/adDelivery";
import type { AdItem } from "../lib/apiTypes";

/** How long a click waits for the backend's destination before giving up. */
const CLICK_TIMEOUT_MS = 2500;

function withTimeout<T>(promise: Promise<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    promise.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      },
    );
  });
}

/** Opens an ad destination: same site in this tab, anything else in a new one. */
export function openAdDestination(destination: string): void {
  try {
    const url = new URL(destination, window.location.href);
    if (url.origin === window.location.origin) {
      window.location.assign(url.toString());
      return;
    }
  } catch {
    return;
  }
  window.open(destination, "_blank", "noopener,noreferrer");
}

export interface AdTracking {
  /** Records a viewable impression, once per served item. */
  impression: (item: AdItem) => void;
  /**
   * Click handler for an ad's <a>. A plain click asks the backend to record
   * it and opens the destination the backend returns. Modified clicks
   * (new tab, middle click) are recorded and left to the browser.
   */
  click: (item: AdItem, event?: MouseEvent<HTMLElement>) => void;
  /** Records a dismissal, once per served item. */
  dismiss: (item: AdItem) => void;
}

/**
 * Impression, click and dismiss tracking for one placement. Pass an empty
 * placement key to track each item under its own `placement_key`.
 */
export function useAdTracking(placementKey: string): AdTracking {
  const impressions = useRef(new Set<string>());
  const dismissals = useRef(new Set<string>());
  const clicking = useRef(false);

  const impression = useCallback(
    (item: AdItem) => {
      const key = servedKey(item);
      if (impressions.current.has(key)) return;
      impressions.current.add(key);
      void adsAPI.trackImpression(item, placementKey || item.placement_key);
    },
    [placementKey],
  );

  const dismiss = useCallback(
    (item: AdItem) => {
      const key = servedKey(item);
      if (dismissals.current.has(key)) return;
      dismissals.current.add(key);
      void adsAPI.trackDismiss(item, placementKey || item.placement_key);
    },
    [placementKey],
  );

  const click = useCallback(
    (item: AdItem, event?: MouseEvent<HTMLElement>) => {
      const modified =
        !!event && (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey);
      if (modified) {
        // The browser opens the link itself; just record the click.
        void adsAPI.trackClick(item, placementKey || item.placement_key);
        return;
      }
      event?.preventDefault();
      if (clicking.current) return;
      clicking.current = true;
      void withTimeout(adsAPI.trackClick(item, placementKey || item.placement_key), CLICK_TIMEOUT_MS, { answered: false, destination: null })
        .then((res) => {
          const destination = clickDestination(res.destination, item, res.answered);
          if (destination) openAdDestination(destination);
        })
        .finally(() => {
          clicking.current = false;
        });
    },
    [placementKey],
  );

  return { impression, click, dismiss };
}
