import type { Metadata } from "next";

/**
 * One place for page-level SEO: canonical URLs, Open Graph/Twitter cards and
 * robots directives. The root layout only sets site-wide defaults; every
 * indexable page builds its own metadata here so it gets its own canonical
 * (a site-wide canonical would tell Google every page is the homepage).
 */

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://ofijan.com").replace(/\/+$/, "");
export const SITE_NAME = "Ofijan";
export const DEFAULT_OG_IMAGE = "/images/olml.png";

/** Official profiles, kept identical to the links shown in the site footer. */
export const SOCIAL_PROFILES = [
  "https://web.facebook.com/ofijanexitexams",
  "https://youtube.com/@OfijanExams",
  "https://t.me/ofijanexams",
  "https://www.tiktok.com/@ofijan.com",
];

/** Absolute URL for a site path ("/exams" -> "https://ofijan.com/exams"). */
export function absoluteUrl(path = "/"): string {
  if (/^https?:\/\//i.test(path)) return path;
  const clean = `/${path.replace(/^\/+/, "")}`;
  return clean === "/" ? SITE_URL : `${SITE_URL}${clean.replace(/\/+$/, "")}`;
}

export interface PageSeo {
  /** Page title without the brand; the root template appends "| Ofijan". */
  title: string;
  description: string;
  /** Site path of the page, used for the canonical and og:url. */
  path: string;
  /** Keep the page out of search results (it may still pass link equity). */
  noIndex?: boolean;
  image?: string;
  type?: "website" | "article";
  keywords?: string[];
  /** Use the title as-is (no "| Ofijan" template), e.g. for the homepage. */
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

  return {
    title: absoluteTitle ? { absolute: title } : title,
    description,
    ...(keywords?.length ? { keywords } : {}),
    alternates: { canonical: url },
    robots: noIndex
      ? { index: false, follow: true, googleBot: { index: false, follow: true } }
      : undefined,
    openGraph: {
      type,
      url,
      title: socialTitle,
      description,
      siteName: SITE_NAME,
      locale: "en_US",
      images: [{ url: image, width: 1200, height: 630, alt: socialTitle }],
    },
    twitter: {
      card: "summary_large_image",
      title: socialTitle,
      description,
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
