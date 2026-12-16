"use client";

import { usePathname } from "next/navigation";
import { useSyncExternalStore } from "react";

import { useAuth } from "../contexts/AuthContext";
import { isAdFreeRoute, isPremiumUser, readStoredUser, type PremiumLike } from "../lib/adPolicy";

const noopSubscribe = () => () => {};

/**
 * True when this visitor must not see ads or auto-opening popups right now:
 * Premium members everywhere, and everyone on exam-taking, sign-in, payment
 * and student pages. Until the browser has loaded and the signed-in user is
 * known, it answers true, so a Premium member never gets a flash of ads.
 */
export function useAdFree(): boolean {
  const pathname = usePathname();
  const { user, isLoading } = useAuth();
  // false while server rendering and hydrating, true afterwards.
  const mounted = useSyncExternalStore(noopSubscribe, () => true, () => false);

  if (!mounted || isLoading) return true;
  if (isAdFreeRoute(pathname)) return true;
  if (isPremiumUser(user as PremiumLike | null)) return true;
  return isPremiumUser(readStoredUser(typeof window !== "undefined" ? window.localStorage : null));
}
