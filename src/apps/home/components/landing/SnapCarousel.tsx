"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

/**
 * A row that scrolls by swipe, keyboard or its two buttons. It never moves on
 * its own, and every slide is in the server HTML, so it works without JavaScript.
 */
export default function SnapCarousel({
  label,
  className = "",
  children,
}: {
  label: string;
  className?: string;
  children: ReactNode;
}) {
  const track = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEnds({ start: el.scrollLeft < 8, end: el.scrollLeft + el.clientWidth > el.scrollWidth - 8 });
    update();
    el.addEventListener("scroll", update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      observer.disconnect();
    };
  }, []);

  const move = (direction: 1 | -1) => {
    const el = track.current;
    const slide = el?.firstElementChild as HTMLElement | null;
    if (!el || !slide) return;
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: direction * (slide.offsetWidth + 20), behavior: smooth ? "smooth" : "auto" });
  };

  const button =
    "flex h-12 w-12 items-center justify-center rounded-full bg-mist text-primary ring-1 ring-line hover:ring-2 hover:ring-primary focus-visible:outline-3 focus-visible:outline-gold aria-disabled:opacity-40";

  return (
    <div role="region" aria-label={label} className={className}>
      <ul
        ref={track}
        className="-mx-4 flex snap-x snap-mandatory scroll-px-4 gap-5 overflow-x-auto px-4 py-1 [scrollbar-width:none] sm:-mx-6 sm:scroll-px-6 sm:px-6 lg:mx-0 lg:scroll-px-1 lg:px-1 [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </ul>
      <div className="mt-5 flex gap-3">
        <button type="button" aria-label="Previous question" aria-disabled={ends.start} onClick={() => move(-1)} className={button}>
          <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        </button>
        <button type="button" aria-label="Next question" aria-disabled={ends.end} onClick={() => move(1)} className={button}>
          <ChevronRight aria-hidden="true" className="h-6 w-6" />
        </button>
      </div>
    </div>
  );
}
