// Minimal React double for driving hook code under node:test — no DOM, no
// extra dependencies. It implements exactly the hooks our custom hooks use
// (useState / useRef / useMemo / useCallback / useEffect) with React's
// slot-based semantics:
//
//   - state slots persist across renders, keyed by call order
//   - setState updates the slot; the test re-renders to observe it
//     (mirrors React scheduling a re-render after a state update)
//   - effects fire in flushEffects() after a render: stale cleanups run
//     before fresh bodies, and only when deps changed (or never ran)
//   - deps compare with Object.is, undefined deps re-run every render
//
// The alias loader (aliasHooks.mjs) redirects 'react' here, so the real hook
// modules execute their genuine effect bodies and ref logic against this
// harness — same instance the tests drive via `harness`.

function depsEqual(a, b) {
  if (a === undefined || b === undefined) return false;
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (!Object.is(a[i], b[i])) return false;
  }
  return true;
}

export function createHarness() {
  let slots = [];
  let idx = 0;

  const useState = (init) => {
    const i = idx++;
    if (!slots[i]) {
      slots[i] = {
        kind: "state",
        value: typeof init === "function" ? init() : init,
      };
    }
    const s = slots[i];
    return [s.value, (v) => { s.value = typeof v === "function" ? v(s.value) : v; }];
  };

  const useRef = (init) => {
    const i = idx++;
    if (!slots[i]) slots[i] = { kind: "ref", current: init };
    return slots[i];
  };

  const useMemo = (fn, deps) => {
    const i = idx++;
    if (!slots[i]) slots[i] = { kind: "memo" };
    const s = slots[i];
    if (!s.hasValue || !depsEqual(s.deps, deps)) {
      s.value = fn();
      s.deps = deps;
      s.hasValue = true;
    }
    return s.value;
  };

  const useCallback = (fn, deps) => useMemo(() => fn, deps);

  const useEffect = (fn, deps) => {
    const i = idx++;
    if (!slots[i]) slots[i] = { kind: "effect" };
    const s = slots[i];
    s.latestFn = fn;
    s.latestDeps = deps;
    if (!s.hasRun || !depsEqual(s.prevDeps, deps)) s.pending = true;
  };

  /** Run the hook function once (one React render pass). */
  const render = (hookFn, ...args) => {
    idx = 0;
    return hookFn(...args);
  };

  /**
   * Commit pass: run cleanups of stale effects, then bodies of pending
   * effects, in registration order — mirroring React's passive-effect pass.
   */
  const flushEffects = () => {
    for (const s of slots) {
      if (s && s.kind === "effect" && s.pending && s.cleanup) {
        s.cleanup();
        s.cleanup = undefined;
      }
    }
    for (const s of slots) {
      if (s && s.kind === "effect" && s.pending) {
        s.pending = false;
        s.hasRun = true;
        s.prevDeps = s.latestDeps;
        const ret = s.latestFn();
        if (typeof ret === "function") s.cleanup = ret;
      }
    }
  };

  /** Run remaining cleanups (React unmount). */
  const unmount = () => {
    for (const s of slots) {
      if (s && s.kind === "effect" && s.cleanup) s.cleanup();
    }
    slots = [];
    idx = 0;
  };

  /** Forget all hook state (fresh component mount for the next test). */
  const reset = () => {
    slots = [];
    idx = 0;
  };

  return { useState, useRef, useMemo, useCallback, useEffect, render, flushEffects, unmount, reset };
}

// Loader-facing singleton: the redirect for bare 'react' must serve the SAME
// module instance the tests import, so both share one harness.
export const harness = createHarness();

export const useState = (...a) => harness.useState(...a);
export const useRef = (...a) => harness.useRef(...a);
export const useMemo = (...a) => harness.useMemo(...a);
export const useCallback = (...a) => harness.useCallback(...a);
export const useEffect = (...a) => harness.useEffect(...a);
