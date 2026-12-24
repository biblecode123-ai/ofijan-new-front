"use client";

import React, { useMemo } from "react";
import DOMPurify from "dompurify";
import { renderMathInHtml } from "@shared/components/MathText";

interface RichMathContentProps {
  children?: string | null;
  className?: string;
}

/** Safely render teacher-authored HTML, tables, images and math. */
export default function RichMathContent({ children, className }: RichMathContentProps) {
  const safeHtml = useMemo(() => {
    const source = renderMathInHtml(String(children ?? ""));
    return DOMPurify.sanitize(source, {
      USE_PROFILES: { html: true },
      ADD_ATTR: ["target", "rel", "colspan", "rowspan", "width", "height"],
    });
  }, [children]);

  return <div className={className} dangerouslySetInnerHTML={{ __html: safeHtml }} />;
}
