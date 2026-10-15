"use client";

import { useEffect, useMemo, useRef, type ReactNode } from "react";

/**
 * ProtectedContent — shared content-protection wrapper for exam players.
 *
 * Mirrors the layered deterrence used by the protected short-note viewer:
 *   - drifting identity watermark (every screenshot carries who took it)
 *   - copy / cut / paste / right-click blocking
 *   - PrintScreen + Win+Shift+S capture-key detection (reported, best-effort)
 *   - print blocking via @media print (content replaced by a notice)
 *   - optional blur when the window loses focus (screen-recording deterrence)
 *
 * Honest about limits (same as the note viewer): a determined user with an OS
 * screenshot tool or DevTools can bypass all of this. The point is deterrence
 * plus an audit trail — every attempt is reported through onViolation so the
 * backend can weigh it into the exam's violation score.
 */

/** Deterministic pseudo-random in [0, 1) from a seed — no Math.random churn. */
function seeded(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

const WATERMARK_VARIANTS = 6;

export function WatermarkLayer({ label, text }: { label: string; text: string }) {
  const tiles = useMemo(() => {
    const rows = 7;
    const cols = 5;
    const tiles: { id: number; top: number; left: number; rot: number; dur: number; delay: number }[] = [];
    let i = 0;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        tiles.push({
          id: i,
          top: (r / rows) * 100 + seeded(i + 1) * 6,
          left: (c / cols) * 100 + seeded(i + 31) * 6,
          rot: -24 + seeded(i + 7) * 18,
          dur: 26 + seeded(i + 13) * 18,
          delay: -seeded(i + 19) * 30,
        });
        i++;
      }
    }
    return tiles;
  }, []);

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none z-30">
      {tiles.map((t) => (
        <div
          key={t.id}
          className="absolute whitespace-pre leading-tight text-slate-900/[0.07] dark:text-white/[0.08]"
          style={{
            top: `${t.top}%`,
            left: `${t.left}%`,
            transform: `rotate(${t.rot}deg)`,
            animation: `ofijan-wm-drift-${t.id % WATERMARK_VARIANTS} ${t.dur}s ease-in-out ${t.delay}s infinite alternate`,
          }}
        >
          <span className="text-[11px] font-bold tracking-widest">{text}</span>
          {"\n"}
          <span className="text-[10px] font-medium opacity-80">{label}</span>
        </div>
      ))}
      <style jsx global>{`
        @keyframes ofijan-wm-drift-0 { from { transform: translate(0,0); } to { transform: translate(12px,-10px); } }
        @keyframes ofijan-wm-drift-1 { from { transform: translate(0,0); } to { transform: translate(-14px,8px); } }
        @keyframes ofijan-wm-drift-2 { from { transform: translate(0,0); } to { transform: translate(10px,12px); } }
        @keyframes ofijan-wm-drift-3 { from { transform: translate(0,0); } to { transform: translate(-8px,-12px); } }
        @keyframes ofijan-wm-drift-4 { from { transform: translate(0,0); } to { transform: translate(14px,4px); } }
        @keyframes ofijan-wm-drift-5 { from { transform: translate(0,0); } to { transform: translate(-12px,-6px); } }
      `}</style>
    </div>
  );
}

export interface ProtectedContentProps {
  /** Master switch — false renders children untouched. */
  enabled?: boolean;
  watermarkText?: string;
  /** Identity stamped on every watermark tile (name / email / attempt id). */
  viewerLabel?: string;
  /** Called on every blocked or suspected attempt (copy, screenshot, print…). */
  onViolation?: (type: string) => void;
  /** Blur content while the window is hidden or unfocused. */
  blurOnBlur?: boolean;
  /** Replace content with a notice when the page is printed. */
  blockPrint?: boolean;
  children: ReactNode;
}

export default function ProtectedContent({
  enabled = true,
  watermarkText = "OFIJAN PROTECTED CONTENT",
  viewerLabel = "",
  onViolation,
  blurOnBlur = false,
  blockPrint = true,
  children,
}: ProtectedContentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const violationRef = useRef(onViolation);
  violationRef.current = onViolation;

  useEffect(() => {
    if (!enabled) return undefined;

    const report = (type: string) => violationRef.current?.(type);

    const blocked = (e: Event) => {
      e.preventDefault();
      report(
        e.type === "contextmenu"
          ? "RIGHT_CLICK_ATTEMPT"
          : e.type === "paste"
            ? "PASTE_ATTEMPT"
            : e.type === "cut"
              ? "CUT_ATTEMPT"
              : "COPY_ATTEMPT"
      );
    };

    // Capture keys that never reach copy/paste handlers: PrtScn and the
    // Windows screen-snip chord. OS-level captures cannot be truly blocked —
    // detection + audit trail is the honest best effort.
    const onKey = (e: KeyboardEvent) => {
      const key = e.key || "";
      if (key === "PrintScreen" || key === "PrtScn") {
        report("SCREENSHOT_ATTEMPT");
      } else if (e.metaKey && e.shiftKey && (key === "s" || key === "S")) {
        e.preventDefault();
        report("SCREENSHOT_ATTEMPT");
      }
    };

    const onBeforePrint = () => report("PRINT_ATTEMPT");

    const onVisibility = () => {
      if (document.hidden) report("FOCUS_LOSS");
      rootRef.current?.classList.toggle("ofijan-protected--blurred", document.hidden && blurOnBlur);
    };
    const onBlurWindow = () => {
      report("FOCUS_LOSS");
      rootRef.current?.classList.add("ofijan-protected--blurred");
    };
    const onFocusWindow = () => rootRef.current?.classList.remove("ofijan-protected--blurred");

    document.addEventListener("copy", blocked);
    document.addEventListener("cut", blocked);
    document.addEventListener("paste", blocked);
    document.addEventListener("contextmenu", blocked);
    document.addEventListener("keydown", onKey);
    window.addEventListener("beforeprint", onBeforePrint);
    if (blurOnBlur) {
      document.addEventListener("visibilitychange", onVisibility);
      window.addEventListener("blur", onBlurWindow);
      window.addEventListener("focus", onFocusWindow);
    }

    return () => {
      document.removeEventListener("copy", blocked);
      document.removeEventListener("cut", blocked);
      document.removeEventListener("paste", blocked);
      document.removeEventListener("contextmenu", blocked);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("beforeprint", onBeforePrint);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlurWindow);
      window.removeEventListener("focus", onFocusWindow);
      rootRef.current?.classList.remove("ofijan-protected--blurred");
    };
  }, [enabled, blurOnBlur]);

  if (!enabled) return <>{children}</>;

  return (
    <div ref={rootRef} className="ofijan-protected relative">
      {children}
      {watermarkText && (
        <WatermarkLayer
          label={viewerLabel}
          text={watermarkText}
        />
      )}
      {blockPrint && (
        <style jsx global>{`
          .ofijan-protected--blurred > *:not(.pointer-events-none) {
            filter: blur(10px);
            transition: filter 120ms ease-out;
          }
          @media print {
            .ofijan-protected > *:not(.ofijan-print-notice) {
              display: none !important;
            }
            .ofijan-print-notice {
              display: flex !important;
              align-items: center;
              justify-content: center;
              min-height: 60vh;
              font-family: system-ui, sans-serif;
              color: #334155;
            }
          }
        `}</style>
      )}
      {blockPrint && (
        <div className="ofijan-print-notice hidden">
          <p>Printing is disabled for protected exam content.</p>
        </div>
      )}
    </div>
  );
}
