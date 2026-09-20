// Unit tests for useBackToTop — run by `npm test` (node --test).
//
// Exercises the real scroll/resize listener wiring against a fake window:
// threshold measurement (hero height + navbar offset), the exclusive
// threshold boundary, resize re-measurement, restored-scroll behavior,
// reduced-motion scrollTo, and listener cleanup on unmount.
//
// Sequencing note: `commit()` mirrors React's guaranteed order — render, run
// effects, re-render with any state the effects set, re-run changed effects.
// The scroll listener only becomes authoritative after the measure effect's
// setState has propagated (same as real React, where this settles before any
// user scroll event can fire).

import { test } from "node:test";
import assert from "node:assert/strict";
import { register } from "node:module";

if (!(globalThis as any).__ofijanHookTestLoader) {
  register("./__tests__/aliasHooks.mjs", import.meta.url);
  (globalThis as any).__ofijanHookTestLoader = true;
}

const { harness } = await import("./__tests__/reactHarness.mjs");
const { useBackToTop } = await import("./useBackToTop.ts");

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";

function createFakeWindow() {
  const listeners = new Map<string, Set<() => void>>();
  const win = {
    scrollY: 0,
    scrollToCalls: [] as any[],
    matchMediaResults: {} as Record<string, boolean>,
    addEventListener(type: string, fn: () => void) {
      if (!listeners.has(type)) listeners.set(type, new Set());
      listeners.get(type)!.add(fn);
    },
    removeEventListener(type: string, fn: () => void) {
      listeners.get(type)?.delete(fn);
    },
    matchMedia(query: string) {
      return { matches: win.matchMediaResults[query] ?? false };
    },
    scrollTo(options: any) {
      win.scrollToCalls.push(options);
    },
    fire(type: string) {
      listeners.get(type)?.forEach((fn) => fn());
    },
    listenerCount(type: string) {
      return listeners.get(type)?.size ?? 0;
    },
  };
  return win;
}

function setup(fakeWindow: ReturnType<typeof createFakeWindow>) {
  (globalThis as any).window = fakeWindow;
  harness.reset();
}

test("appears past the measured hero threshold, hides back above it", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });

  // Hero 400px + 64px navbar = threshold 464.
  commit();
  commit();
  assert.equal(view().visible, false, "hidden at scrollY 0");

  fakeWindow.scrollY = 500;
  fakeWindow.fire("scroll");
  assert.equal(view().visible, true, "visible past the hero");

  fakeWindow.scrollY = 300;
  fakeWindow.fire("scroll");
  assert.equal(view().visible, false, "hides again above the hero");
  harness.unmount();
});

test("threshold boundary is exclusive", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });

  commit();
  commit();

  fakeWindow.scrollY = 464; // exactly at the threshold
  fakeWindow.fire("scroll");
  assert.equal(view().visible, false, "at-threshold is not past-the-hero");

  fakeWindow.scrollY = 465;
  fakeWindow.fire("scroll");
  assert.equal(view().visible, true);
  harness.unmount();
});

test("re-measures on resize and re-evaluates visibility", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });

  commit();
  commit();

  fakeWindow.scrollY = 500;
  fakeWindow.fire("scroll");
  assert.equal(view().visible, true);

  // Viewport shrink wraps the hero taller: 800 + 64 = 864 > 500.
  ref.current.offsetHeight = 800;
  fakeWindow.fire("resize");
  commit(); // measure setState propagates; scroll effect re-runs
  assert.equal(
    view().visible,
    false,
    "stale visibility must be corrected after re-measure",
  );
  harness.unmount();
});

test("a restored scroll position shows the button after measurement", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  fakeWindow.scrollY = 2000; // back/forward navigation restored scroll
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });

  commit();
  commit();
  assert.equal(view().visible, true, "visible once the real threshold lands");
  harness.unmount();
});

test("scrollToTop honors prefers-reduced-motion", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });

  commit();
  commit();

  view().scrollToTop();
  assert.deepEqual(fakeWindow.scrollToCalls, [
    { top: 0, behavior: "smooth" },
  ]);

  fakeWindow.matchMediaResults[REDUCED_MOTION] = true;
  view().scrollToTop();
  assert.deepEqual(fakeWindow.scrollToCalls[1], { top: 0, behavior: "auto" });
  harness.unmount();
});

test("unmount removes the scroll and resize listeners", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const ref = { current: { offsetHeight: 400 } as any };
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };

  commit();
  commit();
  assert.equal(fakeWindow.listenerCount("scroll"), 1);
  assert.equal(fakeWindow.listenerCount("resize"), 1);

  harness.unmount();
  assert.equal(fakeWindow.listenerCount("scroll"), 0, "scroll listener leaked");
  assert.equal(fakeWindow.listenerCount("resize"), 0, "resize listener leaked");
});
