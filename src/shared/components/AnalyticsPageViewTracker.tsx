"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { trackPageView } from "@shared/lib/analytics";
import { API_BASE_URL_WITH_VERSION } from "@shared/lib/config";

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

      let visitorId = localStorage.getItem("ofijan_visitor_id");
      if (!visitorId) {
        visitorId = crypto.randomUUID();
        localStorage.setItem("ofijan_visitor_id", visitorId);
      }

      // Affiliate links use the same referral/ref query parameter. The public
      // endpoint safely ignores ordinary user referral codes that are not
      // active affiliate-link codes.
      if (referralCode) {
        const clickKey = `ofijan_affiliate_click_${referralCode}`;
        if (!localStorage.getItem(clickKey)) {
          void fetch(`${API_BASE_URL_WITH_VERSION}/affiliate/track-click`, {
            method: "POST",
            headers: { "Content-Type": "application/json", "Accept": "application/json" },
            body: JSON.stringify({
              code: referralCode.slice(0, 20),
              visitor_id: visitorId,
              landing_page: window.location.href,
              referrer: document.referrer || undefined,
            }),
            keepalive: true,
          }).then((response) => {
            if (response.ok) localStorage.setItem(clickKey, "1");
          }).catch(() => {
            // Tracking is best-effort and must never interrupt the student.
          });
        }
      }
    } catch {
      // Analytics/attribution storage is optional; never interrupt navigation.
    }

    const fullPath = queryString ? `${pathname}?${queryString}` : pathname;
    trackPageView(fullPath);
  }, [pathname, queryString]);

  return null;
}