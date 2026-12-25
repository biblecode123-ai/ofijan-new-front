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
          resource_type: href.startsWith("http")
            ? "external"
            : href.startsWith("/exams") || href.startsWith("/exam/")
              ? "practice"
              : href.startsWith("/blueprint")
                ? "blueprint"
                : href.startsWith("/short-notes") || href.startsWith("/study-materials")
                  ? "study_material"
                  : href.startsWith("/guides")
                    ? "guide"
                    : "other_resource",
        });
      }}
    >
      {label}
    </Link>
  );
}
