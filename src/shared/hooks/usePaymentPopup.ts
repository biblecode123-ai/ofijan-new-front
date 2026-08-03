"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useAuth } from "../contexts/AuthContext";

const POPUP_INTERVAL = 2 * 60 * 1000; // 2 minutes
const DISMISS_COOLDOWN = 30 * 1000; // 30 seconds minimum between dismissals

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
    if (!shouldShow || !isMounted) {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      return;
    }

    let initialTimer: NodeJS.Timeout | null = null;

    // Start the 2-minute interval
    timerRef.current = setInterval(() => {
      // Respect cooldown after dismissal
      const now = Date.now();
      if (now - lastDismissTime.current < DISMISS_COOLDOWN) {
        return;
      }

      setShowPopup(true);
    }, POPUP_INTERVAL);

    // Show first popup after 2 minutes
    initialTimer = setTimeout(() => {
      setShowPopup(true);
    }, POPUP_INTERVAL);

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      if (initialTimer) {
        clearTimeout(initialTimer);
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
