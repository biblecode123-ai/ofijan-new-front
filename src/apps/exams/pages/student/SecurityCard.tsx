"use client";

import { KeyRound } from 'lucide-react';

interface SecurityCardProps {
  /**
   * False when the account is a social sign-up (Telegram/Google) that has
   * never chosen a password. Undefined on older payloads — treated as true.
   */
  hasPassword?: boolean;
  /** Open the first-time "Set Password" flow (no current password required). */
  onSetPassword?: () => void;
  /** Open the existing Change Password modal (requires the current password). */
  onChangePassword: () => void;
  /** ISO timestamp of the user's last activity (from /student/activities/summary). */
  lastActivityAt?: string | null;
}

function formatLastActivity(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function SecurityCard({
  hasPassword = true,
  onSetPassword,
  onChangePassword,
  lastActivityAt,
}: SecurityCardProps) {
  const lastActivity = formatLastActivity(lastActivityAt);

  // Social sign-up without a password: show the recovery-setup call to action
  // instead of the (impossible) change-password link.
  if (!hasPassword) {
    return (
      <div className="bg-linear-to-br from-amber-50 to-orange-50 rounded-xl p-6 border border-amber-200">
        <h3 className="font-bold text-black mb-2 flex items-center gap-2">
          <KeyRound className="w-4 h-4 text-amber-600" />
          Add a Password
        </h3>
        <p className="text-sm text-gray-700 mb-4">
          Your account has no password yet — you sign in with a social account only. Set one now so you
          always have a way in, even if you lose access to Telegram or Google.
        </p>
        <button
          onClick={onSetPassword}
          className="text-sm font-semibold text-amber-700 hover:text-amber-800 hover:underline"
        >
          Set Your Password →
        </button>
      </div>
    );
  }

  return (
    <div className="bg-linear-to-br from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
      <h3 className="font-bold text-black mb-2">Account Security</h3>
      <p className="text-sm text-gray-700 mb-4">
        {lastActivity
          ? `Your account is secure. Last activity was ${lastActivity}.`
          : 'Your account is secure.'}
      </p>
      <button
        onClick={onChangePassword}
        className="text-sm font-medium text-primary hover:underline"
      >
        Change Password →
      </button>
    </div>
  );
}
