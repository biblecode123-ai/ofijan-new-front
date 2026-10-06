"use client";

/**
 * "Set a password" nudge (Phase: social sign-up lockout protection) — mounts
 * in SiteShell next to the EmailVerificationBanner, so it appears on the
 * student dashboard and every other authed page until handled.
 *
 * Shows only while the logged-in user reports `has_password === false` (a
 * Telegram/Google social sign-up that never chose a password) and hasn't
 * snoozed it with "Later". Disappears for good once a password is set — the
 * flag flips in the auth payload on the next refreshUser().
 */

import { useEffect, useState } from "react";
import Link from "next/link";
import { KeyRound, X, ArrowRight } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import {
  dismissPasswordNudge,
  clearPasswordNudge,
  getPasswordNudgeDismissedAt,
  shouldShowPasswordNudge,
} from "@shared/lib/passwordNudge";

export default function PasswordNudgeBanner() {
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Microtask deferral keeps setState out of the synchronous effect path.
      await Promise.resolve();
      if (cancelled) return;

      if (!isLoggedIn || !user) {
        setVisible(false);
        return;
      }

      // Password now set (or the payload predates the flag) — clean up and hide.
      if (user.has_password !== false) {
        clearPasswordNudge();
        setVisible(false);
        return;
      }

      setVisible(
        shouldShowPasswordNudge({
          hasPassword: user.has_password,
          dismissedAt: getPasswordNudgeDismissedAt(),
          now: Date.now(),
        })
      );
    })();
    return () => {
      cancelled = true;
    };
  }, [isLoggedIn, user, authLoading]);

  if (!visible) return null;

  const handleLater = () => {
    dismissPasswordNudge();
    setVisible(false);
  };

  return (
    <div
      role="status"
      className="w-full bg-gradient-to-r from-amber-500 to-orange-500 text-white"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="flex items-center gap-3 min-w-0 flex-1">
          <div className="w-9 h-9 rounded-full bg-white/20 border border-white/25 flex items-center justify-center shrink-0">
            <KeyRound className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold leading-snug">
              Secure your account with a password
            </p>
            <p className="text-xs text-white/85 leading-snug">
              You signed up with a social account and have no password yet — set one
              so you always have a way back in, even if you lose access to Telegram
              or Google.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Link
            href="/student/profile?focus=security"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-white text-amber-600 text-xs font-bold hover:bg-amber-50 transition-colors shadow-sm"
          >
            Set a password <ArrowRight className="w-3.5 h-3.5" />
          </Link>
          <button
            onClick={handleLater}
            aria-label="Dismiss for now"
            className="inline-flex items-center gap-1 px-3 py-2 rounded-xl text-xs font-semibold text-white/85 hover:text-white hover:bg-white/10 transition-colors"
          >
            <X className="w-3.5 h-3.5" /> Later
          </button>
        </div>
      </div>
    </div>
  );
}
