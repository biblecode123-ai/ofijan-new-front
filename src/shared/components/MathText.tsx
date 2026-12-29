"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { dedupeInstructionContent, hasRepeatedInstructionText } from "@shared/lib/instructionText";

/**
 * Renders text that may contain LaTeX math delimiters into formatted math.
 *
 * Supported delimiters (matching what the CMS encoders store):
 *   $$...$$   -> display (block) math
 *   \\[...\\]   -> display (block) math
 *   $...$     -> inline math
 *   \\(...\\)   -> inline math
 *
 * Everything outside math delimiters is HTML-escaped, so content stays inert;
 * math segments are rendered by KaTeX with throwOnError:false so a malformed
 * expression degrades to visible red text instead of breaking the page.
 */

interface Delimiter {
  start: string;
  end: string;
  display: boolean;
}

const DELIMITERS: Delimiter[] = [
  { start: "$$", end: "$$", display: true },
  { start: "\\[", end: "\\]", display: true },
  { start: "\\(", end: "\\)", display: false },
  { start: "$", end: "$", display: false },
];

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderLatex(latex: string, display: boolean, fallback: string): string {
  try {
    return katex.renderToString(latex, {
      displayMode: display,
      throwOnError: false,
      output: "html",
    });
  } catch {
    return escapeHtml(fallback);
  }
}

/** Convert `$...$` / `$$...$$` / `\\(...\\)` / `\\[...\\]` in plain text to KaTeX HTML. */
export function renderMathText(text: string): string {
  if (!text) return "";
  let out = "";
  let i = 0;
  const n = text.length;

  outer: while (i < n) {
    for (const d of DELIMITERS) {
      if (text.startsWith(d.start, i)) {
        const end = text.indexOf(d.end, i + d.start.length);
        if (end !== -1) {
          const latex = text.slice(i + d.start.length, end);
          const raw = text.slice(i, end + d.end.length);
          const rendered = renderLatex(latex.trim(), d.display, raw);
          out += d.display ? `<span class="math-block">${rendered}</span>` : rendered;
          i = end + d.end.length;
          continue outer;
        }
      }
    }
    out += escapeHtml(text[i]);
    i += 1;
  }
  return out;
}

/** Split an HTML fragment into tags and text; math-render only text nodes. */
function splitTags(html: string): string[] {
  // Match actual HTML tags only; a mathematical comparison such as "x < 5"
  // is text and must still be escaped/rendered as text, not mistaken for a tag.
  return html.split(/(<\/?[a-z][a-z0-9:-]*(?:\s[^>]*)?>)/gi);
}

/**
 * Math-render the text nodes of an already-generated HTML fragment
 * (tags pass through untouched). Use for markdown→HTML pipelines.
 */
export function renderMathInHtml(html: string): string {
  if (!html) return "";
  return splitTags(html)
    .map((part) => (part.startsWith("<") && part.endsWith(">") ? part : renderMathText(part)))
    .join("");
}

interface MathTextProps {
  children: string | null | undefined;
  className?: string;
  as?: "span" | "p" | "div" | "h1" | "h2" | "h3" | "h4";
  id?: string;
}

const MathText: React.FC<MathTextProps> = ({ children, className, as: Tag = "span", id }) => {
  const html = useMemo(() => {
    const raw = String(children ?? "");
    if (!hasRepeatedInstructionText(raw)) return renderMathText(raw);
    const cleaned = dedupeInstructionContent(raw).replace(/\n+/g, " ");
    return renderMathText(cleaned);
  }, [children]);
  return <Tag id={id} className={className} dangerouslySetInnerHTML={{ __html: html }} />;
};

export default MathText;
