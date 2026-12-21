"use client";

import { ChevronRight, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

import { useAdSlot, type AdSlotContext } from "@shared/hooks/useAdSlot";
import { useAdTracking } from "@shared/hooks/useAdTracking";
import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import {
  aspectRatioOf,
  ctaLabel,
  isSlideshow,
  safeHttpsUrl,
  servedKey,
  slideIntervalMs,
  slidesOf,
} from "@shared/lib/ads/adDelivery";
import type { AdItem } from "@shared/lib/apiTypes";

import { AdLink, AdMedia, adLinkLabel, sponsoredText } from "./AdCreative";

/** True while the tab is visible. */
function usePageVisible(): boolean {
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const update = () => setVisible(document.visibilityState !== "hidden");
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}

interface SponsorBannerViewProps {
  items: AdItem[];
  placementKey: string;
  autoRotate?: boolean;
  rotateInterval?: number;
  dismissible?: boolean;
  /** Placement's aspect ratio when an item gives none. */
  fallbackAspect?: number;
  className?: string;
}

/**
 * One wide sponsored banner: "Sponsored" label with the sponsor's name, the
 * creative in a fixed aspect-ratio box (image, video, slideshow or text), and
 * a CTA when the ad has a destination. Rotates between several items, sends
 * one viewable impression per served item and one click per click.
 */
export function SponsorBannerView({
  items,
  placementKey,
  autoRotate = true,
  rotateInterval = 60_000,
  dismissible = true,
  fallbackAspect = 8,
  className = "",
}: SponsorBannerViewProps) {
  const tracking = useAdTracking(placementKey);
  const [dismissed, setDismissed] = useState<Set<string>>(() => new Set());
  const visible = useMemo(() => items.filter((it) => !dismissed.has(servedKey(it))), [items, dismissed]);
  const [index, setIndex] = useState(0);
  const [slide, setSlide] = useState(0);
  const [hovered, setHovered] = useState(false);
  const pageVisible = usePageVisible();
  const boxRef = useRef<HTMLDivElement>(null);

  const item = visible.length > 0 ? visible[index % visible.length] : null;
  const slides = item ? slidesOf(item) : [];
  const slideshow = item ? isSlideshow(item) : false;
  const currentSlide = slides.length > 0 ? slides[slide % slides.length] : null;
  const itemKey = item ? servedKey(item) : null;

  // Rotate between items while the tab is visible.
  useEffect(() => {
    if (!autoRotate || visible.length <= 1 || !pageVisible) return;
    const t = setInterval(() => {
      setIndex((i) => (i + 1) % visible.length);
      setSlide(0);
    }, Math.max(5_000, rotateInterval));
    return () => clearInterval(t);
  }, [autoRotate, visible.length, rotateInterval, pageVisible]);

  // Slideshow within one item, paused on hover and in hidden tabs.
  const interval = item ? slideIntervalMs(item) : 5_000;
  useEffect(() => {
    if (!slideshow || hovered || !pageVisible) return;
    const t = setInterval(() => setSlide((s) => s + 1), interval);
    return () => clearInterval(t);
  }, [slideshow, hovered, pageVisible, interval, itemKey]);

  useViewableImpression(boxRef, itemKey, () => {
    if (item) tracking.impression(item);
  });

  if (!item) return null;

  const hasLink = !!safeHttpsUrl(item.click_url);
  const isText = slides.length === 0;
  const aspect = aspectRatioOf(item, fallbackAspect);

  const dismiss = () => {
    tracking.dismiss(item);
    setDismissed((prev) => new Set(prev).add(servedKey(item)));
    setIndex(0);
    setSlide(0);
  };

  return (
    <aside aria-label="Sponsored" className={`w-full ${className}`}>
      <div className="mx-auto max-w-7xl px-3 sm:px-4 lg:px-8">
        <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-gray-500">
          <span className="truncate font-medium uppercase tracking-wider">{sponsoredText(item)}</span>
          {dismissible && (
            <button
              type="button"
              onClick={dismiss}
              className="-mr-1 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
              aria-label="Hide this sponsored message"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
        <div
          className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm"
          onMouseEnter={() => setHovered(true)}
          onMouseLeave={() => setHovered(false)}
        >
          {isText ? (
            <div ref={boxRef} className="flex items-center gap-3 bg-gradient-to-r from-primary/5 via-primary/[0.02] to-transparent px-4 py-3 sm:px-6">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-gray-900 sm:text-base">{item.title}</p>
                {item.description && <p className="line-clamp-2 text-xs text-gray-600 sm:text-sm">{item.description}</p>}
              </div>
              {hasLink && (
                <AdLink
                  item={item}
                  onAdClick={tracking.click}
                  label={adLinkLabel(item, ctaLabel(item))}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 sm:text-sm"
                >
                  {ctaLabel(item)} <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                </AdLink>
              )}
            </div>
          ) : (
            <>
              <AdLink item={item} onAdClick={tracking.click} className="block" decorative={hasLink}>
                <AdMedia ref={boxRef} item={item} slide={currentSlide} aspect={aspect} />
              </AdLink>
              {(slideshow || hasLink) && (
                <div className="flex items-center gap-3 border-t border-gray-100 px-3 py-2 sm:px-4">
                  <p className="min-w-0 flex-1 truncate text-xs font-semibold text-gray-800 sm:text-sm">{item.title}</p>
                  {slideshow && (
                    <div className="flex shrink-0 items-center gap-1" role="group" aria-label="Slides">
                      {slides.map((s, i) => (
                        <button
                          key={`${s.url}-${i}`}
                          type="button"
                          onClick={() => setSlide(i)}
                          aria-label={`Show slide ${i + 1} of ${slides.length}`}
                          aria-current={i === slide % slides.length || undefined}
                          className={`h-2 rounded-full transition-all ${i === slide % slides.length ? "w-5 bg-primary" : "w-2 bg-gray-300 hover:bg-gray-400"}`}
                        />
                      ))}
                    </div>
                  )}
                  {hasLink && (
                    <AdLink
                      item={item}
                      onAdClick={tracking.click}
                      label={adLinkLabel(item, ctaLabel(item))}
                      className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary transition-colors hover:bg-primary/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                    >
                      {ctaLabel(item)} <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </AdLink>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </aside>
  );
}

interface SponsorSlotProps extends AdSlotContext {
  /** Placement key, e.g. "homepage_top" or "exit_exam_banner". */
  placement: string;
  className?: string;
  autoRotate?: boolean;
  rotateInterval?: number;
  dismissible?: boolean;
}

/**
 * A page's sponsorship slot. Renders nothing (no reserved gap) until the
 * backend returns an item, then a fixed aspect-ratio banner, so an empty
 * response causes no layout shift. Ad-free visitors never send a request.
 */
export default function SponsorSlot({
  placement,
  className = "py-4",
  autoRotate,
  rotateInterval,
  dismissible,
  ...context
}: SponsorSlotProps) {
  const { items, status } = useAdSlot(placement, { limit: 3, ...context });
  if (status !== "ready") return null;
  return (
    <SponsorBannerView
      items={items}
      placementKey={placement}
      autoRotate={autoRotate}
      rotateInterval={rotateInterval}
      dismissible={dismissible}
      className={className}
    />
  );
}
