"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

import { adsenseClientId } from "../lib/config";
import { useAdFree } from "../hooks/useAdFree";
import { isCalmRoute } from "../lib/adPolicy";

const SRC_PREFIX = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

type AdsQueue = unknown[] & { pauseAdRequests?: number };

/**
 * Loads Google AdSense only for visitors who should see ads, and waits until
 * the browser is idle (or up to three seconds) before downloading its scripts.
 * This keeps advertising available while moving its large JavaScript payload
 * out of the critical first-render path. Ad-free routes still pause requests.
 */
export default function AdSenseLoader() {
  const pathname = usePathname();
  const adFree = useAdFree() || isCalmRoute(pathname);

  useEffect(() => {
    if (!adsenseClientId) return;
    const w = window as unknown as { adsbygoogle?: AdsQueue };
    const queue: AdsQueue = (w.adsbygoogle = w.adsbygoogle || []);

    if (adFree) {
      queue.pauseAdRequests = 1;
      return;
    }

    let timeoutId: number | undefined;
    let idleId: number | undefined;
    let cancelled = false;

    const loadAds = () => {
      if (cancelled) return;
      queue.pauseAdRequests = 0;

      const loaded = Array.from(document.scripts).some((s) => s.src.startsWith(SRC_PREFIX));
      if (loaded) return;

      // Plain attributes only: AdSense warns about extra data-* attributes on
      // its script tag (that is why next/script isn't used here).
      const script = document.createElement("script");
      script.async = true;
      script.src = `${SRC_PREFIX}?client=${adsenseClientId}`;
      script.crossOrigin = "anonymous";
      document.head.appendChild(script);
    };

    const idleWindow = window as typeof window & {
      requestIdleCallback?: (callback: () => void, options?: { timeout: number }) => number;
      cancelIdleCallback?: (handle: number) => void;
    };

    if (idleWindow.requestIdleCallback) {
      idleId = idleWindow.requestIdleCallback(loadAds, { timeout: 3000 });
    } else {
      timeoutId = window.setTimeout(loadAds, 2500);
    }

    return () => {
      cancelled = true;
      if (idleId !== undefined) idleWindow.cancelIdleCallback?.(idleId);
      if (timeoutId !== undefined) window.clearTimeout(timeoutId);
    };
  }, [adFree]);

  return null;
}
