import React from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathContentProps {
  content: string;
}

export const MathContent = ({ content }: MathContentProps) => {
  // Simple renderer - replace $...$ with KaTeX span
  const renderMath = (text: string) => {
    return text.replace(/\$(.*?)\$/g, (match, formula) => {
      try {
        return katex.renderToString(formula, { throwOnError: false });
      } catch (e) {
        return match;
      }
    });
  };

  return (
    <div dangerouslySetInnerHTML={{ __html: renderMath(content) }} />
  );
};
