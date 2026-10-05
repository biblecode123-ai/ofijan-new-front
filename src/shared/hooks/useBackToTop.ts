"use client";

import { useEffect, useState, type RefObject } from "react";

/** Fixed navbar height (h-16) — the hero starts below it. */
const NAVBAR_OFFSET = 64;

export interface UseBackToTopOptions {
  /**
   * Element that marks "the top of the page" — typically the gradient hero.
   * The button appears once the user scrolls past this element plus the
   * navbar offset. Must be mounted when the consumer renders (the caller is
   * responsible for rendering order — both pages only render BackToTop
   * alongside the hero, never during loading skeletons).
   */
  targetRef: RefObject<HTMLElement | null>;
}

/**
 * Scroll-threshold logic for the floating back-to-top button.
 *
 * - Threshold = target height + navbar offset, measured on mount and on
 *   window resize (hero height changes with viewport).
 * - Unmeasured means hidden: the threshold starts at Infinity, so a restored
 *   scroll position (back/forward navigation) can never flash the button
 *   before the first measurement lands.
 * - The scroll listener re-registers whenever the threshold changes, and its
 *   initial call re-evaluates visibility against the fresh threshold.
 */
export function useBackToTop({ targetRef }: UseBackToTopOptions) {
  const [showAfter, setShowAfter] = useState<number>(Number.POSITIVE_INFINITY);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const measure = () =>
      setShowAfter((targetRef.current?.offsetHeight ?? 0) + NAVBAR_OFFSET);
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [targetRef]);

  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > showAfter);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [showAfter]);

  const scrollToTop = () => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
  };

  return { visible, scrollToTop };
}
