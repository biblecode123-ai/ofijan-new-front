/**
 * Pure helpers for the sponsorship ad delivery API (contract v1).
 *
 * No React and no browser globals here (storage, crypto and location are
 * passed in), so everything can be unit tested with node:test.
 */

import type { AdChannel, AdItem, AdTrackBody } from "../apiTypes.ts";

// ---------------------------------------------------------------------------
// Anonymous viewer id
// ---------------------------------------------------------------------------

/** localStorage key the contract names for the anonymous viewer id. */
export const AD_VIEWER_STORAGE_KEY = "ofj_ad_vid";

const VIEWER_ID_PATTERN = /^[A-Za-z0-9_-]{8,64}$/;

/** True when `value` is an acceptable `X-Ad-Viewer` value (8-64 of [A-Za-z0-9_-]). */
export function isValidViewerId(value: unknown): value is string {
  return typeof value === "string" && VIEWER_ID_PATTERN.test(value);
}

type CryptoLike = { randomUUID?: () => string; getRandomValues?: <T extends ArrayBufferView>(array: T) => T };

/** A random RFC 4122 v4 UUID, with fallbacks for browsers without randomUUID. */
export function randomId(cryptoImpl: CryptoLike | null | undefined = globalThis.crypto as CryptoLike | undefined): string {
  if (cryptoImpl?.randomUUID) {
    try {
      return cryptoImpl.randomUUID();
    } catch {
      /* fall through (insecure context) */
    }
  }
  const bytes = new Uint8Array(16);
  if (cryptoImpl?.getRandomValues) {
    cryptoImpl.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
  }
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

type ViewerStorage = Pick<Storage, "getItem" | "setItem">;

/**
 * The visitor's anonymous ad viewer id: read from storage, or generated and
 * stored on first use. Without storage (private mode) a fresh id is returned
 * for this page view only.
 */
export function getAdViewerId(
  storage: ViewerStorage | null | undefined,
  makeId: () => string = () => randomId(),
): string {
  try {
    const stored = storage?.getItem(AD_VIEWER_STORAGE_KEY);
    if (isValidViewerId(stored)) return stored;
  } catch {
    /* storage blocked */
  }
  const id = makeId();
  try {
    storage?.setItem(AD_VIEWER_STORAGE_KEY, id);
  } catch {
    /* storage full or blocked */
  }
  return id;
}

// ---------------------------------------------------------------------------
// Requests
// ---------------------------------------------------------------------------

export interface AdRequestContext {
  channel?: AdChannel;
  /** Exam category slug or id (e.g. "exit-exam", "gat"). */
  category?: string | number | null;
  departmentId?: string | number | null;
  /** Current route path; the backend returns [] for excluded study paths. */
  path?: string | null;
  limit?: number | null;
}

/** `/ads/active/{placement}?channel=website&…` (relative to the /v1 base). */
export function buildActiveAdsPath(placementKey: string, ctx: AdRequestContext = {}): string {
  const qs = new URLSearchParams();
  qs.set("channel", ctx.channel ?? "website");
  if (ctx.category != null && String(ctx.category).trim() !== "") qs.set("category", String(ctx.category).trim());
  if (ctx.departmentId != null && String(ctx.departmentId).trim() !== "") {
    const dept = Number(ctx.departmentId);
    if (Number.isInteger(dept) && dept > 0) qs.set("department_id", String(dept));
  }
  if (ctx.path) qs.set("path", ctx.path.split(/[?#]/)[0]);
  if (ctx.limit != null && Number.isFinite(ctx.limit)) {
    qs.set("limit", String(Math.min(10, Math.max(1, Math.round(ctx.limit)))));
  }
  return `/ads/active/${encodeURIComponent(placementKey)}?${qs.toString()}`;
}

export type AdEventType = "impression" | "click" | "dismiss";

/** `/ads/{id}/impression|click|dismiss`. */
export function buildTrackPath(item: Pick<AdItem, "id">, type: AdEventType): string {
  return `/ads/${encodeURIComponent(String(item.id))}/${type}`;
}

/** JSON body for an impression/click/dismiss event. */
export function buildTrackBody(
  item: Pick<AdItem, "tracking_token">,
  placementKey: string,
  idempotencyKey: string,
  channel: AdChannel = "website",
): AdTrackBody {
  const body: AdTrackBody = { placement: placementKey, channel, idempotency_key: idempotencyKey };
  if (item.tracking_token) body.tracking_token = item.tracking_token;
  return body;
}

/** A served item counts once: its tracking token identifies the serve. */
export function servedKey(item: Pick<AdItem, "id" | "tracking_token">): string {
  return item.tracking_token ? `t:${item.tracking_token}` : `id:${String(item.id)}`;
}

/** Reads `data` as an array of ad items, tolerating odd payloads. */
export function itemsFromResponse(res: unknown): AdItem[] {
  const data = (res as { data?: unknown } | null | undefined)?.data;
  if (!Array.isArray(data)) return [];
  return data.filter((it): it is AdItem => Boolean(it) && typeof it === "object" && "id" in (it as object));
}

// ---------------------------------------------------------------------------
// Rendering helpers
// ---------------------------------------------------------------------------

/** Old <AdBanner position> values mapped to placement keys. */
export function bannerPlacementFor(position: string | undefined): string {
  switch (position) {
    case "sidebar":
      return "blog_sidebar";
    case "in-content":
    case "top":
    default:
      return "site_footer_banner";
  }
}

/** "8:1" → 8, "4:3" → 1.333…; falls back when missing or malformed. */
export function parseAspectRatio(value: string | null | undefined, fallback = 8): number {
  if (typeof value === "string") {
    const m = value.trim().match(/^(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)$/i);
    if (m) {
      const w = Number(m[1]);
      const h = Number(m[2]);
      if (w > 0 && h > 0) return w / h;
    }
    const n = Number(value);
    if (Number.isFinite(n) && n > 0) return n;
  }
  return fallback;
}

/** Aspect ratio for an item, from display.aspect_ratio or its pixel size. */
export function aspectRatioOf(item: Pick<AdItem, "display"> | null | undefined, fallback = 8): number {
  const d = item?.display;
  if (d?.aspect_ratio) return parseAspectRatio(d.aspect_ratio, fallback);
  if (d?.width && d?.height && d.width > 0 && d.height > 0) return d.width / d.height;
  return fallback;
}

export interface AdSlide {
  url: string;
  mediaType: "image" | "video";
  caption: string | null;
}

/** The images/videos to show for an item, in order. Text ads have none. */
export function slidesOf(item: AdItem): AdSlide[] {
  const media = Array.isArray(item.media) ? [...item.media] : [];
  media.sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0));
  const slides: AdSlide[] = [];
  for (const m of media) {
    const url = m.url || m.image_url;
    if (url) slides.push({ url, mediaType: m.media_type === "video" ? "video" : "image", caption: m.caption ?? null });
  }
  if (slides.length === 0 && item.media_url && item.media_type !== "text") {
    slides.push({ url: item.media_url, mediaType: item.media_type === "video" ? "video" : "image", caption: null });
  }
  return slides;
}

/** True when an item should rotate through several slides. */
export function isSlideshow(item: AdItem): boolean {
  return Boolean(item.is_slideshow || item.slideshow_enabled) && slidesOf(item).length > 1;
}

/** Slide interval in ms (backend sends seconds or legacy ms in slideshow_timer). */
export function slideIntervalMs(item: AdItem): number {
  const seconds = Number(item.slideshow_duration_seconds);
  if (Number.isFinite(seconds) && seconds > 0) return Math.min(60_000, Math.max(2_000, seconds * 1000));
  const timer = Number(item.slideshow_timer);
  if (Number.isFinite(timer) && timer > 0) {
    const ms = timer < 1000 ? timer * 1000 : timer;
    return Math.min(60_000, Math.max(2_000, ms));
  }
  return 5_000;
}

/** https URL or null. */
export function safeHttpsUrl(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  try {
    const u = new URL(value.trim());
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}

/**
 * Where a click goes: the backend's destination when it returns one, else
 * the item's own https click_url (only when the backend call failed), else
 * nowhere. A client URL never overrides the backend's answer.
 */
export function clickDestination(backendDestination: unknown, item: Pick<AdItem, "click_url">, backendAnswered: boolean): string | null {
  const fromBackend = safeHttpsUrl(backendDestination);
  if (fromBackend) return fromBackend;
  if (backendAnswered) return null;
  return safeHttpsUrl(item.click_url);
}

/** CTA label: the advertiser's text, else a generic but meaningful one. */
export function ctaLabel(item: Pick<AdItem, "cta_text">, fallback = "Learn more"): string {
  const t = (item.cta_text ?? "").trim();
  return t || fallback;
}

/** Hosts next.config `images.remotePatterns` allows (keep in sync). */
export const OPTIMIZABLE_IMAGE_HOSTS = ["2019api.ofijan.com", "images.unsplash.com", "upload.wikimedia.org"] as const;

/** True when next/image may load this URL (https on an allowed host). */
export function canOptimizeImage(url: string | null | undefined): boolean {
  if (!url) return false;
  try {
    const u = new URL(url);
    return u.protocol === "https:" && (OPTIMIZABLE_IMAGE_HOSTS as readonly string[]).includes(u.hostname);
  } catch {
    return false;
  }
}
