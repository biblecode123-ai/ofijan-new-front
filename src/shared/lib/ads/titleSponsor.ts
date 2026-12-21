/**
 * Pure helpers for the exclusive title sponsor (GET /v1/title-sponsor).
 *
 * Everything shown comes from the API; nothing about the sponsor is written
 * in the website code. No React and no browser globals, so it can be tested
 * with node:test.
 */

import { randomId, safeHttpsUrl } from "./adDelivery.ts";

/** Pages that may show the title sponsor. The CMS uses the same keys. */
export const TITLE_SPONSOR_PAGES = [
  "home",
  "exit_exam",
  "gat",
  "exit_exam_department",
  "exams",
  "blueprint",
  "blueprint_department",
] as const;

export type TitleSponsorPage = (typeof TITLE_SPONSOR_PAGES)[number];
export type TitleSponsorVariant = "homepage" | "landing" | "compact";

export interface TitleSponsorLogo {
  url: string;
  width: number | null;
  height: number | null;
}

export interface TitleSponsorPlacement {
  enabled: boolean;
  variant: TitleSponsorVariant;
  message: string | null;
  show_cta: boolean;
}

export interface TitleSponsorPayload {
  id: number;
  label: string;
  sponsor_name: string;
  description: string | null;
  partnership_statement: string | null;
  website_url: string | null;
  cta: { text: string; url: string } | null;
  logo: TitleSponsorLogo | null;
  logo_dark: TitleSponsorLogo | null;
  logo_alt: string;
  start_date: string | null;
  end_date: string | null;
  /** End of the last day (sponsor time zone), as an ISO time. */
  ends_at: string | null;
  placements: Partial<Record<TitleSponsorPage, TitleSponsorPlacement>>;
  tracking_token?: string | null;
}

/** What one page renders. */
export interface TitleSponsorView {
  id: number;
  page: TitleSponsorPage;
  variant: TitleSponsorVariant;
  sponsorName: string;
  message: string | null;
  logo: TitleSponsorLogo | null;
  logoAlt: string;
  /** Where the logo and name link to (https only), or null. */
  href: string | null;
  cta: { text: string; url: string } | null;
  endsAt: string | null;
  trackingToken: string | null;
}

const VARIANTS: TitleSponsorVariant[] = ["homepage", "landing", "compact"];

function str(value: unknown, max = 500): string | null {
  if (typeof value !== "string") return null;
  const v = value.trim();
  return v ? v.slice(0, max) : null;
}

function logoOf(value: unknown): TitleSponsorLogo | null {
  if (!value || typeof value !== "object") return null;
  const v = value as Record<string, unknown>;
  // Logos come from the API's own storage: an http(s) URL (http is upgraded,
  // the site is https only) or a same-site path. Anything else is dropped.
  const raw = typeof v.url === "string" ? v.url.trim() : "";
  const url = /^https:\/\//i.test(raw) || /^\/(?!\/)/.test(raw) ? raw : /^http:\/\//i.test(raw) ? `https://${raw.slice(7)}` : null;
  if (!url) return null;
  const num = (n: unknown) => (typeof n === "number" && Number.isFinite(n) && n > 0 ? Math.round(n) : null);
  return { url, width: num(v.width), height: num(v.height) };
}

/**
 * The payload from the API response body, or null when there is no sponsor
 * or the body isn't what we expect.
 */
export function parseTitleSponsor(body: unknown): TitleSponsorPayload | null {
  const raw = body && typeof body === "object" && "data" in (body as object) ? (body as { data: unknown }).data : body;
  if (!raw || typeof raw !== "object") return null;
  const r = raw as Record<string, unknown>;
  const id = Number(r.id);
  const name = str(r.sponsor_name, 191);
  if (!Number.isInteger(id) || id <= 0 || !name) return null;

  const placements: TitleSponsorPayload["placements"] = {};
  const rawPlacements = r.placements && typeof r.placements === "object" ? (r.placements as Record<string, unknown>) : {};
  for (const key of TITLE_SPONSOR_PAGES) {
    const p = rawPlacements[key];
    if (!p || typeof p !== "object") continue;
    const pp = p as Record<string, unknown>;
    const variant = VARIANTS.includes(pp.variant as TitleSponsorVariant) ? (pp.variant as TitleSponsorVariant) : "landing";
    placements[key] = {
      enabled: pp.enabled !== false,
      variant,
      message: str(pp.message, 300),
      show_cta: pp.show_cta === true,
    };
  }

  const ctaRaw = r.cta && typeof r.cta === "object" ? (r.cta as Record<string, unknown>) : null;
  const ctaUrl = ctaRaw ? safeHttpsUrl(ctaRaw.url) : null;
  const ctaText = ctaRaw ? str(ctaRaw.text, 60) : null;

  return {
    id,
    label: str(r.label, 60) ?? "Official Title Sponsor",
    sponsor_name: name,
    description: str(r.description),
    partnership_statement: str(r.partnership_statement, 300),
    website_url: safeHttpsUrl(r.website_url),
    cta: ctaUrl ? { text: ctaText ?? `Visit ${name}`, url: ctaUrl } : null,
    logo: logoOf(r.logo),
    logo_dark: logoOf(r.logo_dark),
    logo_alt: str(r.logo_alt, 191) ?? `${name} logo`,
    start_date: str(r.start_date, 10),
    end_date: str(r.end_date, 10),
    ends_at: str(r.ends_at, 40),
    placements,
    tracking_token: str(r.tracking_token, 1024),
  };
}

/** True once the sponsorship's last day is over (a cached page may outlive it). */
export function isTitleSponsorExpired(endsAt: string | null | undefined, now: number = Date.now()): boolean {
  if (!endsAt) return false;
  const t = Date.parse(endsAt);
  return Number.isFinite(t) && now > t;
}

/** What `page` should render, or null when the sponsor is off there. */
export function titleSponsorViewFor(
  payload: TitleSponsorPayload | null,
  page: TitleSponsorPage,
  now: number = Date.now(),
): TitleSponsorView | null {
  if (!payload) return null;
  const placement = payload.placements[page];
  if (!placement || !placement.enabled) return null;
  if (isTitleSponsorExpired(payload.ends_at, now)) return null;
  return {
    id: payload.id,
    page,
    variant: placement.variant,
    sponsorName: payload.sponsor_name,
    message: placement.message ?? payload.partnership_statement,
    logo: payload.logo,
    logoAlt: payload.logo_alt,
    href: payload.website_url ?? payload.cta?.url ?? null,
    cta: placement.show_cta ? payload.cta : null,
    endsAt: payload.ends_at,
    trackingToken: payload.tracking_token ?? null,
  };
}

/** JSON body for POST /v1/title-sponsor/{impression|click}. */
export function titleSponsorEventBody(
  view: Pick<TitleSponsorView, "trackingToken" | "page">,
  idempotencyKey: string = randomId(),
): { tracking_token: string; page_key: string; idempotency_key: string } | null {
  if (!view.trackingToken) return null;
  return { tracking_token: view.trackingToken, page_key: view.page, idempotency_key: idempotencyKey };
}
