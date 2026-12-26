import type { MetadataRoute } from "next";
import { SITE_URL } from "@shared/lib/seo";

// Private, account and per-user routes. Public utility pages such as login and
// registration are intentionally crawlable so Google can read their noindex
// metadata/X-Robots-Tag. Truly private areas remain disallowed.
const PRIVATE_PATHS = [
  "/api/",
  "/student/",
  "/admin/",
  "/auth/",
  "/practice/",
  "/onboarding/",
  "/payment/",
  "/checkout/",
  "/account/",
];

const PUBLIC_EXCEPTIONS = ["/student/universities"];

// AI assistants and answer engines named explicitly so their access is a
// deliberate choice, not an accident of the wildcard rule. Remove a name here
// to opt that crawler out.
const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-User",
  "Claude-SearchBot",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot-Extended",
  "CCBot",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      { userAgent: "*", allow: ["/", ...PUBLIC_EXCEPTIONS], disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: ["/", ...PUBLIC_EXCEPTIONS], disallow: PRIVATE_PATHS },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
