"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

declare global {
  interface Window {
    gtag: (...args: unknown[]) => void;
  }
}

export default function AnalyticsPageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    if (!pathname || typeof window.gtag !== "function") return;

    window.gtag("event", "page_view", {
      page_path: queryString ? `${pathname}?${queryString}` : pathname,
    });
  }, [pathname, queryString]);

  return null;
}