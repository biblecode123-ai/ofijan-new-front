/**
 * "Focus mode": a page-wide flag for in-page timed tasks whose route alone
 * doesn't say a test is running (the quiz hub runs its timed quizzes on
 * /quiz-hub itself). While any holder keeps it on, useAdFree answers true,
 * so no ads, ad popups or AdSense requests interrupt the student.
 *
 * A module-level store (no React) so it can be read with
 * useSyncExternalStore and unit tested.
 */

type Listener = () => void;

const holders = new Set<string>();
const listeners = new Set<Listener>();

function emit() {
  for (const l of listeners) l();
}

/** Turns focus mode on (`on = true`) or off for one holder. */
export function setFocusMode(holder: string, on: boolean): void {
  const had = holders.has(holder);
  if (on && !had) holders.add(holder);
  else if (!on && had) holders.delete(holder);
  else return;
  emit();
}

/** True while at least one holder has focus mode on. */
export function isFocusMode(): boolean {
  return holders.size > 0;
}

export function subscribeFocusMode(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Test helper: clears every holder. */
export function resetFocusMode(): void {
  if (holders.size === 0) return;
  holders.clear();
  emit();
}
