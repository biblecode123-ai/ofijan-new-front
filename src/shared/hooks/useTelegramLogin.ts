"use client";

/**
 * Telegram Login Widget integration (one reusable mechanism — Phase 12).
 *
 * The official widget posts verified data to a global callback:
 *   `window.OnTelegramAuth_<botUsername>(user)`.
 * That data is NOT trusted client-side — it is forwarded to the backend,
 * which re-verifies the HMAC-SHA256 signature server-side before issuing
 * any session or linking any identity (Phase 6/10).
 *
 * Widget rendering requires an HTML element, so callers must render the
 * container only after `ready` is true (i.e. not during SSR/hydration).
 */

import { useCallback, useEffect, useRef, useState } from "react";

declare global {
  interface Window {
    Telegram?: {
      Login: {
        init: (bot: string, opts: { bot_id?: number; request_access?: boolean | string; size?: string; userpic?: boolean; corner_radius?: number; onauth: (u: TelegramWidgetUser) => void }) => void;
        [key: string]: unknown;
      };
      [key: string]: unknown;
    };
    OnTelegramAuth?: (u: TelegramWidgetUser) => void;
  }
}

export interface TelegramWidgetUser {
  id: number | string;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
  auth_date: number | string;
  hash: string;
}

/** Data the backend expects: every signed field as a string (HMAC input is strings). */
export type TelegramAuthPayload = Record<string, string>;

/** Flatten the widget user into the string map the backend verifies. */
export function toAuthPayload(u: TelegramWidgetUser): TelegramAuthPayload {
  const payload: TelegramAuthPayload = {
    id: String(u.id),
    auth_date: String(u.auth_date),
    hash: u.hash,
  };
  if (u.first_name) payload.first_name = u.first_name;
  if (u.last_name) payload.last_name = u.last_name;
  if (u.username) payload.username = u.username;
  if (u.photo_url) payload.photo_url = u.photo_url;
  return payload;
}

interface UseTelegramLoginOptions {
  /** Called with the verified-widget data (still re-verified server-side). */
  onAuth: (payload: TelegramAuthPayload) => void;
  /** Widget button size: 'large' (default) | 'medium' | 'small'. */
  size?: "large" | "medium" | "small";
  /** Show the user's Telegram avatar on the button. */
  userpic?: boolean;
}

/**
 * Loads the widget script and renders the Telegram login button into
 * `containerRef`. Returns `ready` so callers can avoid rendering the
 * container during SSR (the widget needs a real DOM node).
 */
export function useTelegramLogin({ onAuth, size = "large", userpic = true }: UseTelegramLoginOptions) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState(false);
  const onAuthRef = useRef(onAuth);
  onAuthRef.current = onAuth;

  // Inlined once (NEXT_PUBLIC_* vars are statically replaced at build time).
  const botUsername = process.env.NEXT_PUBLIC_TELEGRAM_BOT_USERNAME;
  const botId = process.env.NEXT_PUBLIC_TELEGRAM_BOT_ID ? Number(process.env.NEXT_PUBLIC_TELEGRAM_BOT_ID) : undefined;
  const botUsernameRef = useRef(botUsername);
  botUsernameRef.current = botUsername;

  useEffect(() => {
    if (!botUsername) {
      if (process.env.NODE_ENV !== "production") {
        console.warn("[Telegram] NEXT_PUBLIC_TELEGRAM_BOT_USERNAME is not set; login widget disabled.");
      }
      return;
    }

    // One global callback, re-pointed each render cycle to the latest handler.
    const callbackName = `OnTelegramAuth_${botUsername}`;
    (window as unknown as Record<string, unknown>)[callbackName] = (user: TelegramWidgetUser) => {
      onAuthRef.current(toAuthPayload(user));
    };

    let cancelled = false;

    const render = () => {
      if (cancelled || !containerRef.current) return;
      window.Telegram?.Login?.init?.(botUsername, {
        bot_id: botId,
        size,
        userpic,
        corner_radius: 8,
        onauth: (user: TelegramWidgetUser) => onAuthRef.current(toAuthPayload(user)),
      });
      setReady(true);
    };

    // The widget script defines window.Telegram.Login.Widget.init.
    const existing = document.getElementById("telegram-login-script");
    if (window.Telegram?.Login?.init) {
      render();
    } else if (existing) {
      existing.addEventListener("load", render);
      // Handle the case where the script finished loading between checks.
      if ((existing as HTMLScriptElement).dataset.loaded === "true") render();
    } else {
      const script = document.createElement("script");
      script.id = "telegram-login-script";
      script.src = `https://telegram.org/js/telegram-widget.js?22`;
      script.async = true;
      script.onload = () => {
        (script as HTMLScriptElement).dataset.loaded = "true";
        render();
      };
      document.body.appendChild(script);
    }

    return () => {
      cancelled = true;
    };
  }, [botUsername, botId, size, userpic]);

  /** True when the env var is missing — callers can hide the button entirely. */
  const disabled = !botUsernameRef.current;

  return { containerRef, ready, disabled };
}