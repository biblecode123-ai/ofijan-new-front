import type { Metadata } from "next";

/**
 * One place for page-level SEO: canonical URLs, Open Graph/Twitter cards and
 * robots directives. The root layout only sets site-wide defaults; every
 * indexable page builds its own canonical.
 */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ofijan.com").replace(/\/+$/, "");
export const SITE_NAME = "Ofijan";
/** 1200 x 630, the size Facebook, Telegram and LinkedIn show in full. */
export const DEFAULT_OG_IMAGE = "/images/ofijan-share.png";

/** Official profiles. Keep these aligned with the public social accounts. */
export const SOCIAL_PROFILES = [
  "https://web.facebook.com/ofijanexitexams",
  "https://youtube.com/@OfijanExams",
  "https://t.me/ofijanexams",
  "https://www.tiktok.com/@ofijan_exams",
];

/** Absolute URL for a site path ("/exams" -> "https://ofijan.com/exams"). */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = `/${path.replace(/^\/+/, "")}`;
  return clean === "/" ? SITE_URL : `${SITE_URL}${clean.replace(/\/+$/, "")}`;
}

/**
 * Keep search and social descriptions concise without changing the visible
 * page copy. Prefer a complete word and leave room for a final ellipsis.
 */
export function fitMetaDescription(description: string, maxLength = 160): string {
  const normalized = description.replace(/\s+/g, " ").trim();
  if (normalized.length <= maxLength) return normalized;

  const candidate = normalized.slice(0, maxLength - 1);
  const lastSpace = candidate.lastIndexOf(" ");
  const completeWords = lastSpace >= Math.floor(maxLength * 0.7)
    ? candidate.slice(0, lastSpace)
    : candidate;

  return `${completeWords.replace(/[,:;—-]+$/, "").trim()}…`;
}

export interface PageSeo {
  title: string;
  description: string;
  path: string;
  noIndex?: boolean;
  image?: string;
  type?: "website" | "article";
  keywords?: string[];
  absoluteTitle?: boolean;
}

export function buildPageMetadata({
  title,
  description,
  path,
  noIndex = false,
  image = DEFAULT_OG_IMAGE,
  type = "website",
  keywords,
  absoluteTitle = false,
}: PageSeo): Metadata {
  const url = absoluteUrl(path);
  const socialTitle = absoluteTitle ? title : `${title} | ${SITE_NAME}`;
  const metaDescription = fitMetaDescription(description);

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description: metaDescription,
    ...(keywords?.length ? { keywords } : {}),
    // A canonical on a noindex page sends Google mixed signals.
    ...(noIndex ? {} : { alternates: { canonical: url } }),
    robots: noIndex
      ? { index: false, follow: true, googleBot: { index: false, follow: true } }
      : undefined,
    openGraph: {
      type,
      url,
      title: socialTitle,
      description: metaDescription,
      siteName: SITE_NAME,
      locale: "en_ET",
      images: [{ url: image, width: 1200, height: 630, alt: socialTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description: metaDescription,
      images: [image],
    },
  };
}

/** Metadata for private or utility pages: no canonical, not indexed. */
export function noIndexMetadata(title: string, description?: string): Metadata {
  return {
    title,
    ...(description ? { description } : {}),
    robots: { index: false, follow: true, googleBot: { index: false, follow: true } },
  };
}

/* ─── JSON-LD builders ─────────────────────────────────────────────────── */

export function breadcrumbJsonLd(items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

export function faqJsonLd(faqs: { question: string; answer: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: faqs.map((faq) => ({
      "@type": "Question",
      name: faq.question,
      acceptedAnswer: { "@type": "Answer", text: faq.answer },
    })),
  };
}

export function itemListJsonLd(name: string, path: string, items: { name: string; path: string }[]) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    url: absoluteUrl(path),
    isPartOf: { "@id": `${SITE_URL}/#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
      })),
    },
  };
}

/** Escape "<" so JSON-LD can never close its own <script> tag. */
export function serializeJsonLd(data: unknown): string {
  return JSON.stringify(data).replace(/</g, "\\u003c");
}
