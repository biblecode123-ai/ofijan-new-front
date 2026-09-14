"use client";

/**
 * Protected Short Note Viewer.
 *
 * Layered protection (honest about limits — web browsers cannot prevent
 * OS-level screenshots or a determined user with DevTools; the backend is
 * the real security boundary):
 *
 *  Backend (authoritative): auth + entitlement + rate limit + sanitized
 *  content + access logging. This component renders only what that API
 *  returns; nothing is persisted to localStorage/sessionStorage.
 *
 *  Frontend (deterrence only):
 *   - CSS-animated drifting watermark personalized with the viewer's name
 *     (server-provided label; no email/ID), GPU-cheap, no re-render churn
 *   - copy/cut/context-menu/drag/selection deterrence inside the content
 *   - common extraction shortcuts intercepted (Ctrl/Cmd+C/X/A/S/P)
 *   - content blurs when the tab loses visibility or the window blurs
 *   - print deterrence via @media print (nothing printable is exposed
 *     server-side anyway)
 *   - reading position preserved across blur; no intrusive reloads
 */

import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BookOpen,
  Eye,
  EyeOff,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import { shortNoteAPI, type ShortNoteDetail } from "@shared/lib/apiClient";
import { sanitizeHtml } from "@shared/lib/sanitize";
import { useAuth } from "@shared/contexts/AuthContext";

