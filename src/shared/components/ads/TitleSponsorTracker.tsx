"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import { isTitleSponsorExpired, titleSponsorEventBody, type TitleSponsorView } from "@shared/lib/ads/titleSponsor";
import { titleSponsorAPI } from "@shared/lib/apiClient";

/** Longest wait we schedule for hiding at the end date (setTimeout limit). */
const MAX_TIMER_MS = 2 ** 31 - 1;

/**
 * Counts one viewable impression (half on screen for a second) and each click
 * on the sponsor's links, and hides the block once its last day is over even
 * if the page itself was cached before that.
 */
export default function TitleSponsorTracker({ view, children }: { view: TitleSponsorView; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const [expired, setExpired] = useState(false);

  useEffect(() => {
    if (!view.endsAt) return;
    // A cached page can still carry a sponsorship whose last day is over:
    // hide it at once in that case, otherwise when the end date passes.
    const wait = isTitleSponsorExpired(view.endsAt) ? 0 : Date.parse(view.endsAt) - Date.now() + 1000;
    if (!Number.isFinite(wait) || wait > MAX_TIMER_MS) return;
    const t = setTimeout(() => setExpired(true), wait);
    return () => clearTimeout(t);
  }, [view.endsAt]);

  useViewableImpression(
    ref,
    expired ? null : `${view.id}:${view.page}`,
    () => {
      const body = titleSponsorEventBody(view);
      if (body) void titleSponsorAPI.track("impression", body);
    },
  );

  if (expired) return null;

  return (
    <div
      ref={ref}
      onClickCapture={(e) => {
        const link = (e.target as HTMLElement | null)?.closest?.("[data-title-sponsor-link]");
        if (!link) return;
        const body = titleSponsorEventBody(view);
        if (body) void titleSponsorAPI.track("click", body);
      }}
      onAuxClick={(e) => {
        // Middle click opens the link too.
        if (e.button !== 1) return;
        const link = (e.target as HTMLElement | null)?.closest?.("[data-title-sponsor-link]");
        if (!link) return;
        const body = titleSponsorEventBody(view);
        if (body) void titleSponsorAPI.track("click", body);
      }}
    >
      {children}
    </div>
  );
}
