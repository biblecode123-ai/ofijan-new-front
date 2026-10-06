"use client";

import { useTelegramLogin, type TelegramAuthPayload } from "../../hooks/useTelegramLogin";
import { Send } from "lucide-react";

interface TelegramLoginButtonProps {
  /** Called with the signed Telegram data (re-verified server-side). */
  onAuth: (payload: TelegramAuthPayload) => void;
  /** Optional extra classes for the outer wrapper. */
  className?: string;
}

/**
 * The single reusable "Continue with Telegram" control (Phase 12).
 * Renders Telegram's official Login Widget — the widget iframe posts
 * cryptographically signed data that is never trusted client-side.
 */
export default function TelegramLoginButton({ onAuth, className = "" }: TelegramLoginButtonProps) {
  const { containerRef, disabled } = useTelegramLogin({ onAuth });

  if (disabled) {
    // Bot username not configured — hide the button entirely (no dead UI).
    if (process.env.NODE_ENV !== "production") {
      console.warn("[Telegram] Login button hidden: NEXT_PUBLIC_TELEGRAM_BOT_USERNAME unset.");
    }
    return null;
  }

  return (
    <div
      ref={containerRef}
      className={`flex justify-center ${className}`}
      aria-label="Continue with Telegram"
    />
  );
}

export { Send as TelegramIcon };
