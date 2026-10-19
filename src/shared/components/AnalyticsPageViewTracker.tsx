"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView } from "@shared/lib/analytics";

export default function AnalyticsPageViewTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const queryString = searchParams.toString();

  useEffect(() => {
    if (!pathname) return;

    const fullPath = queryString ? `${pathname}?${queryString}` : pathname;
    trackPageView(fullPath);
  }, [pathname, queryString]);

  return null;
}