"use client";

import React from 'react';
import dynamic from 'next/dynamic';

type Tag = 'span' | 'p' | 'div' | 'h1' | 'h2' | 'h3' | 'h4';

interface LazyMathTextProps {
  children: string | number | null | undefined;
  className?: string;
  as?: Tag;
  id?: string;
}

// KaTeX (+ its CSS) is only downloaded when a question actually contains math.
const MathText = dynamic(() => import('@shared/components/MathText'), { ssr: false });

/** `$…$`, `$$…$$`, `\(…\)` or `\[…\]` — the delimiters MathText renders. */
const MATH_PATTERN = /\$[^$]+\$|\\\(|\\\[/;

/**
 * Plain text, or KaTeX-rendered math when the text has math delimiters.
 * Plain-text questions never load KaTeX at all.
 */
const LazyMathText: React.FC<LazyMathTextProps> = ({ children, className, as: Component = 'span', id }) => {
  const text = String(children ?? '');
  if (!MATH_PATTERN.test(text)) {
    return <Component id={id} className={className}>{text}</Component>;
  }
  return (
    <Component id={id} className={className}>
      <MathText>{text}</MathText>
    </Component>
  );
};

export default LazyMathText;
