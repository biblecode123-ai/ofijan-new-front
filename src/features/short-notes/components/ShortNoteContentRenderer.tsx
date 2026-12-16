"use client";

import React, { useEffect, useMemo, useState } from "react";
import { sanitizeHtml } from "@shared/lib/sanitize";

interface ShortNoteContentRendererProps {
  content: string;
  className?: string;
}

type TexRenderer = (math: string, displayMode: boolean) => string;

/** LaTeX block $$...$$ or inline $...$, the same patterns renderWithMath replaces. */
const MATH_PATTERN = /\$\$[\s\S]+?\$\$|\$[^$\n]+?\$/;

/** KaTeX once loaded, shared by every note rendered after it. */
let loadedTex: TexRenderer | null = null;

/**
 * Render inline math if present safely using KaTeX. Until KaTeX has loaded
 * (tex is null) the TeX source is left as written.
 */
function renderWithMath(text: string, tex: TexRenderer | null): string {
  if (!text) return "";
  if (!tex) return text;
  // Check for LaTeX block $$...$$ or inline $...$
  return text
    .replace(/\$\$([\s\S]+?)\$\$/g, (_, math) => {
      try {
        return `<div class="my-4 overflow-x-auto py-2 text-center">${tex(math.trim(), true)}</div>`;
      } catch {
        return `<code>${math}</code>`;
      }
    })
    .replace(/\$([^\$\n]+?)\$/g, (_, math) => {
      try {
        return tex(math.trim(), false);
      } catch {
        return `<code>${math}</code>`;
      }
    });
}

