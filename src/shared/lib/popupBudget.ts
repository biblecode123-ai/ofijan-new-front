/**
 * One auto-opening popup per browser session.
 *
 * Several popups (the ad popup and the reviews popup) used to open on their
 * own timers, so a visitor could get two modals in their first minute. Each
 * now asks for the session's single slot before opening on its own. Popups a
 * visitor opens with a button do not use the slot.
 */

const KEY = "ofijan_auto_popup";

type SessionStore = Pick<Storage, "getItem" | "setItem">;

function store(): SessionStore | null {
  try {
    return typeof window !== "undefined" ? window.sessionStorage : null;
  } catch {
    return null;
  }
}

/** True if `name` may open now; records `name` as the session's popup. */
export function claimAutoPopup(name: string, storage: SessionStore | null = store()): boolean {
  if (!storage) return true;
  try {
    const owner = storage.getItem(KEY);
    if (owner && owner !== name) return false;
    storage.setItem(KEY, name);
    return true;
  } catch {
    return true;
  }
}

/** True if another popup already used this session's slot. */
export function autoPopupTaken(name: string, storage: SessionStore | null = store()): boolean {
  if (!storage) return false;
  try {
    const owner = storage.getItem(KEY);
    return Boolean(owner && owner !== name);
  } catch {
    return false;
  }
}
