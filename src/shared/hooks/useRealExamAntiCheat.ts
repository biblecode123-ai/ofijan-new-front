"use client";

import { useEffect, useRef, useCallback } from "react";

type ReportFn = (eventType: string, metadata?: Record<string, any>) => void;

interface AntiCheatOptions {
  attemptId: number | string;
  report: ReportFn;
  enabled: boolean;
  settings: {
    fullscreen_required?: boolean;
    tab_switch_detection?: boolean;
    copy_paste_detection?: boolean;
    right_click_detection?: boolean;
  };
}

/**
 * Anti-cheating hook for Real Exam Mode.
 *
 * Monitors: fullscreen, tab visibility, focus/blur, copy/paste/cut, right-click.
 * Reports events to the backend via the provided `report` function.
 * Does NOT claim these prevent cheating — they produce integrity signals.
 */
export function useRealExamAntiCheat({
  attemptId,
  report,
  enabled,
  settings,
}: AntiCheatOptions) {
  const enabledRef = useRef(enabled);
  enabledRef.current = enabled;

  // ── Fullscreen detection ──────────────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings.fullscreen_required) return;

    const handler = () => {
      if (!enabledRef.current) return;
      const isFullscreen =
        !!document.fullscreenElement ||
        !!(document as any).webkitFullscreenElement ||
        !!(document as any).mozFullScreenElement ||
        !!(document as any).msFullscreenElement;

      if (!isFullscreen) {
        report("FULLSCREEN_EXITED", { timestamp: Date.now() });
      } else {
        report("FULLSCREEN_ENTERED", { timestamp: Date.now() });
      }
    };

    document.addEventListener("fullscreenchange", handler);
    document.addEventListener("webkitfullscreenchange", handler);
    return () => {
      document.removeEventListener("fullscreenchange", handler);
      document.removeEventListener("webkitfullscreenchange", handler);
    };
  }, [enabled, settings.fullscreen_required, report, attemptId]);

  // ── Request fullscreen ────────────────────────────────────────────────
  const requestFullscreen = useCallback(() => {
    if (!settings.fullscreen_required) return;
    const el = document.documentElement;
    try {
      if (el.requestFullscreen) el.requestFullscreen();
      else if ((el as any).webkitRequestFullscreen) (el as any).webkitRequestFullscreen();
      else if ((el as any).mozRequestFullScreen) (el as any).mozRequestFullScreen();
      else if ((el as any).msRequestFullscreen) (el as any).msRequestFullscreen();
    } catch {
      // Fullscreen may be blocked — the event will be recorded
    }
  }, [settings.fullscreen_required]);

  // ── Tab / visibility / focus monitoring ───────────────────────────────
  useEffect(() => {
    if (!enabled || !settings.tab_switch_detection) return;

    const onVisChange = () => {
      if (!enabledRef.current) return;
      if (document.hidden) {
        report("TAB_SWITCH", { hidden: true, timestamp: Date.now() });
      } else {
        report("WINDOW_FOCUS", { timestamp: Date.now() });
      }
    };

    const onBlur = () => {
      if (!enabledRef.current) return;
      report("WINDOW_BLUR", { timestamp: Date.now() });
    };

    const onFocus = () => {
      if (!enabledRef.current) return;
      report("WINDOW_FOCUS", { timestamp: Date.now() });
    };

    document.addEventListener("visibilitychange", onVisChange);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisChange);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, settings.tab_switch_detection, report, attemptId]);

  // ── Copy / paste / cut detection ──────────────────────────────────────
  useEffect(() => {
    if (!enabled || !settings.copy_paste_detection) return;

    const onCopy = (e: ClipboardEvent) => {
      if (!enabledRef.current) return;
      report("COPY_ATTEMPT", { timestamp: Date.now() });
      // Don't preventDefault — we record, not block
    };

    const onPaste = (e: ClipboardEvent) => {
      if (!enabledRef.current) return;
      report("PASTE_ATTEMPT", { timestamp: Date.now() });
    };

    const onCut = (e: ClipboardEvent) => {
      if (!enabledRef.current) return;
      report("CUT_ATTEMPT", { timestamp: Date.now() });
    };

    document.addEventListener("copy", onCopy);
    document.addEventListener("paste", onPaste);
    document.addEventListener("cut", onCut);
    return () => {
      document.removeEventListener("copy", onCopy);
      document.removeEventListener("paste", onPaste);
      document.removeEventListener("cut", onCut);
    };
  }, [enabled, settings.copy_paste_detection, report, attemptId]);

  // ── Right-click / context menu detection ──────────────────────────────
  useEffect(() => {
    if (!enabled || !settings.right_click_detection) return;

    const handler = (e: MouseEvent) => {
      if (!enabledRef.current) return;
      e.preventDefault();
      report("RIGHT_CLICK_ATTEMPT", { timestamp: Date.now() });
    };

    document.addEventListener("contextmenu", handler);
    return () => document.removeEventListener("contextmenu", handler);
  }, [enabled, settings.right_click_detection, report, attemptId]);

  // ── Keyboard shortcut detection (PrintScreen, Ctrl+P, etc.) ───────────
  useEffect(() => {
    if (!enabled) return;

    const handler = (e: KeyboardEvent) => {
      if (!enabledRef.current) return;

      // PrintScreen
      if (e.key === "PrintScreen") {
        report("SCREENSHOT_ATTEMPT", { timestamp: Date.now() });
      }

      // Ctrl+P (print)
      if ((e.ctrlKey || e.metaKey) && e.key === "p") {
        report("PRINT_ATTEMPT", { timestamp: Date.now() });
      }

      // F12 / Ctrl+Shift+I (devtools)
      if (e.key === "F12" || ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key === "I")) {
        report("DEVTOOLS_SUSPECTED", { timestamp: Date.now() });
      }

      // Ctrl+U (view source)
      if ((e.ctrlKey || e.metaKey) && e.key === "u") {
        report("DEVTOOLS_SUSPECTED", { timestamp: Date.now() });
      }
    };

    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, [enabled, report, attemptId]);

  // ── Before unload (detect page close / refresh) ───────────────────────
  useEffect(() => {
    if (!enabled) return;

    const handler = (e: BeforeUnloadEvent) => {
      if (!enabledRef.current) return;
      report("PAGE_REFRESH", { timestamp: Date.now() });
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [enabled, report, attemptId]);

  return { requestFullscreen };
}
