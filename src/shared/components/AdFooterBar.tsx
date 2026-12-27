"use client";

import { ChevronRight, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAdSlot } from "@shared/hooks/useAdSlot";
import { useAdTracking } from "@shared/hooks/useAdTracking";
import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import { aspectRatioOf, ctaLabel, safeHttpsUrl, servedKey, slidesOf } from "@shared/lib/ads/adDelivery";

import { AdLink, AdMedia, adLinkLabel, sponsoredText } from "./ads/AdCreative";

const PLACEMENT = "site_sticky_footer";
/** Dismissed for this browser session; it shows again next session. */
const DISMISS_KEY = "ofj_ad_sticky_dismissed";

function readDismissed(): boolean {
  try {
    return window.sessionStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
}

/**
 * The fixed sponsored bar at the bottom of marketing pages. It pads the page
 * by its own height while shown so it never covers content, records an
 * impression only once it is actually viewable, and once dismissed stays
 * away until the next session.
 */
export default function AdFooterBar() {
  const [dismissed, setDismissed] = useState<boolean | null>(null);
  useEffect(() => {
    // sessionStorage is browser-only; read it after mount.
    const id = setTimeout(() => setDismissed(readDismissed()), 0);
    return () => clearTimeout(id);
  }, []);

  const { items, status } = useAdSlot(PLACEMENT, { limit: 1, delayMs: 1000, enabled: dismissed === false });
  const tracking = useAdTracking(PLACEMENT);
  const barRef = useRef<HTMLDivElement>(null);
  const item = status === "ready" && !dismissed ? items[0] ?? null : null;

  useViewableImpression(barRef, item ? servedKey(item) : null, () => {
    if (item) tracking.impression(item);
  });

  // Pad the page by the bar's height while it is shown.
  useEffect(() => {
    const el = barRef.current;
    if (!item || !el) return;
    const body = document.body;
    const previous = body.style.paddingBottom;
    const apply = () => {
      const h = Math.ceil(el.getBoundingClientRect().height);
      body.style.paddingBottom = `${h}px`;
      document.documentElement.style.setProperty("--ad-sticky-footer-height", `${h}px`);
    };
    apply();
    const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(apply) : null;
    ro?.observe(el);
    return () => {
      ro?.disconnect();
      body.style.paddingBottom = previous;
      document.documentElement.style.removeProperty("--ad-sticky-footer-height");
    };
  }, [item]);

  if (!item) return null;

  const slides = slidesOf(item);
  const hasLink = !!safeHttpsUrl(item.click_url);

  const dismiss = () => {
    tracking.dismiss(item);
    try {
      window.sessionStorage.setItem(DISMISS_KEY, "1");
    } catch {
      /* storage blocked: hidden for this page view only */
    }
    setDismissed(true);
  };

  return (
    <aside
      ref={barRef}
      aria-label="Sponsored"
      className="fixed inset-x-0 bottom-[var(--tab-bar-height,0px)] z-50 border-t border-gray-200 bg-white shadow-[0_-4px_20px_rgba(0,0,0,0.08)]"
    >
      <div className="mx-auto flex max-w-7xl items-center gap-2 px-2 py-1.5 sm:gap-3 sm:px-4 sm:py-2">
        <span className="hidden max-w-[9rem] shrink-0 truncate text-[10px] font-bold uppercase tracking-widest text-primary/70 md:block">
          {sponsoredText(item)}
        </span>
        <div className="min-w-0 flex-1">
          {slides.length > 0 ? (
            <AdLink item={item} onAdClick={tracking.click} className="mx-auto block max-w-[728px]">
              <AdMedia
                item={item}
                slide={slides[0]}
                aspect={aspectRatioOf(item, 8)}
                sizes="(max-width: 768px) 100vw, 728px"
                intrinsic={{ width: 728, height: 90 }}
                className="rounded-md"
              />
            </AdLink>
          ) : (
            <AdLink item={item} onAdClick={tracking.click} className="block min-w-0">
              <span className="block text-[9px] font-bold uppercase tracking-widest text-primary/70 md:hidden">
                {sponsoredText(item)}
              </span>
              <span className="block truncate text-xs font-semibold leading-tight text-gray-900 sm:text-sm">{item.title}</span>
              {item.description && (
                <span className="hidden truncate text-xs text-gray-500 sm:block">{item.description}</span>
              )}
            </AdLink>
          )}
        </div>
        {hasLink && (
          <AdLink
            item={item}
            onAdClick={tracking.click}
            label={adLinkLabel(item, ctaLabel(item))}
            className="hidden shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:flex"
          >
            {ctaLabel(item)}
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </AdLink>
        )}
        <button
          type="button"
          onClick={dismiss}
          className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          aria-label="Close sponsored bar"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
