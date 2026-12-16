/**
 * Centralized HTML sanitization — the ONE sanitizer used by every
 * `dangerouslySetInnerHTML` render site in the app.
 *
 * DOMPurify is a battle-tested, standards-grade HTML5 sanitizer with an
 * allow-list model: everything not explicitly permitted is stripped.
 */
import DOMPurify from "dompurify";

/** Allowed tag / attribute configuration for app-rendered content. */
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
    "table", "thead", "tbody", "tfoot", "tr", "th", "td",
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
