"use client";

import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';

const PROMO_STORAGE_KEY = 'premium_promo_dismissed';
const TIME_THRESHOLD = 2 * 60 * 1000; // 2 minutes in milliseconds
const QUESTION_THRESHOLD = 2; // 2 questions

export function usePremiumPromo() {
  const [showPromo, setShowPromo] = useState(false);
  const { user } = useAuth();
  const [questionAttempts, setQuestionAttempts] = useState(0);
  const [sessionStartTime] = useState(Date.now());
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    // Don't show promo for premium users
    if (user?.is_premium) {
      return;
    }

    // Wait for client-side hydration
    if (!isMounted) {
      return;
    }

    // Check if promo was already dismissed
    const dismissed = localStorage.getItem(PROMO_STORAGE_KEY);
    if (dismissed) {
      return;
    }

    // Time-based trigger (2 minutes)
    const timeTimer = setTimeout(() => {
      setShowPromo(true);
    }, TIME_THRESHOLD);

    return () => clearTimeout(timeTimer);
  }, [user, isMounted]);

  const trackQuestionAttempt = () => {
    // Don't track for premium users
    if (user?.is_premium) {
      return;
    }

    // Wait for client-side hydration
    if (!isMounted) {
      return;
    }

    // Check if promo was already dismissed
    const dismissed = localStorage.getItem(PROMO_STORAGE_KEY);
    if (dismissed) {
      return;
    }

    setQuestionAttempts((prev) => {
      const newAttempts = prev + 1;
      if (newAttempts >= QUESTION_THRESHOLD) {
        setShowPromo(true);
      }
      return newAttempts;
    });
  };

  const dismissPromo = () => {
    setShowPromo(false);
    // Store dismissal for 24 hours
    if (isMounted) {
      const expiry = Date.now() + 24 * 60 * 60 * 1000;
      localStorage.setItem(PROMO_STORAGE_KEY, expiry.toString());
    }
  };

  return {
    showPromo,
    dismissPromo,
    trackQuestionAttempt,
  };
}
