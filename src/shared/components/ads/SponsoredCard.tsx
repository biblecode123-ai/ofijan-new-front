"use client";

import { ChevronRight } from "lucide-react";
import { useRef, type ReactNode } from "react";

import type { AdTracking } from "@shared/hooks/useAdTracking";
import { useViewableImpression } from "@shared/hooks/useViewableImpression";
import { aspectRatioOf, ctaLabel, safeHttpsUrl, servedKey, slidesOf } from "@shared/lib/ads/adDelivery";
import type { AdItem } from "@shared/lib/apiTypes";

import { AdLink, AdMedia, adLinkLabel, sponsoredText } from "./AdCreative";

interface SponsoredCardProps {
  item: AdItem;
  tracking: AdTracking;
  /** Placement's aspect ratio when the item gives none (blog_sidebar is 1:1). */
  fallbackAspect?: number;
  className?: string;
}

/**
 * A compact sponsored card (blog sidebar): media in a fixed aspect-ratio box,
 * "Sponsored" label with the sponsor, title, and a CTA when the ad has a
 * destination. Sends one viewable impression per served item.
 */
export default function SponsoredCard({ item, tracking, fallbackAspect = 1, className = "" }: SponsoredCardProps) {
  const ref = useRef<HTMLDivElement>(null);
  const slides = slidesOf(item);
  const hasLink = !!safeHttpsUrl(item.click_url);

  useViewableImpression(ref, servedKey(item), () => tracking.impression(item));

  return (
    <div ref={ref} className={`overflow-hidden rounded-lg border border-gray-100 bg-white ${className}`}>
      {slides.length > 0 && (
        <AdLink item={item} onAdClick={tracking.click} className="block" decorative={hasLink}>
          <AdMedia
            item={item}
            slide={slides[0]}
            aspect={aspectRatioOf(item, fallbackAspect)}
            sizes="320px"
            intrinsic={{ width: 300, height: 250 }}
          />
        </AdLink>
      )}
      <div className="p-3">
        <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-500">{sponsoredText(item)}</p>
        <p className="mt-1 text-sm font-semibold leading-snug text-gray-900">{item.title}</p>
        {item.description && <p className="mt-1 line-clamp-3 text-xs text-gray-600">{item.description}</p>}
        {hasLink && (
          <AdLink
            item={item}
            onAdClick={tracking.click}
            label={adLinkLabel(item, ctaLabel(item))}
            className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
          >
            {ctaLabel(item)} <ChevronRight className="h-3 w-3" aria-hidden="true" />
          </AdLink>
        )}
      </div>
    </div>
  );
}

/** Wraps any ad markup and sends its viewable impression once. */
export function ViewableAd({
  item,
  tracking,
  className,
  children,
}: {
  item: AdItem;
  tracking: AdTracking;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useViewableImpression(ref, servedKey(item), () => tracking.impression(item));
  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
