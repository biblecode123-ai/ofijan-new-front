"use client";

/**
 * Telegram link/unlink card for the profile page (Phase 12.4).
 * Uses the SAME widget component as login — one mechanism, two flows.
 */

import { useState } from "react";
import { Send, ShieldCheck, ShieldAlert } from "lucide-react";
import TelegramLoginButton from "./TelegramLoginButton";
import { authAPI } from "../../lib/apiClient";
import type { TelegramIdentity } from "../../lib/apiTypes";

interface TelegramLinkCardProps {
  /** Current Telegram identity, or null when nothing is linked. */
  telegram: TelegramIdentity | null;
  /** Refresh the session user after a successful link/unlink. */
  onLinked: () => void;
}

export default function TelegramLinkCard({ telegram, onLinked }: TelegramLinkCardProps) {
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
          <button
            onClick={handleUnlink}
            disabled={busy}
            className="text-sm font-medium text-red-600 hover:text-red-700 disabled:opacity-50"
          >
            {busy ? "Disconnecting..." : "Disconnect"}
          </button>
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
