"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { quizEngineApi } from "@shared/lib/apiClient";
import type { QuizEngineAttempt } from "@shared/lib/apiTypes";

// ============================================================================
// Server-authoritative dual-timer quiz engine.
//
// RULES (from the product spec):
// 1. Timers are computed from backend `server_time` + `expires_at` returned in
//    each payload. NEVER derive "remaining" from the local wall clock.
// 2. The ticker is anchored to `performance.now()` (a monotonic clock immune to
//    system-clock changes) starting from the server's `remaining_seconds`, so
//    adjusting the computer clock cannot extend the quiz.
// 3. On refresh / tab refocus we re-fetch the attempt and re-anchor — the timer
//    never restarts from the duration.
// ============================================================================

export type QuizEngineStatus = "loading" | "in_progress" | "submitted" | "expired" | "conflict" | "error";

export type WarningLevel = "normal" | "warning" | "critical";

/** Local backup of the answer map, keyed by attempt id (survives refresh/offline). */
const LS_ANSWERS_PREFIX = "quiz_engine_answers_";
/** Multi-tab session claim key. */
const LS_SESSION_PREFIX = "quiz_engine_session_";

interface SessionClaim {
  token: string;
  claimedAt: number;
}

interface UseQuizEngineOptions {
  /** Called after the attempt is finalised server-side (expiry or manual submit). */
  onSubmitted?: (attemptId: string) => void;
}

/**
 * Normalized question shape used by the player UI.
 *
 * The backend returns { id, order_number, options: [{ id, label, text }] }
 * (QuizService::questionsPayload); we normalize once at fetch time so the
 * rest of the app speaks a single contract.
 */
export interface QuizPlayerQuestion {
  question_id: number;
  question_text: string;
  question_type: string;
  position: number;
  options: { option_id: number; option_text: string }[];
}

/** Normalize the backend questions payload into the player contract. */
export function normalizeQuestions(raw: unknown): QuizPlayerQuestion[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q: any, i: number) => ({
      question_id: Number(q?.id ?? q?.question_id ?? 0),
      question_text: String(q?.question_text ?? ""),
      question_type: String(q?.question_type ?? "mcq"),
      position: Number(q?.order_number ?? q?.position ?? i + 1),
      options: Array.isArray(q?.options)
        ? q.options.map((o: any, j: number) => ({
            option_id: Number(o?.id ?? o?.option_id ?? j),
            option_text: String(o?.text ?? o?.option_text ?? ""),
          }))
        : [],
    }))
    .filter(q => q.question_id > 0);
}