/** Format plain text / markdown lines into educational HTML */
function formatEducationalContent(raw: string, tex: TexRenderer | null): string {
  if (!raw) return "";

  // If content already contains rich HTML tags, we enhance callouts and sanitize
  const isHtml = /<\/?[a-z][\s\S]*>/i.test(raw);

  if (isHtml) {
    const withMath = renderWithMath(raw, tex);
    return sanitizeHtml(withMath);
  }

  // Parse lines of structured educational text / markdown
  const lines = raw.split(/\r\n|\r|\n/);
  const htmlParts: string[] = [];
  let inList = false;
  let inOrderedList = false;
  let inTable = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();

    if (!line) {
      if (inList) {
        htmlParts.push("</ul>");
        inList = false;
      }
      if (inOrderedList) {
        htmlParts.push("</ol>");
        inOrderedList = false;
      }
      if (inTable) {
        htmlParts.push("</tbody></table></div>");
        inTable = false;
      }
      continue;
    }

    // Table rows: | Col 1 | Col 2 |
    if (line.startsWith("|") && line.endsWith("|")) {
      const cells = line.split("|").slice(1, -1).map((c) => c.trim());
      // Skip separator row |---|---|
      if (cells.every((c) => /^[-:]+$/.test(c))) {
        continue;
      }

      if (!inTable) {
        inTable = true;
        htmlParts.push('<div class="overflow-x-auto my-6 rounded-xl border border-gray-200 shadow-sm"><table class="w-full text-left text-sm text-gray-700">');
        htmlParts.push('<thead class="bg-[#594fb6]/10 text-[#594fb6] font-bold"><tr>');
        cells.forEach((cell) => {
          htmlParts.push(`<th class="px-4 py-3 border-b border-gray-200">${renderWithMath(cell, tex)}</th>`);
        });
        htmlParts.push("</tr></thead><tbody class=\"divide-y divide-gray-100 bg-white\">");
        continue;
      }

      htmlParts.push('<tr class="hover:bg-gray-50/80 transition-colors">');
      cells.forEach((cell) => {
        htmlParts.push(`<td class="px-4 py-3">${renderWithMath(cell, tex)}</td>`);
      });
      htmlParts.push("</tr>");
      continue;
    } else if (inTable) {
      htmlParts.push("</tbody></table></div>");
      inTable = false;
    }

    // Callout boxes: Remember:, Note:, Important:, Example:, Definition:, Key Points:
    const lower = line.toLowerCase();
    const isRemember = lower.startsWith("remember:") || lower.startsWith("note:") || lower.startsWith("> [!note]") || lower.startsWith("> note:");
    const isImportant = lower.startsWith("important:") || lower.startsWith("warning:") || lower.startsWith("> [!important]") || lower.startsWith("> [!warning]");
    const isExample = lower.startsWith("example:") || lower.startsWith("e.g.:") || lower.startsWith("for example:");
    const isDefinition = lower.startsWith("definition:") || lower.startsWith("defined as:");
    const isKeyPoints = lower.startsWith("key points:") || lower.startsWith("takeaways:") || lower.startsWith("summary:");

    if (isRemember || isImportant || isExample || isDefinition || isKeyPoints) {
      if (inList) { htmlParts.push("</ul>"); inList = false; }
      if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }

      let title = "Note";
      let borderClass = "border-l-4 border-[#594fb6] bg-[#594fb6]/[0.05] text-gray-800";
      let badgeClass = "bg-[#594fb6]/20 text-[#594fb6]";

      if (isRemember) {
        title = "Remember";
        borderClass = "border-l-4 border-amber-500 bg-amber-50/70 text-amber-950";
        badgeClass = "bg-amber-100 text-amber-800";
      } else if (isImportant) {
        title = "Important";
        borderClass = "border-l-4 border-rose-500 bg-rose-50/70 text-rose-950";
        badgeClass = "bg-rose-100 text-rose-800";
      } else if (isExample) {
        title = "Example";
        borderClass = "border-l-4 border-emerald-500 bg-emerald-50/70 text-emerald-950";
        badgeClass = "bg-emerald-100 text-emerald-800";
      } else if (isDefinition) {
        title = "Definition";
        borderClass = "border-l-4 border-indigo-500 bg-indigo-50/70 text-indigo-950";
        badgeClass = "bg-indigo-100 text-indigo-800";
      } else if (isKeyPoints) {
        title = "Key Points";
        borderClass = "border-l-4 border-purple-600 bg-purple-50/70 text-purple-950";
        badgeClass = "bg-purple-100 text-purple-800";
      }

      const bodyText = line.substring(line.indexOf(":") + 1).trim() || line;

      htmlParts.push(
        `<div class="my-5 rounded-r-xl p-4.5 ${borderClass} shadow-xs">
          <div class="flex items-center gap-2 font-bold text-xs uppercase tracking-wider mb-1.5 ${badgeClass} inline-flex px-2 py-0.5 rounded-md">
            ${title}
          </div>
          <div class="text-sm font-medium leading-relaxed">${renderWithMath(bodyText, tex)}</div>
        </div>`
      );
      continue;
    }

    // Headings: ### H3, ## H2, # H1
    if (line.startsWith("### ")) {
      if (inList) { htmlParts.push("</ul>"); inList = false; }
      if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }
      htmlParts.push(`<h4 class="text-lg font-bold text-gray-900 mt-6 mb-2 tracking-tight">${renderWithMath(line.substring(4), tex)}</h4>`);
      continue;
    }
    if (line.startsWith("## ")) {
      if (inList) { htmlParts.push("</ul>"); inList = false; }
      if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }
      htmlParts.push(`<h3 class="text-xl font-bold text-gray-900 mt-8 mb-3 tracking-tight border-b border-gray-100 pb-1.5">${renderWithMath(line.substring(3), tex)}</h3>`);
      continue;
    }
    if (line.startsWith("# ")) {
      if (inList) { htmlParts.push("</ul>"); inList = false; }
      if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }
      htmlParts.push(`<h2 class="text-2xl font-bold text-gray-900 mt-8 mb-4 tracking-tight">${renderWithMath(line.substring(2), tex)}</h2>`);
      continue;
    }

    // Numbered List: 1. item
    const orderedMatch = line.match(/^(\d+)[.)]\s+(.*)$/);
    if (orderedMatch) {
      if (inList) { htmlParts.push("</ul>"); inList = false; }
      if (!inOrderedList) {
        htmlParts.push('<ol class="my-3 space-y-2 list-decimal list-inside text-gray-700 pl-2">');
        inOrderedList = true;
      }
      htmlParts.push(`<li class="leading-relaxed"><span class="text-gray-800">${renderWithMath(orderedMatch[2], tex)}</span></li>`);
      continue;
    }

    // Bullet List: - item or * item or • item
    const bulletMatch = line.match(/^[-*•·●]\s+(.*)$/);
    if (bulletMatch) {
      if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }
      if (!inList) {
        htmlParts.push('<ul class="my-3 space-y-2 text-gray-700 pl-2">');
        inList = true;
      }
      htmlParts.push(`
        <li class="flex items-start gap-2.5 leading-relaxed">
          <span class="inline-block w-1.5 h-1.5 rounded-full bg-[#594fb6] mt-2 shrink-0"></span>
          <span class="flex-1 text-gray-800">${renderWithMath(bulletMatch[1], tex)}</span>
        </li>
      `);
      continue;
    }

    // Normal Paragraph
    if (inList) { htmlParts.push("</ul>"); inList = false; }
    if (inOrderedList) { htmlParts.push("</ol>"); inOrderedList = false; }

    // Bold formatting: **text** -> <strong>text</strong>
    let pContent = line.replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-gray-900">$1</strong>');
    pContent = pContent.replace(/\*(.*?)\*/g, '<em class="italic">$1</em>');
    htmlParts.push(`<p class="my-3.5 leading-relaxed text-gray-700 text-[15px] sm:text-base">${renderWithMath(pContent, tex)}</p>`);
  }

  if (inList) htmlParts.push("</ul>");
  if (inOrderedList) htmlParts.push("</ol>");
  if (inTable) htmlParts.push("</tbody></table></div>");

  return sanitizeHtml(htmlParts.join("\n"));
}

export default function ShortNoteContentRenderer({
  content,
  className = "",
}: ShortNoteContentRendererProps) {
  // KaTeX is loaded on demand, only once a note with math is shown.
  const hasMath = useMemo(() => MATH_PATTERN.test(content || ""), [content]);
  const [tex, setTex] = useState<TexRenderer | null>(() => loadedTex);
  useEffect(() => {
    if (!hasMath || tex) return;
    let cancelled = false;
    import("../lib/katexMath")
      .then((mod) => {
        loadedTex = mod.renderTex;
        if (!cancelled) setTex(() => mod.renderTex);
      })
      .catch(() => {
        // Without KaTeX the TeX source stays readable as text.
      });
    return () => {
      cancelled = true;
    };
  }, [hasMath, tex]);

  const renderedHtml = useMemo(
    () => formatEducationalContent(content, hasMath ? tex : null),
    [content, hasMath, tex],
  );

  if (!content) {
    return (
      <div className="py-12 text-center text-gray-500">
        <p className="text-sm">No text content available for this note.</p>
      </div>
    );
  }

  return (
    <article
      className={`short-note-body prose prose-slate max-w-none prose-headings:font-bold prose-headings:text-gray-900 prose-p:text-gray-700 prose-a:text-[#594fb6] prose-a:font-semibold prose-strong:text-gray-900 prose-table:w-full ${className}`}
      dangerouslySetInnerHTML={{ __html: renderedHtml }}
    />
  );
}
