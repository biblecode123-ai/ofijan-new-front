"use client";

/**
 * Telegram link/unlink card for the profile page (Phase 12.4).
 * Uses the SAME widget component as login — one mechanism, two flows.
 */

import { useState } from "react";
import { Send, ShieldCheck, ShieldAlert, Lock, Bell, BellOff } from "lucide-react";
import TelegramLoginButton from "./TelegramLoginButton";
import { authAPI } from "../../lib/apiClient";
import type { TelegramIdentity } from "../../lib/apiTypes";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";

interface TelegramLinkCardProps {
  /** Current Telegram identity, or null when nothing is linked. */
  telegram: TelegramIdentity | null;
  /** Whether new question notifications are enabled. */
  notificationsEnabled?: boolean;
  /** Refresh the session user after a successful link/unlink/toggle. */
  onLinked: () => void;
  /**
   * Whether disconnecting is currently allowed — mirrors the backend guard:
   * unlink is refused when the account has NO other sign-in method (a password
   * the user chose OR a linked Google identity). Only blocked when BOTH flags
   * are explicitly false; undefined fields (older payloads) stay allowed, and
   * the backend's 422 message still surfaces inline as the backstop.
   */
  canUnlink?: boolean;
  /** Opens the first-time "Set Password" flow when the guard blocks disconnect. */
  onRequestSetPassword?: () => void;
}

export default function TelegramLinkCard({
  telegram,
  notificationsEnabled = false,
  onLinked,
  canUnlink,
  onRequestSetPassword,
}: TelegramLinkCardProps) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleLink = async (payload: Record<string, string>) => {
    setBusy(true);
    setError(null);
    try {
      await authAPI.telegramLink(payload);
      onLinked(); // refresh user — the payload now carries the new identity
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to connect Telegram.");
    } finally {
      setBusy(false);
    }
  };

  const handleUnlink = async () => {
    setBusy(true);
    setError(null);
    try {
      await authAPI.telegramUnlink();
      onLinked();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to disconnect Telegram.");
    } finally {
      setBusy(false);
    }
  };

  const handleToggleNotifications = async (enabled: boolean) => {
    setBusy(true);
    setError(null);
    try {
      await authAPI.updateNotificationPreference({ telegram_new_question: enabled });
      onLinked();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to update notification preference.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
      <h3 className="font-bold text-black flex items-center gap-2 mb-2">
        <Send className="w-5 h-5 text-sky-500" />
        Telegram
      </h3>

      {telegram ? (
        <>
          <p className="text-sm text-gray-700 mb-3 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-green-600 shrink-0" />
            <span>
              Connected as{" "}
              <span className="font-semibold">
                {telegram.username ? `@${telegram.username}` : telegram.first_name || `ID ${telegram.telegram_user_id}`}
              </span>
            </span>
          </p>

          <div className="flex items-center justify-between mb-4 bg-gray-50 p-3 rounded-lg border border-gray-100">
            <div className="flex items-center gap-2">
                {notificationsEnabled ? <Bell className="w-4 h-4 text-sky-600" /> : <BellOff className="w-4 h-4 text-gray-400" />}
                <Label className="text-sm font-medium text-gray-700">New Question Notifications</Label>
            </div>
            <Switch 
                checked={notificationsEnabled} 
                onCheckedChange={handleToggleNotifications}
                disabled={busy}
            />
          </div>

          {canUnlink === false ? (
            <>
              <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2.5">
                <p className="text-xs font-bold text-amber-800 flex items-center gap-1.5 mb-1">
                  <Lock className="w-3.5 h-3.5" />
                  Set a password first
                </p>
                <p className="text-xs text-amber-700 leading-relaxed">
                  Telegram is the only way to sign in to this account right now. Set a password
                  first so you always have a way back in, then you can disconnect Telegram.
                </p>
              </div>
              {onRequestSetPassword && (
                <button
                  onClick={onRequestSetPassword}
                  className="text-sm font-semibold text-amber-700 hover:text-amber-800 hover:underline"
                >
                  Set a password first →
                </button>
              )}
            </>
          ) : (
            <button
              onClick={handleUnlink}
              disabled={busy}
              className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
            >
              {busy ? "Disconnecting..." : "Disconnect"}
            </button>
          )}
          {error && <p className="text-sm text-red-600 mt-3">{error}</p>}
        </>
      ) : (
        <>
          <p className="text-sm text-gray-700 mb-3 flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-gray-400 shrink-0" />
            Not connected
          </p>
          {error && <p className="text-sm text-red-600 mb-3">{error}</p>}
          {busy ? (
            <p className="text-sm text-gray-500">Connecting...</p>
          ) : (
            <TelegramLoginButton onAuth={handleLink} className="max-w-[240px]" />
          )}
          <p className="text-xs text-gray-500 mt-3">
            Connect Telegram to log in with one tap and receive exam notifications.
          </p>
        </>
      )}
    </div>
  );
}
