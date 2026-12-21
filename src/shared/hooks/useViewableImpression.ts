"use client";

import { useEffect, useRef, type RefObject } from "react";

import { initialViewability, nextViewability, type ViewabilityEvent, type ViewabilityState } from "../lib/ads/viewability";

/**
 * Calls `onViewable` once when the element behind `ref` has been at least
 * half on screen, in a visible tab, for one continuous second. `itemKey`
 * names the served item: a new key starts a fresh count (and may fire
 * again); null or `enabled: false` turns the observer off.
 *
 * Without IntersectionObserver nothing fires: counting an impression we
 * can't verify would overstate delivery.
 */
export function useViewableImpression(
  ref: RefObject<Element | null>,
  itemKey: string | null,
  onViewable: () => void,
  enabled = true,
): void {
  const callback = useRef(onViewable);
  useEffect(() => {
    callback.current = onViewable;
  });

  useEffect(() => {
    const el = ref.current;
    if (!enabled || !itemKey || !el) return;
    if (typeof window === "undefined" || typeof IntersectionObserver === "undefined") return;

    let state: ViewabilityState = initialViewability(document.visibilityState !== "hidden");
    let timer: ReturnType<typeof setTimeout> | null = null;
    let done = false;

    const clearTimer = () => {
      if (timer !== null) {
        clearTimeout(timer);
        timer = null;
      }
    };

    const dispatch = (event: ViewabilityEvent) => {
      if (done) return;
      const result = nextViewability(state, event);
      state = result.state;
      clearTimer();
      if (result.fire) {
        done = true;
        cleanup();
        callback.current();
        return;
      }
      if (result.checkInMs !== null) {
        // A small margin so the tick lands after the full second.
        timer = setTimeout(() => dispatch({ type: "tick", now: performance.now() }), result.checkInMs + 20);
      }
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        dispatch({ type: "ratio", ratio: entry.isIntersecting ? entry.intersectionRatio : 0, now: performance.now() });
      },
      { threshold: [0, 0.25, 0.5, 0.75, 1] },
    );

    const onVisibility = () => dispatch({ type: "page", visible: document.visibilityState !== "hidden", now: performance.now() });

    function cleanup() {
      clearTimer();
      observer.disconnect();
      document.removeEventListener("visibilitychange", onVisibility);
    }

    observer.observe(el);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      done = true;
      cleanup();
    };
  }, [ref, itemKey, enabled]);
}
