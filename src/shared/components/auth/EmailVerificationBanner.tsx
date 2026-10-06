"use client";

/**
 * Email-verification banner (Phase 12.2) — mounts in SiteShell below the
 * ProfileSetupBanner. Shows only while the logged-in user's email is
 * unverified, with a 60-second resend cooldown instead of continuous
 * backend polling.
 */

import { useCallback, useState } from "react";
import Link from "next/link";
import { MailWarning, RefreshCw, CheckCircle2 } from "lucide-react";
import { useAuth } from "../../contexts/AuthContext";
import { authAPI } from "../../lib/apiClient";

const RESEND_COOLDOWN_MS = 60_000;

export default function EmailVerificationBanner() {
  const { user, isLoggedIn, refreshUser } = useAuth();
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resent, setResent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleResend = useCallback(async () => {
    setResending(true);
    setError(null);
    try {
      const res = await authAPI.resendVerification();
      if (res.already_verified) {
        await refreshUser(); // state was stale — pull the fresh user
      } else {
        setResent(true);
        setCooldown(RESEND_COOLDOWN_MS);
        const started = Date.now();
        const timer = setInterval(() => {
          const left = RESEND_COOLDOWN_MS - (Date.now() - started);
          if (left <= 0) {
            clearInterval(timer);
            setCooldown(0);
          } else {
            setCooldown(left);
          }
        }, 1_000);
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not resend the email.");
    } finally {
      setResending(false);
    }
  }, [refreshUser]);

  // Hidden entirely for logged-out users and verified accounts.
  if (!isLoggedIn || !user || user.email_verified !== false) return null;

  const secondsLeft = Math.ceil(cooldown / 1000);

  return (
    <div className="bg-amber-50 border-b border-amber-200">
      <div className="max-w-7xl mx-auto px-4 py-3 flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
        <MailWarning className="w-5 h-5 text-amber-600 shrink-0" />
        <p className="text-sm text-amber-900 flex-1">
          Please verify your email address — we sent a link to{" "}
          <span className="font-semibold">{user.email}</span>.
          {resent && !error && (
            <span className="ml-2 inline-flex items-center gap-1 text-green-700">
              <CheckCircle2 className="w-4 h-4" /> Verification email sent.
            </span>
          )}
          {error && <span className="ml-2 text-red-700">{error}</span>}
        </p>
        <button
          onClick={handleResend}
          disabled={resending || cooldown > 0}
          className="inline-flex items-center gap-2 text-sm font-semibold text-amber-900 hover:text-amber-700 disabled:opacity-50 whitespace-nowrap"
        >
          <RefreshCw className={`w-4 h-4 ${resending ? "animate-spin" : ""}`} />
          {cooldown > 0 ? `Resend available in ${secondsLeft}s` : "Resend verification email"}
        </button>
        <Link
          href="/verify-email"
          className="text-sm font-semibold text-amber-900 underline hover:text-amber-700 whitespace-nowrap"
        >
          I clicked the link — refresh status
        </Link>
      </div>
    </div>
  );
}
