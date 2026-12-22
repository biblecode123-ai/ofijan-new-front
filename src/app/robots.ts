import type { MetadataRoute } from "next";
import { SITE_URL } from "@shared/lib/seo";

// Private or per-user areas. /student/universities is public (guests can browse
// it from the navbar), so it is allowed explicitly; the longer rule wins.
// Public account utility routes remain crawlable so search engines can read their noindex headers.
const PRIVATE_PATHS = [
  "/api/",
  "/student/",
  "/admin/",
  "/auth/",
  "/practice/",
  "/onboarding/",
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
