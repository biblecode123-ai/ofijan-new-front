"use client";

import { ExternalLink, Sparkles, X } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { useAdSlot } from "@shared/hooks/useAdSlot";
import { useAdTracking } from "@shared/hooks/useAdTracking";
import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import { aspectRatioOf, ctaLabel, safeHttpsUrl, servedKey, slidesOf } from "@shared/lib/ads/adDelivery";
import type { AdItem } from "@shared/lib/apiTypes";
import { autoPopupTaken, claimAutoPopup } from "@shared/lib/popupBudget";

import { AdLink, AdMedia, adLinkLabel, sponsoredText } from "./ads/AdCreative";

const PLACEMENT = "site_popup";
/** Seconds on the page before the popup may ask for an ad. */
const OPEN_DELAY_MS = 5000;

const FOCUSABLE = 'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * The sponsored popup. At most one auto-opening popup per session
 * (popupBudget), and the backend enforces its own cooldown (one per viewer
 * per day), so the ad is fetched fresh, never cached for the session.
 * Accessible dialog: focus moves in and is trapped, Escape closes, focus
 * returns where it was.
 */
export default function AdPopup() {
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(false);
  const [closed, setClosed] = useState(false);

  // Wait a moment, and only ask for an ad if no other popup took this
  // session's slot.
  useEffect(() => {
    const t = setTimeout(() => setReady(!autoPopupTaken("ad")), OPEN_DELAY_MS);
    return () => clearTimeout(t);
  }, []);

  const { items, status } = useAdSlot(PLACEMENT, { limit: 1, enabled: ready && !closed });
  const item = status === "ready" ? items[0] ?? null : null;

  useEffect(() => {
    if (!item || open || closed) return;
    const t = setTimeout(() => {
      if (claimAutoPopup("ad")) setOpen(true);
      else setClosed(true);
    }, 0);
    return () => clearTimeout(t);
  }, [item, open, closed]);

  if (!item || !open || closed) return null;
  return <AdPopupDialog item={item} onClose={() => setClosed(true)} />;
}

function AdPopupDialog({ item, onClose }: { item: AdItem; onClose: () => void }) {
  const tracking = useAdTracking(PLACEMENT);
  const dialogRef = useRef<HTMLDivElement>(null);
  const mediaRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descId = useId();
  const slides = slidesOf(item);
  const hasLink = !!safeHttpsUrl(item.click_url);

  useViewableImpression(mediaRef, servedKey(item), () => tracking.impression(item));

  const close = () => {
    tracking.dismiss(item);
    onClose();
  };
  const closeRefFn = useRef(close);
  useEffect(() => {
    closeRefFn.current = close;
  });

  // Focus management, Escape, Tab trap and background scroll lock.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        closeRefFn.current();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const nodes = Array.from(dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (n) => n.offsetParent !== null || n === document.activeElement,
      );
      if (nodes.length === 0) return;
      const first = nodes[0];
      const last = nodes[nodes.length - 1];
      if (e.shiftKey && (document.activeElement === first || !dialogRef.current.contains(document.activeElement))) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = overflow;
      previous?.focus?.();
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-sm"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) close();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={item.description ? descId : undefined}
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white shadow-2xl"
      >
        <button
          ref={closeRef}
          type="button"
          onClick={close}
          className="absolute right-3 top-3 z-20 flex h-9 w-9 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-sm transition-colors hover:bg-black/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          aria-label="Close sponsored message"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="relative">
          {slides.length > 0 ? (
            <AdLink item={item} onAdClick={tracking.click} className="block" decorative={hasLink}>
              <AdMedia
                ref={mediaRef}
                item={item}
                slide={slides[0]}
                aspect={aspectRatioOf(item, 4 / 3)}
                sizes="(max-width: 640px) 100vw, 512px"
                intrinsic={{ width: 800, height: 600 }}
              />
            </AdLink>
          ) : (
            <div ref={mediaRef} className="h-16 bg-gradient-to-br from-primary/5 to-primary/15" />
          )}
          <div className="absolute left-3 top-3 z-10 flex items-center gap-1.5 rounded-full bg-black/45 px-3 py-1.5 text-[10px] font-semibold uppercase tracking-wider text-white backdrop-blur-sm">
            <Sparkles className="h-3 w-3 text-yellow-300" aria-hidden="true" />
            {sponsoredText(item)}
          </div>
        </div>

        <div className="p-6 sm:p-8">
          <h2 id={titleId} className="text-xl font-bold leading-tight text-gray-900">
            {item.title}
          </h2>
          {item.description && (
            <p id={descId} className="mt-3 text-sm leading-relaxed text-gray-600">
              {item.description}
            </p>
          )}

          <div className="mt-6 flex flex-col gap-2 sm:flex-row-reverse">
            {hasLink && (
              <AdLink
                item={item}
                onAdClick={tracking.click}
                label={adLinkLabel(item, ctaLabel(item))}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-primary py-3 font-bold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
              >
                {ctaLabel(item)}
                <ExternalLink className="h-4 w-4" aria-hidden="true" />
              </AdLink>
            )}
            <button
              type="button"
              onClick={close}
              className="flex-1 rounded-xl border border-gray-200 py-3 font-semibold text-gray-700 transition-colors hover:bg-gray-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
            >
              Continue to site
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
