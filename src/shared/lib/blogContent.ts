/**
 * Pure helpers for blog posts: reading the backend's response shapes and
 * turning a post's HTML into safe markup or plain text.
 *
 * No React, no DOM and no browser globals, so the same code runs on the
 * server (where DOMPurify has no DOM and returns its input unchanged) and in
 * the browser, and can be unit tested with `node --test`.
 */

export interface BlogPostLike {
  id: number | string;
  title: string;
  slug?: string | null;
  content?: string | null;
  excerpt?: string | null;
  created_at?: string | null;
  author?: unknown;
  image?: string | null;
  media?: { media_url?: string | null; url?: string | null }[] | null;
  [key: string]: unknown;
}

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function isPost(value: unknown): value is BlogPostLike {
  return (
    isRecord(value) &&
    value.id != null &&
    typeof value.title === "string" &&
    value.title.trim().length > 0
  );
}

/**
 * The post inside a GET /posts/{slug} response. The backend has answered
 * `{ data: { post } }`, `{ post }`, `{ data: post }` and a bare post; null when
 * none of them holds a post.
 */
export function extractPost(json: unknown): BlogPostLike | null {
  if (!isRecord(json)) return null;
  const data = json.data;
  const candidates = [isRecord(data) ? data.post : undefined, json.post, data, json];
  for (const candidate of candidates) {
    if (isPost(candidate)) return candidate;
  }
  return null;
}

export interface PostListPage {
  posts: BlogPostLike[];
  hasMore: boolean;
}

/**
 * The posts of a GET /posts?page=N response (a Laravel paginator, or a bare
 * list). hasMore comes from the paginator when it is there, otherwise from a
 * full page of 10, which is what the listing page assumed before.
 */
export function extractPostList(json: unknown): PostListPage {
  let list: unknown[] = [];
  let pager: Json | null = null;
  if (Array.isArray(json)) {
    list = json;
  } else if (isRecord(json)) {
    const data = json.data;
    if (isRecord(data) && Array.isArray(data.data)) {
      list = data.data;
      pager = data;
    } else if (Array.isArray(data)) {
      list = data;
      pager = isRecord(json.meta) ? (json.meta as Json) : json;
    } else if (Array.isArray(json.posts)) {
      list = json.posts;
    }
  }
  const posts = list.filter(isPost);
  const current = Number(pager?.current_page);
  const last = Number(pager?.last_page);
  const hasMore =
    Number.isFinite(current) && Number.isFinite(last) && last > 0 ? current < last : posts.length >= 10;
  return { posts, hasMore };
}

/** The author's display name; the backend sends either a string or a user object. */
export function postAuthorName(post: { author?: unknown }, fallback = "Ofijan Team"): string {
  const author = post.author;
  if (typeof author === "string" && author.trim()) return author.trim();
  if (isRecord(author) && typeof author.name === "string" && author.name.trim()) return author.name.trim();
  return fallback;
}

/** The post's cover image, if it has one. */
export function postImageUrl(post: BlogPostLike): string | null {
  if (typeof post.image === "string" && post.image.trim()) return post.image.trim();
  const first = Array.isArray(post.media) ? post.media[0] : null;
  const url = first?.media_url || first?.url;
  return typeof url === "string" && url.trim() ? url.trim() : null;
}

/* ─── HTML ──────────────────────────────────────────────────────────────── */

const NAMED_ENTITIES: Record<string, string> = {
  amp: "&",
  lt: "<",
  gt: ">",
  quot: '"',
  apos: "'",
  nbsp: " ",
  ndash: "–",
  mdash: "—",
  hellip: "…",
  rsquo: "’",
  lsquo: "‘",
  rdquo: "”",
  ldquo: "“",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#\d{1,7}|[a-z]{2,8});/gi, (match, body: string) => {
    if (body[0] === "#") {
      const code = body[1] === "x" || body[1] === "X" ? parseInt(body.slice(2), 16) : parseInt(body.slice(1), 10);
      return Number.isFinite(code) && code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : match;
    }
    return NAMED_ENTITIES[body.toLowerCase()] ?? match;
  });
}

/** Elements whose whole content is dropped, not just the tags. */
const DROP_WITH_CONTENT = new Set([
  "script", "style", "iframe", "object", "embed", "noscript", "template",
  "textarea", "title", "svg", "math", "select", "head", "frameset", "xmp", "plaintext",
]);

/** Same allow-list as the app-wide DOMPurify config (src/shared/lib/sanitize.ts). */
const ALLOWED_TAGS = new Set([
  "p", "br", "hr",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "strong", "b", "em", "i", "u", "s",
  "ul", "ol", "li",
  "code", "pre",
  "a", "img",
  "blockquote",
  "span", "div",
  "table", "thead", "tbody", "tfoot", "tr", "th", "td",
]);

const VOID_TAGS = new Set(["br", "hr", "img"]);

