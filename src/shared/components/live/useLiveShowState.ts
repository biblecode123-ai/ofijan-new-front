"use client";

import { useEffect, useRef, useState } from "react";
import { liveShowApi } from "@shared/lib/apiClient";
import { clockOffset, type LiveShowState } from "@shared/lib/liveShow";

/**
 * Polls a live show's public state about once a second (the server caches
 * it for a second, so this is cheap). Keeps the last good state when a poll
 * fails, tracks the server clock so every screen counts down together, and
 * a 1/4-second tick drives the timers between polls.
 */
export function useLiveShowState(code: string, { pauseWhenHidden = false } = {}) {
  const [state, setState] = useState<LiveShowState | null>(null);
  const [offset, setOffset] = useState(0);
  const [failed, setFailed] = useState(false);
  const [notFound, setNotFound] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  const refreshRef = useRef<() => void>(() => {});

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const load = async () => {
      if (timer) clearTimeout(timer);
      if (pauseWhenHidden && typeof document !== "undefined" && document.hidden) {
        timer = setTimeout(load, 2000);
        return;
      }
      let delay = 1000;
      try {
        const res = await liveShowApi.state(code);
        if (cancelled) return;
        const next = res.data;
        setOffset(clockOffset(next.server_time, Date.now()));
        setState(next);
        setFailed(false);
        delay = next.status === "ended" ? 15000 : Math.max(500, next.refresh_ms || 1000);
      } catch (e) {
        if (cancelled) return;
        if (Number((e as { status?: unknown })?.status) === 404) {
          setNotFound(true);
          return;
        }
        setFailed(true);
        delay = 3000;
      }
      timer = setTimeout(load, delay);
    };

    refreshRef.current = () => void load();
    void load();
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [code, pauseWhenHidden]);

  useEffect(() => {
    const t = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(t);
  }, []);

  return { state, offset, now, failed, notFound, refresh: () => refreshRef.current() };
}
