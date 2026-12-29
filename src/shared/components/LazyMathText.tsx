"use client";

import React from "react";
import dynamic from "next/dynamic";
import { dedupeInstructionContent, hasRepeatedInstructionText } from "@shared/lib/instructionText";

type Tag = "span" | "p" | "div" | "h1" | "h2" | "h3" | "h4";

interface LazyMathTextProps {
  children: string | number | null | undefined;
  className?: string;
  as?: Tag;
  id?: string;
}

const MathText = dynamic(() => import("@shared/components/MathText"), { ssr: false });

const MATH_PATTERN = /\$[^$]+\$|\\\(|\\\[/;

const LazyMathText: React.FC<LazyMathTextProps> = ({ children, className, as: Component = "span", id }) => {
  const text = String(children ?? "");
  if (!MATH_PATTERN.test(text)) {
    const display = hasRepeatedInstructionText(text)
      ? dedupeInstructionContent(text).replace(/\n+/g, " ")
      : text;
    return (
      <Component id={id} className={className}>
        {display}
      </Component>
    );
  }
  return (
    <Component id={id} className={className}>
      <MathText>{text}</MathText>
    </Component>
  );
};

export default LazyMathText;