const TAG_RE = /<(\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"|'[^']*')*)>/y;
const ATTR_RE = /([^\s"'<>/=]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;

function escapeText(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function escapeAttr(text: string): string {
  return escapeText(text).replace(/"/g, "&quot;");
}

/** A URL that can't run script: http(s), mailto, tel, or a relative link. */
function safeUrl(raw: string, allowNonHttp: boolean): string | null {
  const value = decodeEntities(raw).replace(/[\u0000- \u007f-\u009f]/g, "");
  if (!value) return null;
  const scheme = /^([a-z][a-z0-9+.-]*):/i.exec(value);
  if (!scheme) return value;
  const name = scheme[1].toLowerCase();
  if (name === "http" || name === "https") return value;
  if (allowNonHttp && (name === "mailto" || name === "tel")) return value;
  return null;
}

function cleanAttributes(tag: string, rawAttrs: string): string {
  const out: string[] = [];
  let target: string | null = null;
  ATTR_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = ATTR_RE.exec(rawAttrs))) {
    const name = m[1].toLowerCase();
    const value = m[2] ?? m[3] ?? m[4] ?? "";
    if (name === "class" || name === "title" || (tag === "img" && name === "alt")) {
      out.push(`${name}="${escapeAttr(decodeEntities(value))}"`);
    } else if (tag === "a" && name === "href") {
      const url = safeUrl(value, true);
      if (url) out.push(`href="${escapeAttr(url)}"`);
    } else if (tag === "img" && name === "src") {
      const url = safeUrl(value, false);
      if (url) out.push(`src="${escapeAttr(url)}"`);
    } else if (tag === "a" && name === "target") {
      target = decodeEntities(value).trim() === "_blank" ? "_blank" : null;
    }
  }
  if (tag === "a" && target) out.push('target="_blank"', 'rel="noopener noreferrer"');
  return out.length ? ` ${out.join(" ")}` : "";
}

/**
 * Sanitize a blog post's HTML with an allow-list, the same tags DOMPurify is
 * configured with elsewhere. Every tag is rebuilt from what was parsed (no
 * raw markup passes through), text is escaped, unknown elements are dropped
 * (script/style/iframe with their content), and tags are balanced so a
 * broken post can't swallow the rest of the page. Gives the same string on
 * the server and in the browser, so hydration matches.
 */
export function sanitizeArticleHtml(html: string | null | undefined): string {
  if (!html) return "";
  const src = String(html);
  const out: string[] = [];
  const open: string[] = [];
  let text = "";
  let i = 0;

  const flushText = () => {
    if (text) out.push(escapeText(decodeEntities(text)));
    text = "";
  };

  while (i < src.length) {
    const lt = src.indexOf("<", i);
    if (lt === -1) {
      text += src.slice(i);
      break;
    }
    text += src.slice(i, lt);
    i = lt;

    if (src.startsWith("<!--", i)) {
      const end = src.indexOf("-->", i + 4);
      i = end === -1 ? src.length : end + 3;
      continue;
    }
    if (src[i + 1] === "!" || src[i + 1] === "?") {
      const end = src.indexOf(">", i);
      i = end === -1 ? src.length : end + 1;
      continue;
    }

    TAG_RE.lastIndex = i;
    const m = TAG_RE.exec(src);
    if (!m) {
      text += "<";
      i += 1;
      continue;
    }
    i = TAG_RE.lastIndex;
    flushText();

    const closing = m[1] === "/";
    const tag = m[2].toLowerCase();

    if (!closing && DROP_WITH_CONTENT.has(tag)) {
      const endRe = new RegExp(`</${tag}\\s*>`, "ig");
      endRe.lastIndex = i;
      const end = endRe.exec(src);
      i = end ? endRe.lastIndex : src.length;
      continue;
    }
    if (!ALLOWED_TAGS.has(tag)) continue;

    if (closing) {
      const at = open.lastIndexOf(tag);
      if (at === -1) continue;
      while (open.length > at) out.push(`</${open.pop()}>`);
      continue;
    }

    out.push(`<${tag}${cleanAttributes(tag, m[3])}>`);
    if (!VOID_TAGS.has(tag)) open.push(tag);
  }

  flushText();
  while (open.length) out.push(`</${open.pop()}>`);
  return out.join("");
}

/** A post's HTML (or text) as one line of plain text. */
export function htmlToPlainText(html: string | null | undefined): string {
  if (!html) return "";
  let src = String(html).replace(/<!--[\s\S]*?(-->|$)/g, " ");
  for (const tag of DROP_WITH_CONTENT) {
    src = src.replace(new RegExp(`<${tag}\\b[\\s\\S]*?(</${tag}\\s*>|$)`, "gi"), " ");
  }
  return decodeEntities(src.replace(/<[^>]*>/g, " ")).replace(/\s+/g, " ").trim();
}

/** Plain-text summary for cards and meta descriptions, cut at a word boundary. */
export function postSummary(post: { excerpt?: string | null; content?: string | null }, max = 160): string {
  const text = htmlToPlainText(post.excerpt) || htmlToPlainText(post.content);
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const space = cut.lastIndexOf(" ");
  return `${(space > max * 0.6 ? cut.slice(0, space) : cut).replace(/[\s,.;:–—-]+$/, "")}…`;
}

/**
 * A post trimmed for the listing page: the full article body is replaced by
 * the start of its plain text (all a card shows), so the page doesn't send
 * every article's HTML to the browser.
 */
export function toPostListItem<T extends BlogPostLike>(post: T, maxChars = 300): T {
  if (post.excerpt && String(post.excerpt).trim()) return { ...post, content: "" };
  return { ...post, content: htmlToPlainText(post.content).slice(0, maxChars) };
}

/**
 * Whether /blog has anything to show search engines. "empty" when the backend
 * answered and there are no posts (including a 404: the API has no posts
 * endpoint today), "unreachable" on a timeout or network error, so an outage
 * never takes a real blog out of search.
 */
export type BlogListingState = "has-posts" | "empty" | "unreachable";

export function blogListingState(
  res: { status: number; json: unknown } | null,
  postCount: number,
): BlogListingState {
  if (!res) return "unreachable";
  if (res.status >= 500) return "unreachable";
  return postCount > 0 ? "has-posts" : "empty";
}
