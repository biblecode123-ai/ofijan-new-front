"use client";

import Image from "next/image";
import { forwardRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from "react";

import { canOptimizeImage, safeHttpsUrl, type AdSlide } from "@shared/lib/ads/adDelivery";
import type { AdItem } from "@shared/lib/apiTypes";

/** rel for every sponsored outbound link. */
export const SPONSORED_REL = "noopener noreferrer sponsored";

/** "Sponsored" or "Sponsored · Acme". */
export function sponsoredText(item: Pick<AdItem, "sponsor_name">): string {
  const name = (item.sponsor_name ?? "").trim();
  return name ? `Sponsored · ${name}` : "Sponsored";
}

/** Accessible name for an ad link. */
export function adLinkLabel(item: Pick<AdItem, "title" | "sponsor_name">, action?: string): string {
  const parts = [action, item.title?.trim(), item.sponsor_name?.trim() ? `sponsored by ${item.sponsor_name.trim()}` : "sponsored"];
  return `${parts.filter(Boolean).join(", ")} (opens in a new tab)`;
}

interface AdLinkProps {
  item: AdItem;
  onAdClick: (item: AdItem, event?: MouseEvent<HTMLElement>) => void;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
  /** Accessible name; defaults to the ad title and sponsor. */
  label?: string;
  /** Hide from the tab order (for a second link to the same place). */
  decorative?: boolean;
}

/**
 * The ad's link: an <a> to its https click_url, with the click recorded and
 * the backend's destination opened. Ads without a destination render their
 * content without a link.
 */
export function AdLink({ item, onAdClick, className, style, children, label, decorative }: AdLinkProps) {
  const href = safeHttpsUrl(item.click_url);
  if (!href) {
    return (
      <div className={className} style={style}>
        {children}
      </div>
    );
  }
  return (
    <a
      href={href}
      target="_blank"
      rel={SPONSORED_REL}
      aria-label={decorative ? undefined : label ?? adLinkLabel(item)}
      aria-hidden={decorative || undefined}
      tabIndex={decorative ? -1 : undefined}
      className={className}
      style={style}
      onClick={(e) => onAdClick(item, e)}
      onAuxClick={(e) => {
        if (e.button === 1) onAdClick(item, e);
      }}
    >
      {children}
    </a>
  );
}

interface AdMediaProps {
  item: AdItem;
  slide: AdSlide | null;
  /** width / height */
  aspect: number;
  sizes?: string;
  className?: string;
  /** Intrinsic size for plain <img> (layout hint only). */
  intrinsic?: { width: number; height: number };
  fit?: "cover" | "contain";
}

/**
 * A fixed aspect-ratio box with the slide's image or video and a skeleton
 * until it has loaded. Text ads (no slide) show their title and description.
 */
export const AdMedia = forwardRef<HTMLDivElement, AdMediaProps>(function AdMedia(
  { item, slide, aspect, sizes = "(max-width: 1280px) 100vw, 1280px", className = "", intrinsic, fit = "cover" },
  ref,
) {
  const [loadedUrl, setLoadedUrl] = useState<string | null>(null);
  const loaded = !!slide && loadedUrl === slide.url;
  const alt = (item.alt_text ?? "").trim() || item.title || "Sponsored content";
  const fitClass = fit === "contain" ? "object-contain" : "object-cover";

  return (
    <div
      ref={ref}
      className={`relative w-full overflow-hidden bg-gray-100 ${className}`}
      style={{ aspectRatio: String(aspect) }}
    >
      {slide && !loaded && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-gray-200" />}
      {slide?.mediaType === "video" ? (
        <video
          key={slide.url}
          src={slide.url}
          poster={item.thumbnail_url ?? undefined}
          autoPlay
          muted
          loop
          playsInline
          preload="metadata"
          aria-label={alt}
          onLoadedData={() => setLoadedUrl(slide.url)}
          className={`absolute inset-0 h-full w-full ${fitClass}`}
        />
      ) : slide && canOptimizeImage(slide.url) ? (
        <Image
          key={slide.url}
          src={slide.url}
          alt={alt}
          fill
          sizes={sizes}
          onLoad={() => setLoadedUrl(slide.url)}
          className={fitClass}
        />
      ) : slide ? (
        // eslint-disable-next-line @next/next/no-img-element -- advertiser hosts aren't in next.config images
        <img
          key={slide.url}
          src={slide.url}
          alt={alt}
          width={intrinsic?.width ?? Math.round(aspect * 150)}
          height={intrinsic?.height ?? 150}
          loading="lazy"
          decoding="async"
          onLoad={() => setLoadedUrl(slide.url)}
          className={`absolute inset-0 h-full w-full ${fitClass}`}
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-gradient-to-br from-primary/5 to-primary/15 p-3 text-center">
          <p className="line-clamp-2 text-sm font-bold text-gray-900 sm:text-base">{item.title}</p>
          {item.description && <p className="mt-1 line-clamp-2 text-xs text-gray-600 sm:text-sm">{item.description}</p>}
        </div>
      )}
    </div>
  );
});

/**
 * An ad image filling its (relative) parent: next/image for hosts that
 * next.config allows, a lazy plain <img> for advertiser hosts.
 */
export function AdFillImage({ src, alt, sizes, className = "" }: { src: string; alt: string; sizes: string; className?: string }) {
  if (canOptimizeImage(src)) {
    return <Image src={src} alt={alt} fill sizes={sizes} className={className} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- advertiser hosts aren't in next.config images
    <img src={src} alt={alt} width={640} height={360} loading="lazy" decoding="async" className={`absolute inset-0 h-full w-full ${className}`} />
  );
}