/** Deterministic pseudo-random in [0, 1) from a seed — no Math.random churn. */
function seeded(n: number): number {
  const x = Math.sin(n * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

/** Fixed set of watermark keyframe variants — CSS animation, zero re-renders. */
const WATERMARK_VARIANTS = 6;

function WatermarkLayer({ label, text }: { label: string; text: string }) {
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
    <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden select-none">
      {tiles.map((t) => (
        <div
          key={t.id}
          className="absolute whitespace-pre leading-tight text-slate-900/7 dark:text-white/8"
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
        @keyframes ofijan-wm-drift-0 { from { transform: translate(0,0) rotate(var(--r,0deg)); } to { transform: translate(12px,-10px) rotate(var(--r,0deg)); } }
        @keyframes ofijan-wm-drift-1 { from { transform: translate(0,0); } to { transform: translate(-14px,8px); } }
        @keyframes ofijan-wm-drift-2 { from { transform: translate(0,0); } to { transform: translate(10px,12px); } }
        @keyframes ofijan-wm-drift-3 { from { transform: translate(0,0); } to { transform: translate(-8px,-12px); } }
        @keyframes ofijan-wm-drift-4 { from { transform: translate(0,0); } to { transform: translate(14px,4px); } }
        @keyframes ofijan-wm-drift-5 { from { transform: translate(0,0); } to { transform: translate(-12px,-6px); } }
      `}</style>
    </div>
  );
}

export default function ProtectedShortNoteViewer({ noteId }: { noteId: string | number }) {
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const [note, setNote] = useState<ShortNoteDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<number | null>(null);
  const [hidden, setHidden] = useState(false);
  const [strikes, setStrikes] = useState(0);
  const [warned, setWarned] = useState(false);
  const [locked, setLocked] = useState(false);
  const [lockError, setLockError] = useState<string | null>(null);
  const [lockPassword, setLockPassword] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const savedScrollRef = useRef(0);

  // ── Load ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (authLoading) return;
    if (!isLoggedIn) {
      setLoading(false);
      setStatus(401);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    setStatus(null);
    shortNoteAPI
      .get(noteId)
      .then((data) => {
        if (!cancelled) setNote(data);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setStatus(err?.status ?? null);
          setError(err?.message || "Failed to load this short note.");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [noteId, isLoggedIn, authLoading]);

  const flags = note?.protection;
  const copyProtection = flags?.copy_protection !== false;
  const blurOnBlur = flags?.blur_on_focus_loss !== false;
  const watermarkEnabled = flags?.watermark_enabled !== false;
  const watermarkText = flags?.watermark_text || "OFIJAN PROTECTED CONTENT";
  const viewerLabel = flags?.viewer_label || user?.name || "";
  const warnAt = Math.max(1, flags?.escalation_warn_at ?? 3);
  const lockAt = Math.max(warnAt + 1, flags?.escalation_lock_at ?? 5);

  // Violation reporting (server-side audit trail).
  const lastReportRef = useRef<Record<string, number>>({});
  const reportViolation = useCallback(
    (event: string) => {
      if (!note) return;
      const now = Date.now();
      // One report per event type per 10s window keeps the audit trail
      // meaningful without spamming it during repeated attempts.
      if (now - (lastReportRef.current[event] ?? 0) < 10_000) return;
      lastReportRef.current[event] = now;
      shortNoteAPI.reportProtectionEvent(note.id, event);
      setStrikes((prev) => prev + 1);
    },
    [note]
  );

  // Progressive escalation: warn at warnAt strikes, lock at lockAt. Locking
  // is client-side UX; the unlock itself is verified server-side.
  useEffect(() => {
    if (locked) return;
    if (strikes >= lockAt) {
      setLocked(true);
      setWarned(false);
      if (note) shortNoteAPI.reportProtectionEvent(note.id, "escalation_locked");
    } else if (strikes >= warnAt && strikes > 0) {
      setWarned(true);
    }
  }, [strikes, locked, warnAt, lockAt, note]);

  const handleReauthorize = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      if (!note || !lockPassword || unlocking) return;
      setUnlocking(true);
      setLockError(null);
      const ok = await shortNoteAPI.reauthorize(note.id, lockPassword);
      setUnlocking(false);
      if (ok) {
        setLocked(false);
        setWarned(false);
        setStrikes(0);
        setLockPassword("");
        lastReportRef.current = {};
      } else {
        setLockError("Incorrect password - the note stays locked.");
      }
    },
    [note, lockPassword, unlocking]
  );

  // Reset escalation when a different note is opened.
  useEffect(() => {
    setStrikes(0);
    setWarned(false);
    setLocked(false);
    setLockError(null);
  }, [note?.id]);

  // ── Focus/visibility protection (preserves reading position) ───────────
  useEffect(() => {
    if (!blurOnBlur) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") {
        savedScrollRef.current = scrollRef.current?.scrollTop ?? 0;
        setHidden(true);
        reportViolation("focus_loss");
      } else {
        setHidden(false);
      }
    };
    const onBlur = () => {
      setHidden(true);
      reportViolation("focus_loss");
    };
    const onFocus = () => setHidden(false);
    document.addEventListener("visibilitychange", onHide);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    return () => {
      document.removeEventListener("visibilitychange", onHide);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
    };
  }, [blurOnBlur, reportViolation]);

  // Restore reading position when the overlay clears.
  useEffect(() => {
    if (!hidden && scrollRef.current) {
      scrollRef.current.scrollTop = savedScrollRef.current;
    }
  }, [hidden]);

  // ── Copy / context-menu / drag / shortcut deterrence ───────────────────
  useEffect(() => {
    if (!copyProtection) return;
    const root = scrollRef.current;
    if (!root) return;

    const stop = (e: Event) => {
      e.preventDefault();
      if (e.type === "copy" || e.type === "cut") reportViolation("copy_attempt");
    };
    const onKey = (e: KeyboardEvent) => {
      if (!e.ctrlKey && !e.metaKey) {
        if (e.key === "Escape" && hidden) {
          // Leaving the blurred state is an explicit user action - log it.
          setHidden(false);
          reportViolation("escape_blur_attempt");
        }
        return;
      }
      const k = e.key.toLowerCase();
      // copy, cut, select-all, save, print, find-in-page-source helpers
      if (["c", "x", "a", "s", "p"].includes(k)) {
        e.preventDefault();
      }
      if (k === "c" || k === "x") {
        // Overwrite the clipboard so a lingering selection cannot leak.
        navigator.clipboard
          ?.writeText("Protected Ofijan content - copying is disabled.")
          .catch(() => {});
        reportViolation("copy_attempt");
      }
      if (k === "p") reportViolation("print_attempt");
      if (k === "s") reportViolation("save_attempt");
    };

    root.addEventListener("copy", stop);
    root.addEventListener("cut", stop);
    root.addEventListener("dragstart", stop);
    root.addEventListener("contextmenu", stop);
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        // Windows copies the screen to the clipboard on PrintScreen -
        // replace it with an empty string before it can be pasted.
        navigator.clipboard?.writeText("").catch(() => {});
        reportViolation("screenshot_attempt");
      }
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("keyup", onKeyUp);
    return () => {
      root.removeEventListener("copy", stop);
      root.removeEventListener("cut", stop);
      root.removeEventListener("dragstart", stop);
      root.removeEventListener("contextmenu", stop);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("keyup", onKeyUp);
    };
  }, [copyProtection, loading, reportViolation, hidden]);

  // ── Print deterrence ───────────────────────────────────────────────────
  useEffect(() => {
    if (flags?.print_disabled === false) return;
    const style = document.createElement("style");
    style.id = "ofijan-note-print-guard";
    style.textContent =
      "@media print { body * { visibility: hidden !important; } .ofijan-protected-note, .ofijan-protected-note * { visibility: hidden !important; } .ofijan-print-blocked::after { content: 'Printing of protected content is disabled.'; visibility: visible; } }";
    document.head.appendChild(style);
    return () => {
      document.getElementById("ofijan-note-print-guard")?.remove();
    };
  }, [flags?.print_disabled]);

  // Report print attempts from the browser menu (beforeprint covers
  // menu-triggered printing that keydown interception cannot see).
  useEffect(() => {
    const onBeforePrint = () => reportViolation("print_attempt");
    window.addEventListener("beforeprint", onBeforePrint);
    return () => window.removeEventListener("beforeprint", onBeforePrint);
  }, [reportViolation]);

  const sanitizedContent = useMemo(
    // Defense in depth: the backend already sanitizes; sanitize again client-side.
    () => (note?.content ? sanitizeHtml(note.content) : ""),
    [note?.content]
  );

  const handleRetry = useCallback(() => {
    setStatus(null);
    setError(null);
    setLoading(true);
    shortNoteAPI
      .get(noteId)
      .then(setNote)
      .catch((err: any) => {
        setStatus(err?.status ?? null);
        setError(err?.message || "Failed to load this short note.");
      })
      .finally(() => setLoading(false));
  }, [noteId]);

  // ── States ─────────────────────────────────────────────────────────────
  if (loading || authLoading) {
    return (
      <div className="mx-auto max-w-3xl p-6 space-y-4" aria-busy="true">
        <div className="h-8 w-2/3 rounded-lg bg-gray-200 animate-pulse" />
        <div className="h-4 w-full rounded bg-gray-100 animate-pulse" />
        <div className="h-4 w-5/6 rounded bg-gray-100 animate-pulse" />
        <div className="h-40 w-full rounded-xl bg-gray-100 animate-pulse" />
      </div>
    );
  }

  if (status === 401 || (!isLoggedIn && !note)) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <ShieldCheck className="mx-auto h-10 w-10 text-[#594fb6]" />
        <h2 className="mt-3 text-lg font-bold text-gray-900">Sign in to read this note</h2>
        <p className="mt-1 text-sm text-gray-600">
          Short notes are protected content. Sign in with your Ofijan account to continue.
        </p>
        <Link
          href={`/login?redirect=${encodeURIComponent(`/short-notes/${noteId}`)}`}
          className="mt-4 inline-flex items-center justify-center rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4a41a0]"
        >
          Sign In
        </Link>
      </div>
    );
  }

  if (status === 403) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <EyeOff className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-lg font-bold text-gray-900">Premium required</h2>
        <p className="mt-1 text-sm text-gray-600">{error || "This note requires an active subscription."}</p>
        <Link
          href="/pricing"
          className="mt-4 inline-flex items-center justify-center rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white hover:bg-amber-600"
        >
          View Plans
        </Link>
      </div>
    );
  }

  if (status === 404 || (!note && status)) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <BookOpen className="mx-auto h-10 w-10 text-gray-400" />
        <h2 className="mt-3 text-lg font-bold text-gray-900">Note not available</h2>
        <p className="mt-1 text-sm text-gray-600">{error || "This short note doesn't exist or is no longer published."}</p>
        <Link href="/short-notes" className="mt-4 inline-flex items-center text-sm font-bold text-[#594fb6] hover:underline">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to short notes
        </Link>
      </div>
    );
  }

  if (error && !note) {
    return (
      <div className="mx-auto max-w-md p-8 text-center">
        <h2 className="text-lg font-bold text-gray-900">Couldn't load this note</h2>
        <p className="mt-1 text-sm text-gray-600">{error}</p>
        <button
          onClick={handleRetry}
          className="mt-4 rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4a41a0]"
        >
          Retry
        </button>
      </div>
    );
  }

  if (!note) return null;

  if (locked) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <ShieldAlert className="mx-auto h-10 w-10 text-rose-500" />
        <h2 className="mt-3 text-lg font-bold text-gray-900">Note locked</h2>
        <p className="mt-1 text-sm text-gray-600">
          Repeated protection violations were detected. Confirm your account password to continue reading.
        </p>
        <form onSubmit={handleReauthorize} className="mt-5 space-y-3 text-left">
          <input
            type="password"
            value={lockPassword}
            onChange={(e) => setLockPassword(e.target.value)}
            placeholder="Your account password"
            autoComplete="current-password"
            className="w-full rounded-xl border border-gray-300 px-4 py-2.5 text-sm focus:border-[#594fb6] focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30"
            autoFocus
          />
          {lockError && <p className="text-xs font-semibold text-rose-600">{lockError}</p>}
          <button
            type="submit"
            disabled={!lockPassword || unlocking}
            className="w-full rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white transition-colors hover:bg-[#4a41a0] disabled:opacity-50"
          >
            {unlocking ? "Verifying..." : "Unlock note"}
          </button>
        </form>
        <Link href="/short-notes" className="mt-4 inline-flex items-center text-sm font-bold text-[#594fb6] hover:underline">
          <ArrowLeft className="mr-1 h-4 w-4" /> Back to short notes
        </Link>
      </div>
    );
  }

  // ── Viewer ─────────────────────────────────────────────────────────────
  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6">
      {/* Header */}
      <div className="mb-5 flex items-start justify-between gap-4">
        <div>
          <Link href="/short-notes" className="inline-flex items-center text-sm font-semibold text-gray-500 hover:text-[#594fb6]">
            <ArrowLeft className="mr-1 h-4 w-4" /> All short notes
          </Link>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-gray-900 sm:text-3xl">{note.title}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
            {note.course?.name && <span>{note.course.code ? `${note.course.code} · ` : ""}{note.course.name}</span>}
            {note.chapter?.name && <span>· {note.chapter.name}</span>}
            {note.topic?.name && <span>· {note.topic.name}</span>}
            {note.reading?.rating && Number(note.reading.rating) > 0 && (
              <span className="inline-flex items-center gap-1">
                <Star className="h-3 w-3 text-amber-400" /> {Number(note.reading.rating).toFixed(1)}
              </span>
            )}
          </div>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#594fb6]/10 px-3 py-1 text-[11px] font-bold text-[#594fb6]">
          <ShieldCheck className="h-3.5 w-3.5" /> Protected
        </span>
      </div>

      {/* Content surface */}
      <div className="relative overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm dark:border-gray-800 dark:bg-gray-900">
        <div
          ref={scrollRef}
          className={`ofijan-protected-note relative max-h-[75vh] overflow-y-auto px-5 py-6 sm:px-8 sm:py-8 ${
            copyProtection ? "select-none" : ""
          } transition-[filter] duration-150 ${hidden ? "blur-md" : ""}`}
          style={{ WebkitTouchCallout: copyProtection ? "none" : undefined }}
        >
          {watermarkEnabled && viewerLabel && (
            <WatermarkLayer label={viewerLabel} text={watermarkText} />
          )}

          {warned && !locked && (
            <div className="relative z-10 mb-4 flex items-start gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-900" role="alert">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" />
              <p className="text-xs font-semibold">
                Warning: repeated protection violations ({strikes}). The note locks and requires your password at {lockAt}.
              </p>
            </div>
          )}

          {note.description && (
            <p className="mb-4 border-l-4 border-[#594fb6]/30 pl-3 text-sm italic text-gray-600">
              {note.description}
            </p>
          )}

          {sanitizedContent ? (
            <div
              className="prose prose-sm sm:prose-base max-w-none prose-headings:font-bold prose-a:text-[#594fb6]"
              dangerouslySetInnerHTML={{ __html: sanitizedContent }}
            />
          ) : (
            <p className="text-sm italic text-gray-500">
              This note has no readable content yet — check back soon.
            </p>
          )}
        </div>

        {/* Focus-loss overlay (content blurred beneath; position preserved) */}
        {hidden && (
          <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/70 backdrop-blur-[2px] dark:bg-gray-900/70">
            <div className="rounded-2xl bg-white px-6 py-4 text-center shadow-lg dark:bg-gray-800">
              <EyeOff className="mx-auto h-6 w-6 text-[#594fb6]" />
              <p className="mt-2 text-sm font-bold text-gray-900 dark:text-white">Content hidden while you're away</p>
              <p className="text-xs text-gray-500">Your reading position is preserved.</p>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 flex items-center justify-between text-xs text-gray-400">
        <span className="inline-flex items-center gap-1">
          <Eye className="h-3.5 w-3.5" /> {note.reading?.view_count ?? 0} views
        </span>
        <span>Protected content — for your personal study only</span>
      </div>
    </div>
  );
}
