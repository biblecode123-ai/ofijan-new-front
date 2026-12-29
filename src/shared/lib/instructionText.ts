/**
 * Helpers that clean repeated exam instructions for student screens.
 *
 * Old imports saved the same instruction sentence many times, and the API
 * joined every saved row into one block. These helpers keep the first clean
 * copy in the original order. They work for plain text and rich HTML.
 */

const HTML_TAG_RE = /<[a-z][\s\S]*>/i;
const BLOCK_RE = /<(p|div|li|h[1-6]|blockquote|tr)\b([^>]*)>([\s\S]*?)<\/\1>/gi;
const SENTENCE_SPLIT_RE = /(?<=[.!?])\s+(?=[A-Z0-9"'(])/;

function decodeEntities(value: string): string {
  return value
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'");
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function collapseWhitespace(value: string): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function stripHtml(value: string): string {
  return decodeEntities(
    String(value ?? "").replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, " "),
  );
}

function sentenceKey(sentence: string): string {
  return collapseWhitespace(sentence)
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s*([,.;:!?])\s*/g, "$1");
}

function splitSentences(value: string): string[] {
  const clean = collapseWhitespace(value);
  if (!clean) return [];
  return clean
    .split(SENTENCE_SPLIT_RE)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Plain text with unique sentences, one sentence per line. */
export function dedupeInstructionPlainText(text: string): string {
  const lines = String(text ?? "").replace(/\r\n?/g, "\n").split(/\n+/);
  const seen = new Set<string>();
  const out: string[] = [];

  for (const line of lines) {
    for (const sentence of splitSentences(line)) {
      const key = sentenceKey(sentence);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(sentence);
    }
  }

  return out.join("\n");
}

/**
 * HTML instructions with repeated blocks or repeated sentences removed.
 * Formatting of a block is kept when its text does not change.
 */
export function dedupeInstructionHtml(html: string): string {
  const raw = String(html ?? "").trim();
  if (!raw) return "";
  if (!HTML_TAG_RE.test(raw)) return dedupeInstructionPlainText(raw);

  const blocks: Array<{ full: string; tag: string; attrs: string; inner: string }> = [];
  BLOCK_RE.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = BLOCK_RE.exec(raw))) {
    blocks.push({ full: match[0], tag: match[1], attrs: match[2] || "", inner: match[3] || "" });
  }

  if (blocks.length === 0) {
    const plain = dedupeInstructionPlainText(stripHtml(raw));
    return plain
      ? plain.split("\n").map((line) => `<p>${escapeHtml(line)}</p>`).join("")
      : "";
  }

  const seen = new Set<string>();
  const out: string[] = [];

  for (const block of blocks) {
    const plain = collapseWhitespace(stripHtml(block.inner));
    const fresh: string[] = [];

    for (const sentence of splitSentences(plain)) {
      const key = sentenceKey(sentence);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      fresh.push(sentence);
    }

    if (fresh.length === 0) continue;

    const cleaned = fresh.join(" ");
    if (cleaned !== plain) {
      out.push(`<${block.tag}${block.attrs}>${escapeHtml(cleaned)}</${block.tag}>`);
    } else {
      out.push(block.full);
    }
  }

  return out.join("\n");
}

/** Dedupe either HTML or plain instruction text. */
export function dedupeInstructionContent(content: string): string {
  const raw = String(content ?? "").trim();
  if (!raw) return "";
  return HTML_TAG_RE.test(raw) ? dedupeInstructionHtml(raw) : dedupeInstructionPlainText(raw);
}

function extractText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) {
    return value
      .map((entry) => {
        if (typeof entry === "string") return entry;
        if (entry && typeof entry === "object") {
          const record = entry as Record<string, unknown>;
          return String(record.content ?? record.instruction ?? record.text ?? "");
        }
        return "";
      })
      .filter(Boolean)
      .join("\n");
  }
  if (value && typeof value === "object") {
    const record = value as Record<string, unknown>;
    return String(record.content ?? record.instruction ?? record.text ?? "");
  }
  return "";
}

/** True when the same sentence appears more than once in the text. */
export function hasRepeatedInstructionText(value: unknown): boolean {
  const raw = extractText(value);
  if (!raw) return false;
  const plain = HTML_TAG_RE.test(raw) ? stripHtml(raw) : raw;
  const seen = new Set<string>();
  for (const sentence of splitSentences(plain)) {
    const key = sentenceKey(sentence);
    if (!key) continue;
    if (seen.has(key)) return true;
    seen.add(key);
  }
  return false;
}

function compareKey(content: string): string {
  return collapseWhitespace(stripHtml(dedupeInstructionContent(content)))
    .toLowerCase()
    .replace(/[’‘]/g, "'");
}

/** Clean a string, array or list of instruction objects into unique entries. */
export function cleanInstructionList(value: unknown): string[] {
  const entries = Array.isArray(value) ? value : value == null ? [] : [value];
  const seen = new Set<string>();
  const out: string[] = [];

  for (const entry of entries) {
    const raw = extractText(entry).trim();
    if (!raw) continue;

    if (HTML_TAG_RE.test(raw)) {
      const cleaned = dedupeInstructionHtml(raw);
      const key = compareKey(cleaned);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(cleaned);
      continue;
    }

    for (const line of dedupeInstructionPlainText(raw).split("\n")) {
      const key = compareKey(line);
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(line);
    }
  }

  return out;
}

/**
 * Clean instructions and return safe HTML for RichMathContent. Plain text
 * keeps one sentence per line so the student can read it.
 */
export function cleanInstructionForDisplay(value: unknown): string | null {
  const lines = cleanInstructionList(value);
  if (lines.length === 0) return null;

  if (lines.some((line) => HTML_TAG_RE.test(line))) {
    return lines
      .map((line) => (HTML_TAG_RE.test(line) ? line : `<p>${escapeHtml(line)}</p>`))
      .join("\n");
  }

  return lines
    .map((line) => escapeHtml(line))
    .join("<br/>");
}
