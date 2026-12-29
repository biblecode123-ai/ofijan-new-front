"use client";

import React, { useMemo } from "react";
import katex from "katex";
import "katex/dist/katex.min.css";
import { dedupeInstructionContent, hasRepeatedInstructionText } from "@shared/lib/instructionText";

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
