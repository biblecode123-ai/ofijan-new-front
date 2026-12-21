"use client";

import { useAdSlot } from "@shared/hooks/useAdSlot";
import { bannerPlacementFor } from "@shared/lib/ads/adDelivery";

import { SponsorBannerView } from "./ads/SponsorSlot";

interface AdBannerProps {
  /** Legacy position; "top" and "in-content" use site_footer_banner. */
  position?: "top" | "sidebar" | "in-content";
  /** Placement key; overrides `position`. */
  placement?: string;
  className?: string;
  autoRotate?: boolean;
  rotateInterval?: number;
}

/**
 * The site-wide sponsored banner (SiteShell, above the footer). Renders
 * nothing until an item exists, then reserves a fixed aspect-ratio box.
 */
export default function AdBanner({
  position = "top",
  placement,
  className = "py-4",
  autoRotate = true,
  rotateInterval = 60_000,
}: AdBannerProps) {
  const key = placement ?? bannerPlacementFor(position);
  const { items, status } = useAdSlot(key, { limit: 3 });
  if (status !== "ready") return null;
  return (
    <SponsorBannerView
      items={items}
      placementKey={key}
      autoRotate={autoRotate}
      rotateInterval={rotateInterval}
      className={className}
    />
  );
}
