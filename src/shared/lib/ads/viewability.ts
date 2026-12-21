/**
 * Viewable-impression timing (IAB-style): an ad counts as seen once at least
 * half of it has been on screen for one continuous second, and only once.
 *
 * A tiny pure state machine so it can be tested without a DOM. The React
 * hook feeds it IntersectionObserver ratios, page visibility changes and
 * timer ticks, and sends the impression when it answers `fire: true`.
 */

export const VIEWABLE_RATIO = 0.5;
export const VIEWABLE_MS = 1000;

export interface ViewabilityState {
  /** When the current continuous visible stretch began, or null. */
  visibleSince: number | null;
  /** Whether the impression has already been sent for this item. */
  fired: boolean;
  /** Last known ratio from the observer. */
  ratio: number;
  /** Whether the page (tab) is visible. */
  pageVisible: boolean;
}

export type ViewabilityEvent =
  | { type: "ratio"; ratio: number; now: number }
  | { type: "page"; visible: boolean; now: number }
  | { type: "tick"; now: number }
  | { type: "reset" };

export interface ViewabilityResult {
  state: ViewabilityState;
  /** Send the impression now. */
  fire: boolean;
  /** Ms until the next tick should be checked, or null for none. */
  checkInMs: number | null;
}

export interface ViewabilityOptions {
  ratio?: number;
  ms?: number;
}

export function initialViewability(pageVisible = true): ViewabilityState {
  return { visibleSince: null, fired: false, ratio: 0, pageVisible };
}

function isOnScreen(ratio: number, pageVisible: boolean, minRatio: number): boolean {
  return pageVisible && ratio >= minRatio;
}

export function nextViewability(
  state: ViewabilityState,
  event: ViewabilityEvent,
  opts: ViewabilityOptions = {},
): ViewabilityResult {
  const minRatio = opts.ratio ?? VIEWABLE_RATIO;
  const minMs = opts.ms ?? VIEWABLE_MS;

  if (event.type === "reset") {
    return { state: initialViewability(state.pageVisible), fire: false, checkInMs: null };
  }
  if (state.fired) return { state, fire: false, checkInMs: null };

  let { ratio, pageVisible, visibleSince } = state;
  if (event.type === "ratio") ratio = Number.isFinite(event.ratio) ? event.ratio : 0;
  if (event.type === "page") pageVisible = event.visible;

  const onScreen = isOnScreen(ratio, pageVisible, minRatio);
  if (!onScreen) {
    return { state: { ...state, ratio, pageVisible, visibleSince: null }, fire: false, checkInMs: null };
  }

  if (visibleSince === null) visibleSince = event.now;
  const elapsed = event.now - visibleSince;
  if (elapsed >= minMs) {
    return { state: { ratio, pageVisible, visibleSince, fired: true }, fire: true, checkInMs: null };
  }
  return { state: { ratio, pageVisible, visibleSince, fired: false }, fire: false, checkInMs: minMs - elapsed };
}
