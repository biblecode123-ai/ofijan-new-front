"use client";

import { Minus, Sparkles, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import { useAdSlot } from "@shared/hooks/useAdSlot";
import { useAdTracking } from "@shared/hooks/useAdTracking";
import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import { aspectRatioOf, ctaLabel, safeHttpsUrl, servedKey, slidesOf } from "@shared/lib/ads/adDelivery";

import { AdLink, AdMedia, adLinkLabel, sponsoredText } from "./ads/AdCreative";

const PLACEMENT = "site_floating";
const STORAGE_KEY = "floating_opportunity_dismissed";
const DISMISS_MS = 60 * 60 * 1000;
const DELAY_MS = 15_000;

function dismissedRecently(): boolean {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return false;
    const { until } = JSON.parse(raw) as { until?: number };
    return typeof until === "number" && Date.now() < until;
  } catch {
    return false;
  }
}

/**
 * The floating sponsored card for signed-in visitors (bottom right). Which
 * item shows is the backend's decision; the card only renders it, can be
 * minimised, and once closed stays away for an hour.
 */
export default function FloatingOpportunity() {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [minimized, setMinimized] = useState(false);
  const [closed, setClosed] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const id = setTimeout(() => setAllowed(!dismissedRecently()), 0);
    return () => clearTimeout(id);
  }, []);

  const { items, status } = useAdSlot(PLACEMENT, { limit: 1, delayMs: DELAY_MS, enabled: allowed === true });
  const tracking = useAdTracking(PLACEMENT);
  const item = status === "ready" && !closed ? items[0] ?? null : null;

  useViewableImpression(cardRef, item && !minimized ? servedKey(item) : null, () => {
    if (item) tracking.impression(item);
  });

  if (!item) return null;

  const slides = slidesOf(item);
  const hasLink = !!safeHttpsUrl(item.click_url);

  const close = () => {
    tracking.dismiss(item);
    setClosed(true);
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ adId: item.id, until: Date.now() + DISMISS_MS }));
    } catch {
      /* ignore */
    }
  };

  if (minimized) {
    return (
      <div className="fixed bottom-20 right-4 z-40 sm:right-6">
        <button
          type="button"
          onClick={() => setMinimized(false)}
          className="flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg transition-transform hover:scale-110 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
          aria-label={`Show sponsored message: ${item.title}`}
        >
          <Sparkles className="h-6 w-6" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <aside
      ref={cardRef}
      aria-label="Sponsored"
      className="fixed bottom-20 right-4 z-40 w-80 max-w-[calc(100vw-2rem)] animate-[ofjSlideIn_0.4s_ease-out] sm:right-6"
    >
      <div className="overflow-hidden rounded-2xl border border-gray-100 bg-white shadow-2xl">
        <div className="flex items-center justify-between bg-gradient-to-r from-primary to-primary-dark px-4 py-2.5">
          <span className="flex min-w-0 items-center gap-2 text-[10px] font-bold uppercase tracking-wider text-white/90">
            <Sparkles className="h-4 w-4 shrink-0 text-white" aria-hidden="true" />
            <span className="truncate">{sponsoredText(item)}</span>
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setMinimized(true)}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Minimise sponsored message"
            >
              <Minus className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={close}
              className="flex h-7 w-7 items-center justify-center rounded-full text-white/80 transition-colors hover:bg-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Close sponsored message"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="p-4">
          {slides.length > 0 && (
            <AdLink item={item} onAdClick={tracking.click} className="mb-3 block overflow-hidden rounded-xl" decorative={hasLink}>
              <AdMedia
                item={item}
                slide={slides[0]}
                aspect={aspectRatioOf(item, 1)}
                sizes="320px"
                intrinsic={{ width: 300, height: 300 }}
              />
            </AdLink>
          )}
          <h4 className="mb-1 text-sm font-bold leading-snug text-gray-900">{item.title}</h4>
          {item.description && <p className="mb-3 line-clamp-2 text-xs text-gray-500">{item.description}</p>}
          {hasLink && (
            <AdLink
              item={item}
              onAdClick={tracking.click}
              label={adLinkLabel(item, ctaLabel(item))}
              className="block w-full rounded-xl bg-gray-900 py-2 text-center text-xs font-semibold text-white transition-colors hover:bg-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
            >
              {ctaLabel(item)}
            </AdLink>
          )}
        </div>
      </div>

      <style>{`
        @keyframes ofjSlideIn {
          from { transform: translateX(100%) scale(0.9); opacity: 0; }
          to { transform: translateX(0) scale(1); opacity: 1; }
        }
      `}</style>
    </aside>
  );
}
