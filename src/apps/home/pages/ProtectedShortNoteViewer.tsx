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
  Crown,
  Eye,
  EyeOff,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Star,
} from "lucide-react";
import { readingSessionAPI, shortNoteAPI, type ShortNoteDetail } from "@shared/lib/apiClient";
import { API_BASE_URL } from "@shared/lib/config";
import { sanitizeHtml } from "@shared/lib/sanitize";
import { useAuth } from "@shared/contexts/AuthContext";
import { useStudySession } from "@shared/hooks/useStudySession";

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
  // "Test Your Understanding" quiz state
  const [relatedQuestions, setRelatedQuestions] = useState<any[]>([]);
  const [quizLoading, setQuizLoading] = useState(false);
  const [quizOpen, setQuizOpen] = useState(false);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, string>>({});
  const [quizResults, setQuizResults] = useState<Record<number, { correct: boolean; correctAnswer: string; explanation: string }>>({});

  // ── Study Session Tracking ─────────────────────────────────────────────
  const [sessionId, setSessionId] = useState<number | null>(null);
  const sessionRef = useRef<number | null>(null);

  // Initialize session (non-blocking telemetry; database or backend 500 errors must never crash the viewer)
  useEffect(() => {
    if (!note || !isLoggedIn) return;

    readingSessionAPI
      .start(note.id)
      .then((res) => {
        if (res?.id || res?.data?.id) {
          const id = res?.id || res?.data?.id;
          setSessionId(id);
          sessionRef.current = id;
        }
      })
      .catch((err) => {
        console.warn('[ShortNote] Non-fatal reading session start error:', err);
      });
  }, [note?.id, isLoggedIn]);

  // Heartbeat & Visibility Logic
  useEffect(() => {
    if (!sessionId) return;

    let secondsActive = 0;
    const interval = setInterval(() => {
      // Only count if page is visible and not hidden
      if (document.visibilityState === 'visible' && !hidden) {
        secondsActive += 30;
        
        // Send heartbeat (fail-safe)
        readingSessionAPI.heartbeat(sessionId, 30).catch(() => {});
      }
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [sessionId, hidden]);

  // End session on unmount
  useEffect(() => {
    return () => {
      if (sessionRef.current) {
        readingSessionAPI.end(sessionRef.current, 0).catch(() => {});
      }
    };
  }, []);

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
    setNote(null);
    setDocUrl(null);
    setDocError(null);
    setDocErrorStatus(null);
    setDocErrorMessage(null);
    setSessionId(null);
    sessionRef.current = null;

    console.log('[ShortNote] Loading note:', noteId, 'User premium status:', user?.is_premium);
    shortNoteAPI
      .get(noteId)
      .then((data) => {
        if (!cancelled) {
          console.log('[ShortNote] Note loaded successfully:', data);
          setNote(data);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          console.error('[ShortNote] Error loading note:', err);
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
  }, [noteId, isLoggedIn, authLoading, user?.is_premium]);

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
    // Reset quiz state when switching notes.
    setRelatedQuestions([]);
    setQuizOpen(false);
    setQuizAnswers({});
    setQuizResults({});
  }, [note?.id]);

  // Fetch related questions when the quiz section is first opened.
  useEffect(() => {
    if (!quizOpen || !note || relatedQuestions.length > 0 || quizLoading) return;
    setQuizLoading(true);
    shortNoteAPI
      .relatedQuestions(note.id, 10)
      .then((res: any) => setRelatedQuestions(res?.data || []))
      .catch(() => setRelatedQuestions([]))
      .finally(() => setQuizLoading(false));
  }, [quizOpen, note?.id]);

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

  /**
   * PDF / document notes open as a full-page reader: the material IS the
   * page. Slim header (back, title, protected badge), then the document
   * filling the entire viewport underneath — no max-width column, no
   * height cap, no quiz section competing with it.
   */
  const isFullPageDoc =
    !!note &&
    !sanitizedContent &&
    ["pdf", "document", "doc", "docx", "ppt", "pptx"].includes(
      (note.material_type || "").toLowerCase()
    );

  /**
   * The stream endpoint is Bearer-gated, and iframes cannot send auth
   * headers — so fetch the bytes with the token ourselves and embed the
   * resulting blob: URL. (streamUrl()'s ?token= has no server-side support
   * and would leak the token into history/logs anyway.)
   */
  const [docUrl, setDocUrl] = useState<string | null>(null);
  const [docError, setDocError] = useState<string | null>(null);
  const [docErrorStatus, setDocErrorStatus] = useState<number | null>(null);
  const [docErrorMessage, setDocErrorMessage] = useState<string | null>(null);
  const [docLoading, setDocLoading] = useState(false);

  const handleRetryDoc = useCallback(async () => {
    if (!note) return;
    setDocLoading(true);
    setDocError(null);
    setDocErrorStatus(null);
    setDocErrorMessage(null);
    try {
      const res = await shortNoteAPI.fetchDocumentBlob(note.id);
      if (res.blob) {
        const url = URL.createObjectURL(res.blob);
        setDocUrl(url);
      } else {
        setDocErrorStatus(res.status ?? 500);
        setDocErrorMessage(res.error ?? null);
        if (res.status === 403 || (!user?.is_premium && (note.audience === 'premium' || res.status === 403))) {
          setDocError(res.error || "This note requires an active subscription.");
        } else {
          setDocError(res.error || "This document could not be loaded. Check your connection and subscription, then try again.");
        }
      }
    } catch (err: any) {
      setDocErrorStatus(err?.status ?? 500);
      setDocErrorMessage(err?.message ?? null);
      setDocError(err?.message || "Failed to load this document.");
    } finally {
      setDocLoading(false);
    }
  }, [note, user?.is_premium]);

  useEffect(() => {
    if (!isFullPageDoc && note?.material_type !== 'pdf') return;
    if (!note) return;
    let revoke: string | null = null;
    let cancelled = false;

    setDocLoading(true);
    setDocUrl(null);
    setDocError(null);
    setDocErrorStatus(null);
    setDocErrorMessage(null);

    shortNoteAPI
      .fetchDocumentBlob(note.id)
      .then((res) => {
        if (cancelled) return;
        if (res.blob) {
          revoke = URL.createObjectURL(res.blob);
          setDocUrl(revoke);
        } else {
          setDocErrorStatus(res.status ?? 500);
          setDocErrorMessage(res.error ?? null);
          if (res.status === 403 || (!user?.is_premium && (note.audience === 'premium' || res.status === 403))) {
            setDocError(res.error || "This note requires an active subscription.");
          } else {
            setDocError(res.error || "This document could not be loaded. Check your connection and subscription, then try again.");
          }
        }
      })
      .catch((err: any) => {
        if (cancelled) return;
        setDocErrorStatus(err?.status ?? 500);
        setDocErrorMessage(err?.message ?? null);
        setDocError(err?.message || "Failed to load this document.");
      })
      .finally(() => {
        if (!cancelled) setDocLoading(false);
      });

    return () => {
      cancelled = true;
      if (revoke) URL.revokeObjectURL(revoke);
    };
  }, [isFullPageDoc, note?.id, note?.material_type, user?.is_premium]);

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

  // Submit a single quiz answer via the per-question endpoint.
  const handleQuizAnswer = useCallback(
    async (questionId: number, selectedText: string) => {
      setQuizAnswers((prev) => ({ ...prev, [questionId]: selectedText }));
      try {
        const res = await fetch(`/api/questions/${questionId}/submit-answer`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${typeof window !== "undefined" ? localStorage.getItem("token") : ""}`,
          },
          body: JSON.stringify({ selectedAnswer: selectedText }),
        });
        const data = await res.json();
        setQuizResults((prev) => ({
          ...prev,
          [questionId]: {
            correct: data.isCorrect ?? false,
            correctAnswer: data.correctAnswer ?? "",
            explanation: data.explanation ?? "",
          },
        }));
      } catch {
        setQuizResults((prev) => ({
          ...prev,
          [questionId]: {
            correct: false,
            correctAnswer: "",
            explanation: "Could not check this answer.",
          },
        }));
      }
    },
    [],
  );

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

  // ── Full-page document reader (pdf / docx materials) ────────────────────
  if (isFullPageDoc) {
    return (
      <div className="fixed inset-0 z-50 flex flex-col bg-gray-100">
        <header className="flex shrink-0 items-center justify-between gap-3 bg-white border-b border-gray-200 px-4 sm:px-6 py-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/short-notes"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-[#594fb6] shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
              <span className="hidden sm:inline">All short notes</span>
            </Link>
            <span className="hidden md:inline text-gray-300" aria-hidden>
              /
            </span>
            <h1 className="truncate text-base sm:text-lg font-extrabold text-gray-900">
              {note.title}
            </h1>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <a
              href={docUrl ?? "#"}
              target="_blank"
              rel="noopener noreferrer"
              aria-disabled={!docUrl}
              className={`inline-flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-xs font-bold text-gray-600 hover:border-[#594fb6]/40 hover:text-[#594fb6] transition-colors ${docUrl ? "" : "pointer-events-none opacity-50"}`}
            >
              <BookOpen className="h-3.5 w-3.5" /> Open in new tab
            </a>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#594fb6]/10 px-3 py-1 text-[11px] font-bold text-[#594fb6]">
              <ShieldCheck className="h-3.5 w-3.5" /> Protected
            </span>
          </div>
        </header>
        {docError ? (
          <div className="flex flex-1 items-center justify-center p-6 sm:p-8 text-center">
            {docErrorStatus === 403 || (!user?.is_premium && (note.audience === 'premium' || docErrorStatus === 403)) ? (
              <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-white border border-amber-200 shadow-md dark:bg-gray-800 dark:border-amber-900/50">
                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-500 dark:bg-amber-500/20">
                  <Crown className="h-7 w-7" />
                </div>
                <span className="mt-3 inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-800 dark:bg-amber-900/50 dark:text-amber-200">
                  Premium Content
                </span>
                <h2 className="mt-3 text-xl font-extrabold text-gray-900 dark:text-white">
                  Premium Required
                </h2>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  {docErrorMessage || "This document requires an active Ofijan Premium subscription. Upgrade today to unlock full access to all protected study materials, notes, and past exam solutions."}
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <Link
                    href="/student/premium"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-amber-600 transition-colors"
                  >
                    <Crown className="h-4 w-4" /> Upgrade to Premium
                  </Link>
                  <Link
                    href="/pricing"
                    className="inline-flex w-full sm:w-auto items-center justify-center rounded-xl border border-gray-300 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-gray-800 transition-colors"
                  >
                    View Plans
                  </Link>
                </div>
                <div className="mt-4 flex items-center justify-center gap-4 text-xs">
                  <button
                    onClick={handleRetryDoc}
                    className="inline-flex items-center gap-1 font-semibold text-[#594fb6] hover:underline"
                  >
                    <RefreshCw className="h-3.5 w-3.5" /> Try Again
                  </button>
                  <span className="text-gray-300">•</span>
                  <Link
                    href="/short-notes"
                    className="inline-flex items-center gap-1 font-semibold text-gray-500 hover:underline"
                  >
                    <ArrowLeft className="h-3.5 w-3.5" /> Back to short notes
                  </Link>
                </div>
              </div>
            ) : (
              <div className="max-w-md mx-auto p-6 sm:p-8 rounded-2xl bg-white border border-gray-200 shadow-sm dark:bg-gray-800 dark:border-gray-700">
                <ShieldAlert className="mx-auto h-12 w-12 text-rose-500" />
                <h2 className="mt-3 text-lg font-bold text-gray-900 dark:text-white">
                  Couldn't load document
                </h2>
                <p className="mt-2 text-sm text-gray-600 dark:text-gray-300">
                  {docErrorMessage || docError}
                </p>
                <div className="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
                  <button
                    onClick={handleRetryDoc}
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-1.5 rounded-xl bg-[#594fb6] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#4a41a0] transition-colors"
                  >
                    <RefreshCw className="h-4 w-4" /> Retry
                  </button>
                  <Link
                    href="/short-notes"
                    className="inline-flex w-full sm:w-auto items-center justify-center gap-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm font-semibold text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4" /> Back to short notes
                  </Link>
                </div>
              </div>
            )}
          </div>
        ) : docUrl ? (
          <iframe src={docUrl} className="min-h-0 w-full flex-1" title={note.title} allow="fullscreen" />
        ) : (
          <div className="flex flex-1 items-center justify-center">
            <div className="h-10 w-10 animate-spin rounded-full border-4 border-[#594fb6] border-t-transparent" />
          </div>
        )}
      </div>
    );
  }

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
          ) : note?.material_type === 'pdf' ? (
            /* PDF-only note: embed the file inline via auth-gated blob or fallback stream. */
            docUrl ? (
              <div className="rounded-xl overflow-hidden border border-gray-200">
                <iframe
                  src={docUrl}
                  className="w-full h-[80vh] min-h-[500px]"
                  title={note.title}
                  allow="fullscreen"
                />
              </div>
            ) : docError ? (
              <div className="p-8 text-center bg-gray-50 dark:bg-gray-800/50 rounded-xl border border-gray-200 dark:border-gray-700">
                {docErrorStatus === 403 || (!user?.is_premium && (note.audience === 'premium' || docErrorStatus === 403)) ? (
                  <div className="max-w-md mx-auto">
                    <Crown className="mx-auto h-8 w-8 text-amber-500 mb-2" />
                    <h3 className="text-base font-bold text-gray-900 dark:text-white">Premium Required</h3>
                    <p className="mt-1 text-xs text-gray-600 dark:text-gray-300 mb-4">
                      {docErrorMessage || "This document requires an active subscription."}
                    </p>
                    <div className="flex items-center justify-center gap-3">
                      <Link
                        href="/student/premium"
                        className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-4 py-2 text-xs font-bold text-white hover:bg-amber-600"
                      >
                        <Crown className="w-3.5 h-3.5" /> Upgrade to Premium
                      </Link>
                      <button
                        onClick={handleRetryDoc}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                      >
                        <RefreshCw className="w-3.5 h-3.5" /> Retry
                      </button>
                    </div>
                  </div>
                ) : (
                  <div>
                    <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-4">{docError}</p>
                    <button
                      onClick={handleRetryDoc}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#594fb6] px-4 py-2 text-xs font-bold text-white hover:bg-[#4a41a0]"
                    >
                      <RefreshCw className="w-3.5 h-3.5" /> Retry
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="flex items-center justify-center p-12">
                <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#594fb6] border-t-transparent" />
              </div>
            )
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

      {/* ── Active Study Time Indicator ────────────────────────────────── */}
      {sessionId && (
        <div className="mt-3 flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Reading
          </span>
          <span className="text-gray-500">Study time tracked</span>
        </div>
      )}

      {/* ── Test Your Understanding ────────────────────────────────────── */}
      <div className="mt-8 border-t border-gray-200 pt-6">
        <button
          onClick={() => setQuizOpen(!quizOpen)}
          className="flex items-center gap-2 text-sm font-bold text-[#594fb6] hover:text-[#4a41a0] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
          </svg>
          {quizOpen ? "Hide quiz" : "Test your understanding"}
        </button>

        {quizOpen && (
          <div className="mt-4 space-y-6">
            {quizLoading ? (
              <div className="flex items-center gap-2 text-sm text-gray-500">
                <div className="w-4 h-4 border-2 border-[#594fb6] border-t-transparent rounded-full animate-spin" />
                Loading related questions…
              </div>
            ) : relatedQuestions.length === 0 ? (
              <p className="text-sm text-gray-500 italic">
                No related questions found for this note yet.
              </p>
            ) : (
              <>
                <p className="text-xs text-gray-500">
                  {relatedQuestions.length} question{relatedQuestions.length !== 1 ? "s" : ""} related to this note. Select an answer to check your understanding.
                </p>
                {relatedQuestions.map((q: any, idx: number) => {
                  const selected = quizAnswers[q.id];
                  const result = quizResults[q.id];
                  return (
                    <div key={q.id} className="bg-gray-50 rounded-xl p-5 border border-gray-200">
                      <p className="text-sm font-semibold text-gray-900 mb-3">
                        <span className="text-[#594fb6]">Q{idx + 1}.</span> {q.question_text}
                      </p>
                      <div className="space-y-2">
                        {q.options?.map((opt: any) => {
                          const isResult = !!result;
                          const isCorrectOpt = isResult && result.correctAnswer === opt.option_text;
                          const isSelected = selected === opt.option_text;
                          let optClass = "bg-white border-gray-200 hover:border-[#594fb6]/40";
                          if (isResult) {
                            if (isCorrectOpt) optClass = "bg-emerald-50 border-emerald-300";
                            else if (isSelected && !result.correct) optClass = "bg-red-50 border-red-300";
                            else optClass = "bg-gray-50 border-gray-200 opacity-60";
                          } else if (isSelected) {
                            optClass = "bg-[#594fb6]/10 border-[#594fb6]";
                          }
                          return (
                            <button
                              key={opt.id}
                              onClick={() => !isResult && handleQuizAnswer(q.id, opt.option_text)}
                              disabled={isResult}
                              className={`w-full text-left px-4 py-2.5 rounded-lg border text-sm transition-all ${optClass} ${isResult ? "cursor-default" : "cursor-pointer"}`}
                            >
                              {opt.option_text}
                            </button>
                          );
                        })}
                      </div>
                      {result && (
                        <div className={`mt-3 p-3 rounded-lg text-xs ${result.correct ? "bg-emerald-50 text-emerald-800" : "bg-amber-50 text-amber-800"}`}>
                          <span className="font-bold">{result.correct ? "✓ Correct" : "✗ Incorrect"}</span>
                          {result.explanation && (
                            <p className="mt-1 text-gray-700">{result.explanation}</p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
