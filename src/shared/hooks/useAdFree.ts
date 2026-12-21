"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";

import { useAuth } from "../contexts/AuthContext";
import { isAdFreeRoute, isPremiumUser, readStoredUser, type PremiumLike } from "../lib/adPolicy";
import { isFocusMode, setFocusMode, subscribeFocusMode } from "../lib/focusMode";

const noopSubscribe = () => () => {};

/**
 * True when this visitor must not see ads or auto-opening popups right now:
 * Premium members everywhere, everyone on exam-taking, sign-in, payment,
 * study and student pages, and everyone while a page is in focus mode (a
 * timed quiz running in the quiz hub). Until the browser has loaded and the
 * signed-in user is known, it answers true, so a Premium member never gets a
 * flash of ads.
 *
 * This is the only client-side ad-free decision; every ad slot uses it. It
 * only saves needless requests: the backend is the source of truth and
 * returns no ads for Premium members or excluded paths anyway.
 */
export function useAdFree(): boolean {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  // false while server rendering and hydrating, true afterwards.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const focus = useSyncExternalStore(subscribeFocusMode, isFocusMode, () => false);

  if (!mounted || isLoading) return true;
  if (focus) return true;
  if (isAdFreeRoute(pathname)) return true;
  if (isPremiumUser(user as PremiumLike | null)) return true;
  return isPremiumUser(readStoredUser(typeof window !== "undefined" ? window.localStorage : null));
}

/**
 * Keeps focus mode on while `active` is true (for example while a timed quiz
 * runs in-page), so useAdFree hides every ad until it ends or unmounts.
 */
export function useFocusMode(holder: string, active: boolean): void {
  useEffect(() => {
    setFocusMode(holder, active);
    return () => setFocusMode(holder, false);
  }, [holder, active]);
}
