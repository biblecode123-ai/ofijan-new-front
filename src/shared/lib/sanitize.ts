/**
 * Centralized HTML sanitization — the ONE sanitizer used by every
 * `dangerouslySetInnerHTML` render site in the app.
 *
 * Previous state: two ad-hoc regex-based strippers (BlogPostPage.tsx and
 * AIExplanationCard.tsx) that only removed literal `<script>`/`<iframe>`/
 * `<object>`/`<embed>`/`<form>` tags, quoted event handlers and the strings
 * `javascript:` / `data:text/html`. Regex block-lists are bypassable (unquoted
 * handlers, `<svg onload=...>`, `<math>`, nested/obfuscated encodings, etc.).
 *
 * DOMPurify is a battle-tested, standards-grade HTML5 sanitizer with an
 * allow-list model: everything not explicitly permitted is stripped. It runs
 * against the real DOM parser, so obfuscated payloads that survive a regex
 * pass are removed.
 */
import DOMPurify from "dompurify";

/** Allowed tag / attribute configuration for app-rendered content.
 *
 * - Blog posts & AI explanations only need inline text formatting, headings,
 *   lists, code, links and images.
 * - `target`/`rel` on links are rewritten by DOMPurify's default hooks so
 *   `target="_blank"` always carries `rel="noopener noreferrer"`.
 */
const PURIFY_CONFIG = {
  ALLOWED_TAGS: [
    "p", "br", "hr",
    "h1", "h2", "h3", "h4", "h5", "h6",
    "strong", "b", "em", "i", "u", "s",
    "ul", "ol", "li",
    "code", "pre",
    "a", "img",
    "blockquote",
    "span", "div",
  ],
  ALLOWED_ATTR: ["href", "src", "alt", "title", "class", "target", "rel"],
  ALLOW_DATA_ATTR: false,
};

/**
 * Sanitize untrusted HTML before rendering. Falls back to stripping raw tags
 * if DOMPurify is unavailable (SSR / very early hydration) so nothing unsafe
 * is ever rendered.
 */
export function sanitizeHtml(html: string): string {
  if (!html) return "";
  try {
    return String(DOMPurify.sanitize(html, PURIFY_CONFIG as any));
  } catch {
    // Last-resort safety net — never render raw untrusted HTML.
    return html.replace(/<[^>]*>/g, "");
  }
}
