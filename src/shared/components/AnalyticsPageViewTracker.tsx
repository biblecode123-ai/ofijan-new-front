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

    // Persist acquisition context from the first landing page so it survives
    // internal navigation before the student reaches registration.
    try {
      const params = new URLSearchParams(queryString);
      const referralCode = params.get("referral_code") || params.get("ref");
      if (referralCode) {
        localStorage.setItem("ofijan_referral_code", referralCode.slice(0, 100));
      }

      if (!localStorage.getItem("ofijan_visitor_id")) {
        localStorage.setItem("ofijan_visitor_id", crypto.randomUUID());
      }
    } catch {
      // Analytics/attribution storage is optional; never interrupt navigation.
    }

    const fullPath = queryString ? `${pathname}?${queryString}` : pathname;
    trackPageView(fullPath);
  }, [pathname, queryString]);

  return null;
}