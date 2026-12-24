"use client";

import React, { useMemo } from "react";
import DOMPurify from "dompurify";
import { renderMathInHtml } from "@shared/components/MathText";
import { resolveQuestionMediaUrl } from "@shared/lib/questionContent";

interface RichMathContentProps {
  children: string | null | undefined;
  className?: string;
}

/**
 * Render teacher-authored rich HTML and LaTeX together.
 * MathText intentionally escapes HTML; this component is for content fields
 * whose backend contract explicitly permits rich HTML. DOMPurify is applied
 * after math conversion so untrusted markup and attributes remain inert.
 */
export default function RichMathContent({ children, className }: RichMathContentProps) {
  const html = useMemo(() => {
    const converted = renderMathInHtml(String(children ?? "")).replace(
      /(<img\\b[^>]*\\bsrc=["'])([^"']+)(["'])/gi,
      (_match, prefix: string, src: string, suffix: string) => {
        if (/^(?:https?:|data:|blob:|\\/\\/)/i.test(src)) return `${prefix}${src}${suffix}`;
        return `${prefix}${resolveQuestionMediaUrl(src) || src}${suffix}`;
      },
    );
    return DOMPurify.sanitize(converted, {
      USE_PROFILES: { html: true },
      ADD_TAGS: ["figure", "figcaption"],
      ADD_ATTR: ["colspan", "rowspan", "target", "rel", "width", "height"],
    });
  }, [children]);

  return <div className={className} dangerouslySetInnerHTML={{ __html: html }} />;
}