export function useQuizEngine(attemptId: string | null, options?: UseQuizEngineOptions) {
  const [attempt, setAttempt] = useState<QuizEngineAttempt | null>(null);
  const [questions, setQuestions] = useState<QuizPlayerQuestion[]>([]);
  const [status, setStatus] = useState<QuizEngineStatus>("loading");
  const [error, setError] = useState<string | null>(null);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [remainingMs, setRemainingMs] = useState<number | null>(null);
  const [offline, setOffline] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [expiredOverlay, setExpiredOverlay] = useState(false);

  // Refs that must not recreate the ticker / cause duplicate sends.
  const attemptRef = useRef<QuizEngineAttempt | null>(null);
  const answersRef = useRef<Record<number, number>>({});
  /** Seconds spent per question, mirrored in a ref for the submit payload. */
  const [timeSpent, setTimeSpent] = useState<Record<number, number>>({});
  const timeSpentRef = useRef<Record<number, number>>({});
  /** Clock for the question currently on screen (per-question timing). */
  const activeQuestionRef = useRef<number | null>(null);
  const activeQuestionStartedAtRef = useRef<number | null>(null);
  const submittingRef = useRef(false);
  const expiredRef = useRef(false);
  const sessionTokenRef = useRef<string | null>(null);
  // Ticker anchor: server-authoritative remaining ms captured at fetch time,
  // elapsed via performance.now() so clock tampering can't extend the quiz.
  const anchorRef = useRef<{ remainingMs: number; at: number } | null>(null);
  const onSubmittedRef = useRef(options?.onSubmitted);
  onSubmittedRef.current = options?.onSubmitted;

  const lsAnswersKey = attemptId ? `${LS_ANSWERS_PREFIX}${attemptId}` : null;
  const lsSessionKey = attemptId ? `${LS_SESSION_PREFIX}${attemptId}` : null;

  // ── Multi-tab conflict detection ─────────────────────────────────────────
  useEffect(() => {
    if (!attemptId || !lsSessionKey) return;
    const myToken = typeof crypto !== "undefined" && "randomUUID" in crypto
      ? crypto.randomUUID()
      : `tab-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    sessionTokenRef.current = myToken;

    const claim = (): void => {
      const existingRaw = localStorage.getItem(lsSessionKey);
      if (existingRaw) {
        try {
          const existing = JSON.parse(existingRaw) as SessionClaim;
          if (existing.token !== myToken) {
            // Another tab has this attempt open — restrict duplicate work.
            setStatus("conflict");
            setError("This quiz is already open in another tab. Close the other tab to continue here.");
            return;
          }
        } catch {
          // Corrupt claim — overwrite below.
        }
      }
      localStorage.setItem(lsSessionKey, JSON.stringify({ token: myToken, claimedAt: Date.now() } satisfies SessionClaim));
    };

    const handleStorage = (e: StorageEvent): void => {
      if (e.key === lsSessionKey) {
        const raw = e.newValue;
        if (raw) {
          try {
            const other = JSON.parse(raw) as SessionClaim;
            if (other.token !== sessionTokenRef.current) {
              setStatus("conflict");
              setError("This quiz is already open in another tab. Close the other tab to continue here.");
            }
          } catch {
            /* ignore corrupt entries */
          }
        }
      }
    };

    claim();
    window.addEventListener("storage", handleStorage);

    return () => {
      window.removeEventListener("storage", handleStorage);
      // Release our claim on unmount.
      try {
        const raw = localStorage.getItem(lsSessionKey);
        if (raw) {
          const mine = JSON.parse(raw) as SessionClaim;
          if (mine.token === sessionTokenRef.current) localStorage.removeItem(lsSessionKey);
        }
      } catch {
        /* ignore */
      }
    };
  }, [attemptId, lsSessionKey]);

  // ── Offline detection ────────────────────────────────────────────────────
  useEffect(() => {
    const onOffline = () => setOffline(true);
    const onOnline = () => {
      setOffline(false);
    };
    setOffline(typeof navigator !== "undefined" && navigator.onLine === false);
    window.addEventListener("offline", onOffline);
    window.addEventListener("online", onOnline);
    return () => {
      window.removeEventListener("offline", onOffline);
      window.removeEventListener("online", onOnline);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const persistAnswers = useCallback((map: Record<number, number>) => {
    if (!lsAnswersKey) return;
    try {
      localStorage.setItem(lsAnswersKey, JSON.stringify({ answers: map, savedAt: Date.now() }));
    } catch {
      /* storage full / private mode — best effort */
    }
  }, [lsAnswersKey]);


  /** Load (or re-load) the attempt from the server — the ONLY source of truth. */
  const load = useCallback(async (): Promise<QuizEngineAttempt | null> => {
    if (!attemptId) return null;
    setError(null);
    try {
      const res = (await quizEngineApi.getAttempt(attemptId)) as { data: QuizEngineAttempt };
      const data = res?.data ?? (res as unknown as QuizEngineAttempt);
      attemptRef.current = data;
      setAttempt(data);

      // Normalize the backend's raw question payload (id / order_number /
      // options[{id,text}]) into the player contract once, at the boundary.
      setQuestions(normalizeQuestions((data as unknown as { questions?: unknown }).questions));

      if (data.status === "submitted") {
        setStatus("submitted");
        setExpiredOverlay(false);
        return data;
      }
      if (data.status === "expired") {
        setStatus("expired");
        setExpiredOverlay(true);
        expiredRef.current = true;
        return data;
      }

      // Restore the answer map from local backup (the server view does not
      // echo answers back, so localStorage is the refresh-recovery source).
      let restored: Record<number, number> = {};
      if (lsAnswersKey) {
        try {
          const raw = localStorage.getItem(lsAnswersKey);
          if (raw) {
            const parsed = JSON.parse(raw) as { answers?: Record<number, number> };
            if (parsed.answers) restored = parsed.answers;
          }
        } catch {
          /* ignore */
        }
      }
      answersRef.current = restored;
      setAnswers(restored);

      // Anchor the attempt timer to the server's authoritative remaining time.
      // performance.now() is monotonic — changing the OS clock has no effect.
      anchorRef.current = {
        remainingMs: data.remaining_seconds * 1000,
        at: performance.now(),
      };
      setRemainingMs(data.remaining_seconds * 1000);
      setStatus("in_progress");
      return data;
    } catch (e) {
      setStatus("error");
      setError(e instanceof Error ? e.message : "Failed to load attempt");
      return null;
    }
  }, [attemptId, lsAnswersKey]);

  // Initial load + refresh recovery (page refresh, tab refocus).
  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const onVisibility = () => {
      // Re-anchor from the server when the student returns to the tab — the
      // timer must NOT restart; it picks up the authoritative remaining time.
      if (document.visibilityState === "visible" && status === "in_progress") {
        void load();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [load, status]);

  // ── Ticker ───────────────────────────────────────────────────────────────
  useEffect(() => {
    if (status !== "in_progress") return;
    const tick = () => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const elapsedMs = performance.now() - anchor.at;
      const next = Math.max(0, Math.round(anchor.remainingMs - elapsedMs));
      setRemainingMs(next);
      if (next <= 0 && !expiredRef.current) {
        expiredRef.current = true;
        setExpiredOverlay(true);
        void doSubmit(true);
      }
    };
    const id = window.setInterval(tick, 250);
    tick();
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status]);

  const warningLevel: WarningLevel =
    remainingMs === null || remainingMs > 5 * 60 * 1000
      ? "normal"
      : remainingMs > 60 * 1000
        ? "warning"
        : "critical";

  // ── Answer selection ─────────────────────────────────────────────────────
  //
  // IMPORTANT: answers are LOCAL-ONLY until final submission. The backend's
  // quiz contract is submit-all-at-once — POSTing to /submit mid-quiz would
  // finalize and grade the attempt (and award XP) on the first click.
  // localStorage mirrors the map for refresh/offline recovery.
  const selectAnswer = useCallback((questionId: number, selectedOptionId: number) => {
    const current = answersRef.current;
    if (current[questionId] === selectedOptionId) return;
    const next = { ...current, [questionId]: selectedOptionId };
    answersRef.current = next;
    setAnswers(next);
    persistAnswers(next);
  }, [persistAnswers]);

  /** Start (or restart) the per-question clock when the visible question changes. */
  const focusQuestion = useCallback((questionId: number | null) => {
    // Close out the previous question's timer first.
    if (activeQuestionRef.current !== null && activeQuestionStartedAtRef.current !== null) {
      const prevId = activeQuestionRef.current;
      const elapsed = Math.round((performance.now() - activeQuestionStartedAtRef.current) / 1000);
      if (elapsed > 0) {
        const prev = timeSpentRef.current[prevId] ?? 0;
        const nextTimes = { ...timeSpentRef.current, [prevId]: prev + elapsed };
        timeSpentRef.current = nextTimes;
        setTimeSpent(nextTimes);
      }
    }
    activeQuestionRef.current = questionId;
    activeQuestionStartedAtRef.current = questionId !== null ? performance.now() : null;
  }, []);

  const doSubmit = useCallback(async (fromExpiry = false) => {
    const attempt = attemptRef.current;
    if (!attempt || submittingRef.current || expiredRef.current && !fromExpiry) return;
    if (status === "conflict") return;
    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);

    // Build the full answer list from the authoritative local map and submit
    // it in ONE request — the only path that grades the attempt. Skipped
    // questions are simply absent (the backend counts them as skipped).
    // Close the active question's timer so its final seconds are counted.
    focusQuestion(null);
    const answerList = Object.entries(answersRef.current).map(([questionId, selectedOptionId]) => ({
      question_id: Number(questionId),
      selected_option_id: selectedOptionId,
      // Per-question timing powers the results page's avg-time metric; NULL
      // server-side when absent, so omitted entries are harmless.
      ...(timeSpentRef.current[Number(questionId)]
        ? { time_taken_seconds: timeSpentRef.current[Number(questionId)] }
        : {}),
    }));

    try {
      await quizEngineApi.submit(attempt.id, answerList);
      setStatus("submitted");
      onSubmittedRef.current?.(attempt.id);
    } catch (e) {
      setSubmitError(e instanceof Error ? e.message : "Failed to submit quiz");
      setStatus("in_progress");
      submittingRef.current = false;
      setSubmitting(false);
      setExpiredOverlay(false);
    }
  }, [status]);

  const retry = useCallback(() => {
    void load();
  }, [load]);

  return {
    attempt,
    /** Normalized player questions — the single contract the UI consumes. */
    questions,
    status,
    error,
    answers,
    /** Seconds spent per question (drives the results avg-time metric). */
    timeSpent,
    remainingMs,
    remainingSeconds: remainingMs === null ? null : Math.ceil(remainingMs / 1000),
    warningLevel,
    offline,
    submitting,
    submitError,
    expiredOverlay,
    selectAnswer,
    focusQuestion,
    submit: () => doSubmit(false),
    retry,
  };
}

/**
 * Server-anchored countdown for the 24h availability window shown on the quiz
 * list page. Driven by the backend's `remaining_availability` + monotonic
 * `performance.now()` — never the local clock.
 */
export function useAvailabilityCountdown(initialRemainingSeconds: number | null) {
  const [remainingSec, setRemainingSec] = useState<number | null>(initialRemainingSeconds);
  const anchorRef = useRef<{ remainingMs: number; at: number } | null>(null);

  useEffect(() => {
    if (initialRemainingSeconds === null) {
      setRemainingSec(null);
      anchorRef.current = null;
      return;
    }
    setRemainingSec(initialRemainingSeconds);
    anchorRef.current = { remainingMs: initialRemainingSeconds * 1000, at: performance.now() };

    const id = window.setInterval(() => {
      const anchor = anchorRef.current;
      if (!anchor) return;
      const elapsedMs = performance.now() - anchor.at;
      setRemainingSec(Math.max(0, Math.ceil((anchor.remainingMs - elapsedMs) / 1000)));
    }, 500);
    return () => window.clearInterval(id);
  }, [initialRemainingSeconds]);

  return remainingSec;
}

/** "05h 12m 30s" / "03m 05s" / "42s" formatting for countdowns. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = s % 60;
  if (h > 0) return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  if (m > 0) return `${String(m).padStart(2, "0")}m ${String(sec).padStart(2, "0")}s`;
  return `${String(sec).padStart(2, "0")}s`;
}

/** MM:SS for the in-quiz attempt timer. */
export function formatTimer(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, "0")}:${String(sec).padStart(2, "0")}`;
}
