"use client";

import React, { useEffect, useMemo, useState } from "react";

/**
 * ProtectedExamShell — frontend deterrence layer for exam players.
 *
 * NOT security: the backend remains the authority (answer keys stripped,
 * attempt-bound access, server-side scoring). This shell only makes casual
 * copying and screenshotting harder and marks leaked screenshots as
 * traceable:
 *
 *  - subtle tiled watermark identifying the session (masked identifier)
 *  - content blur + overlay when the tab/window loses focus
 *  - copy/cut/context-menu deterrence scoped to the wrapper element
 *  - print suppression for protected content
 *
 * Accessibility: answer controls stay fully interactive; keyboard
 * navigation is untouched. Selection is blocked visually via CSS
 * `select-none` rather than killing text nodes entirely.
 */
export default function ProtectedExamShell({
  children,
  identifier,
  enabled = true,
  watermark = true,
  blurOnFocusLoss = true,
  copyProtection = true,
}: {
  children: React.ReactNode;
  /** Non-sensitive session marker shown in the watermark (e.g. "STU-1234 · EX-56"). */
  identifier?: string;
  enabled?: boolean;
  watermark?: boolean;
  blurOnFocusLoss?: boolean;
  copyProtection?: boolean;
}) {
  const [isHidden, setIsHidden] = useState(false);

  // Masked session marker — never raw email/name.
  const masked = useMemo(() => {
    if (!identifier) return "OFIJAN";
    return `OFIJAN · ${identifier}`;
  }, [identifier]);

  useEffect(() => {
    if (!enabled || !blurOnFocusLoss) return;

    const onVisibility = () => setIsHidden(document.visibilityState !== "visible");
    const onBlur = () => setIsHidden(true);
    const onFocus = () => setIsHidden(false);

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [enabled, blurOnFocusLoss]);

  useEffect(() => {
    if (!enabled || !copyProtection) return;

    const guard = (e: Event) => {
      // Only block events originating inside this protected subtree —
      // other page regions (navbar, inputs) keep normal behavior.
      e.preventDefault();
      e.stopPropagation();
      return false;
    };
    const node = document.getElementById("protected-exam-shell");
    if (!node) return;

    node.addEventListener("copy", guard);
    node.addEventListener("cut", guard);
    node.addEventListener("contextmenu", guard);
    node.addEventListener("dragstart", guard);
    node.addEventListener("selectstart", guard);
    return () => {
      node.removeEventListener("copy", guard);
      node.removeEventListener("cut", guard);
      node.removeEventListener("contextmenu", guard);
      node.removeEventListener("dragstart", guard);
      node.removeEventListener("selectstart", guard);
    };
  }, [enabled, copyProtection]);

  if (!enabled) return <>{children}</>;

  return (
    <div
      id="protected-exam-shell"
      className="relative select-none"
      onCopy={(e) => copyProtection && e.preventDefault()}
    >
      {/* Tiled watermark layer — pointer-events none, does not affect interaction */}
      {watermark && (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 z-10 overflow-hidden opacity-[0.06]"
          style={{
            backgroundImage: `repeating-linear-gradient(-35deg, transparent 0 140px, rgba(0,0,0,0.9) 140px 141px), url("data:image/svg+xml;utf8,${encodeURIComponent(
              `<svg xmlns='http://www.w3.org/2000/svg' width='320' height='220'><text x='24' y='120' font-family='system-ui,sans-serif' font-size='20' font-weight='600' fill='rgba(0,0,0,0.55)' transform='rotate(-24 160 110)'>${masked}</text></svg>`
            )}")`,
            backgroundRepeat: "repeat",
          }}
        />
      )}

      {children}

      {/* Focus-loss overlay */}
      {blurOnFocusLoss && isHidden && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/90 backdrop-blur-xl">
          <div className="rounded-2xl border border-slate-200 bg-white px-8 py-6 text-center shadow-xl">
            <p className="text-lg font-semibold text-slate-800">Exam content temporarily hidden</p>
            <p className="mt-1 text-sm text-slate-500">Return to this window to continue your attempt.</p>
          </div>
        </div>
      )}

      {/* Print suppression for protected content only */}
      <style
        dangerouslySetInnerHTML={{
          __html: `@media print { #protected-exam-shell { display: none !important; } #protected-exam-print-note { display: block !important; } }`,
        }}
      />
      <div id="protected-exam-print-note" className="hidden">
        Printing protected exam content is disabled. Please take the exam in the app.
      </div>
    </div>
  );
}
