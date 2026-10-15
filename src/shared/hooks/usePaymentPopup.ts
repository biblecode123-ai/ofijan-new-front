"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";

const POPUP_INTERVAL = 2 * 60 * 1000; // 2 minutes
const DISMISS_COOLDOWN = 10 * 60 * 1000; // 10 minutes minimum between dismissals

// "Don't show again" — when set (a future timestamp), the popup stays hidden.
const HIDE_POPUP_KEY = "ofijan_hide_payment_popup";

function isHiddenByPreference(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const until = Number(localStorage.getItem(HIDE_POPUP_KEY) || 0);
    return Number.isFinite(until) && until > Date.now();
  } catch {
    return false;
  }
}

export function usePaymentPopup() {
  const [showPopup, setShowPopup] = useState(false);
  const { isLoggedIn, user } = useAuth();
  const [isMounted, setIsMounted] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);
  const lastDismissTime = useRef(0);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Don't show for premium users or non-logged-in users
  const shouldShow = isLoggedIn && !user?.is_premium;

  useEffect(() => {
    if (!shouldShow || !isMounted || isHiddenByPreference()) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    // Show the popup every 2 minutes, respecting the dismissal cooldown
    // and stopping permanently once the user picks "Don't show again".
    timerRef.current = setInterval(() => {
      // Stop permanently if the user chose "Don't show again".
      if (isHiddenByPreference()) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        return;
      }

      // Respect the cooldown after a dismissal.
      const now = Date.now();
      if (now - lastDismissTime.current < DISMISS_COOLDOWN) {
        return;
      }

      setShowPopup(true);
    }, POPUP_INTERVAL);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [shouldShow, isMounted]);

  const dismissPopup = useCallback(() => {
    setShowPopup(false);
    lastDismissTime.current = Date.now();
  }, []);

  return {
    showPopup,
    dismissPopup,
  };
}
