"use client";

import { useEffect, useRef } from "react";

/**
 * Counts up to a real total the first time it is scrolled into view. A small
 * version of CountUp from React Bits (https://reactbits.dev, see LICENSE.md),
 * without its animation library so the page stays light.
 *
 * The final number is in the server HTML, for search engines, screen readers
 * and anyone who asks for less motion.
 */
export default function CountUp({ to, duration = 1200, className }: { to: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const final = to.toLocaleString("en-US");

  useEffect(() => {
    const node = ref.current;
    if (!node || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Already on screen: changing a number someone is reading is a distraction.
    if (node.getBoundingClientRect().top < window.innerHeight) return;

    let frame = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      const start = performance.now();
      const tick = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        node.textContent = Math.round(to * (1 - (1 - t) ** 3)).toLocaleString("en-US");
        if (t < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    });
    observer.observe(node);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
      node.textContent = final;
    };
  }, [to, duration, final]);

  return (
    <span ref={ref} className={`tabular-nums ${className ?? ""}`}>
      {final}
    </span>
  );
}
