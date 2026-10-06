"use client";

import { useEffect } from "react";
import { initWebVitals } from "@shared/lib/webVitals";

/**
 * Mounts the first-party web-vitals collector. Rendered once in the root
 * layout; RUM must never affect rendering, so this component paints nothing.
 */
export default function WebVitalsReporter() {
  useEffect(() => {
    void initWebVitals();
  }, []);
  return null;
}
