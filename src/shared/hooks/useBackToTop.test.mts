// Contract tests for useBackToTop — `npm test`.
//
// Behavior contract:
//  1. Threshold = hero height + 64px navbar offset; visibility follows the
//     EXCLUSIVE threshold (at-threshold is not past-the-hero), per table.
//  2. Threshold re-measures on resize and stale visibility is corrected.
//  3. A restored scroll position shows the button once measurement lands
//     (unmeasured = hidden).
//  4. scrollToTop: smooth normally, auto under prefers-reduced-motion.
//  5. Unmount removes the scroll and resize listeners.
//
// `commit()` mirrors React's guaranteed order — render, run effects,
// re-render with any state the effects set, re-run changed effects — so the
// scroll listener is authoritative (measured) before scroll events fire.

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

function makeRig(fakeWindow: ReturnType<typeof createFakeWindow>) {
  const ref = { current: { offsetHeight: 400 } as any }; // threshold: 464
  const commit = () => {
    harness.render(useBackToTop, { targetRef: ref });
    harness.flushEffects();
  };
  const view = () => harness.render(useBackToTop, { targetRef: ref });
  return { ref, commit, view };
}

test("visibility follows the exclusive measured threshold", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const { commit, view } = makeRig(fakeWindow);

  commit();
  commit();

  // Hero 400 + 64 navbar = 464. Table: [scrollY, expected visible].
  const CASES: [number, boolean][] = [
    [0, false],
    [300, false],
    [464, false], // boundary: at-threshold is not past-the-hero
    [465, true],
    [500, true],
    [300, false], // hides again on the way back up
  ];
  for (const [scrollY, expected] of CASES) {
    fakeWindow.scrollY = scrollY;
    fakeWindow.fire("scroll");
    assert.equal(view().visible, expected, `scrollY ${scrollY}`);
  }
  harness.unmount();
});

test("resize re-measures and corrects stale visibility", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const { ref, commit, view } = makeRig(fakeWindow);

  commit();
  commit();

  fakeWindow.scrollY = 500;
  fakeWindow.fire("scroll");
  assert.equal(view().visible, true);

  // Viewport shrink wraps the hero taller: 800 + 64 = 864 > 500.
  ref.current.offsetHeight = 800;
  fakeWindow.fire("resize");
  commit();
  assert.equal(view().visible, false, "stale visibility corrected");
  harness.unmount();
});

test("a restored scroll position shows the button after measurement", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  fakeWindow.scrollY = 2000; // back/forward navigation restored scroll
  const { commit, view } = makeRig(fakeWindow);

  commit();
  commit();
  assert.equal(view().visible, true, "unmeasured never flashes; measured shows");
  harness.unmount();
});

test("scrollToTop honors prefers-reduced-motion", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const { commit, view } = makeRig(fakeWindow);

  commit();
  commit();

  view().scrollToTop();
  assert.deepEqual(fakeWindow.scrollToCalls, [{ top: 0, behavior: "smooth" }]);

  fakeWindow.matchMediaResults[REDUCED_MOTION] = true;
  view().scrollToTop();
  assert.deepEqual(fakeWindow.scrollToCalls[1], { top: 0, behavior: "auto" });
  harness.unmount();
});

test("unmount removes the scroll and resize listeners", () => {
  const fakeWindow = createFakeWindow();
  setup(fakeWindow);
  const { commit } = makeRig(fakeWindow);

  commit();
  commit();
  assert.equal(fakeWindow.listenerCount("scroll"), 1);
  assert.equal(fakeWindow.listenerCount("resize"), 1);

  harness.unmount();
  assert.equal(fakeWindow.listenerCount("scroll"), 0, "scroll listener leaked");
  assert.equal(fakeWindow.listenerCount("resize"), 0, "resize listener leaked");
});
