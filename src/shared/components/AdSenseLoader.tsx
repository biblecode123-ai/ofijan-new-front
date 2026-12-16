"use client";

import { useEffect } from "react";

import { adsenseClientId } from "../lib/config";
import { useAdFree } from "../hooks/useAdFree";

const SRC_PREFIX = "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js";

type AdsQueue = unknown[] & { pauseAdRequests?: number };

/**
 * Loads Google AdSense only for visitors who should see ads.
 *
 * The script used to sit in the root layout's <head>, so Premium members and
 * students in the middle of an exam got auto ads too. It is now added from
 * the browser once we know the visitor is not Premium and the page is not
 * ad-free. On ad-free pages reached by in-app navigation, new ad requests are
 * paused. The `google-adsense-account` meta tag in the layout keeps the site
 * verified with AdSense.
 */
export default function AdSenseLoader() {
  const adFree = useAdFree();

  useEffect(() => {
    if (!adsenseClientId) return;
    const w = window as unknown as { adsbygoogle?: AdsQueue };
    const queue: AdsQueue = (w.adsbygoogle = w.adsbygoogle || []);

    if (adFree) {
      queue.pauseAdRequests = 1;
      return;
    }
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
  }, [adFree]);

  return null;
}
