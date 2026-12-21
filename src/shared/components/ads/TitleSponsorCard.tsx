import { ArrowUpRight } from "lucide-react";

import type { TitleSponsorView } from "@shared/lib/ads/titleSponsor";

/**
 * The "Official Title Sponsor" block, drawn from the API's data only. Calm
 * brand styling (purple #594FB6 on light purple and white), no motion.
 * Three variants: homepage (full width), landing (a little smaller) and
 * compact (one line, for department pages).
 *
 * Presentational only (no hooks), so the CMS preview can mirror it exactly.
 * Links carry data-title-sponsor-link so the tracker can count clicks.
 */
export default function TitleSponsorCard({ view, className = "" }: { view: TitleSponsorView; className?: string }) {
  const { variant, sponsorName, message, logo, logoAlt, href, cta } = view;
  const rel = "sponsored noopener noreferrer";
  const label = "Official Title Sponsor";

  const logoBox = (size: "lg" | "md" | "sm") => {
    if (!logo) return null;
    const box =
      size === "lg"
        ? "h-16 w-36 sm:h-20 sm:w-44"
        : size === "md"
          ? "h-14 w-32 sm:h-16 sm:w-36"
          : "h-8 w-20 sm:h-9 sm:w-24";
    const img = (
      // Plain <img>: the logo is on the API's host and already sized; the box
      // reserves its space so nothing moves when it loads.
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={logo.url}
        alt={logoAlt}
        width={logo.width ?? undefined}
        height={logo.height ?? undefined}
        loading="lazy"
        decoding="async"
        className="h-full w-full object-contain"
      />
    );
    const wrap = `flex shrink-0 items-center justify-center overflow-hidden rounded-lg bg-white ${size === "sm" ? "p-1" : "p-2 ring-1 ring-[#E4E0F5]"} ${box}`;
    return href ? (
      <a href={href} target="_blank" rel={rel} data-title-sponsor-link="logo" className={`${wrap} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#594FB6]`}>
        {img}
      </a>
    ) : (
      <span className={wrap}>{img}</span>
    );
  };

  const name = href ? (
    <a
      href={href}
      target="_blank"
      rel={rel}
      data-title-sponsor-link="name"
      className="rounded-sm font-semibold text-[#1C1934] underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#594FB6]"
    >
      {sponsorName}
    </a>
  ) : (
    <span className="font-semibold text-[#1C1934]">{sponsorName}</span>
  );

  const ctaLink = (small: boolean) =>
    cta ? (
      <a
        href={cta.url}
        target="_blank"
        rel={rel}
        data-title-sponsor-link="cta"
        className={`inline-flex shrink-0 items-center gap-1 rounded-lg font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#594FB6] focus-visible:ring-offset-2 ${
          small
            ? "text-xs text-[#594FB6] hover:text-[#463C9B] sm:text-sm"
            : "bg-[#594FB6] px-4 py-2 text-sm text-white hover:bg-[#463C9B]"
        }`}
      >
        {cta.text}
        <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    ) : null;

  if (variant === "compact") {
    return (
      <aside aria-label={label} className={`w-full print:hidden ${className}`}>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 rounded-xl border border-[#E4E0F5] bg-[#F7F6FD] px-3 py-2 sm:px-4">
          <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#594FB6] sm:text-[11px]">{label}</span>
          <span aria-hidden="true" className="hidden h-4 w-px bg-[#E4E0F5] sm:block" />
          {logoBox("sm")}
          <p className="min-w-0 flex-1 text-sm text-[#5C5878]">
            Presented by {name}
          </p>
          {ctaLink(true)}
        </div>
      </aside>
    );
  }

  const large = variant === "homepage";
  return (
    <aside aria-label={label} className={`w-full print:hidden ${className}`}>
      <div
        className={`flex flex-col gap-4 rounded-2xl border border-[#E4E0F5] bg-gradient-to-r from-[#F3F1FB] via-white to-white sm:flex-row sm:items-center ${
          large ? "p-5 sm:gap-6 sm:p-6" : "p-4 sm:gap-5 sm:p-5"
        }`}
      >
        {logoBox(large ? "lg" : "md")}
        <div className="min-w-0 flex-1">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#594FB6]">{label}</p>
          <p className={`mt-1 text-[#1C1934] ${large ? "text-lg sm:text-xl" : "text-base sm:text-lg"}`}>
            Presented by {name}
          </p>
          {message && (
            <p className={`mt-1 text-[#5C5878] ${large ? "text-sm sm:text-base" : "text-sm"} line-clamp-3`}>{message}</p>
          )}
        </div>
        {cta && <div className="sm:self-center">{ctaLink(false)}</div>}
      </div>
    </aside>
  );
}
