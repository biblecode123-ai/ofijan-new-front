"use client";

import Link from "next/link";
import { trackEvent } from "@shared/lib/analytics";

type Props = {
  href: string;
  label: string;
  guideSlug: string;
  className?: string;
};

export default function GuideResourceLink({ href, label, guideSlug, className }: Props) {
  return (
    <Link
      href={href}
      className={className}
      onClick={() => {
        trackEvent("guide_resource_click", {
          guide_slug: guideSlug,
          resource_path: href,
          resource_type: href.startsWith("http") ? "external" : href.startsWith("/exams") ? "practice" : "guide_or_resource",
        });
      }}
    >
      {label}
    </Link>
  );
}
