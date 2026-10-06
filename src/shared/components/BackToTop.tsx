"use client";

import type { RefObject } from "react";
import { ArrowUp } from "lucide-react";
import { useBackToTop } from "@shared/hooks/useBackToTop";

interface BackToTopProps {
  /**
   * Element that marks "the top of the page" — typically the gradient hero.
   * The button appears once the user scrolls past it (see useBackToTop).
   */
  targetRef: RefObject<HTMLDivElement | null>;
}

/**
 * Floating "back to top" button in the premium design language.
 *
 * - Appears after the user scrolls past the hero (measured, resize-aware)
 * - Smooth-scrolls to the top; honors prefers-reduced-motion
 * - Entrance animation on every appearance; hidden otherwise (no layout cost)
 */
export default function BackToTop({ targetRef }: BackToTopProps) {
  const { visible, scrollToTop } = useBackToTop({ targetRef });

  if (!visible) return null;

  return (
    <>
      <style>{`
        @keyframes back-to-top-enter {
          from { opacity: 0; transform: translateY(12px) scale(0.9); }
          to   { opacity: 1; transform: translateY(0) scale(1); }
        }
        .back-to-top-enter { animation: back-to-top-enter 0.3s ease both; }
        @media (prefers-reduced-motion: reduce) {
          .back-to-top-enter { animation: none !important; }
        }
      `}</style>
      <button
        onClick={scrollToTop}
        aria-label="Back to top"
        title="Back to top"
        className="back-to-top-enter fixed bottom-6 right-6 z-40 w-11 h-11 rounded-full bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg shadow-primary/30 flex items-center justify-center transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-primary/40 active:scale-95"
      >
        <ArrowUp className="w-5 h-5" />
      </button>
    </>
  );
}
