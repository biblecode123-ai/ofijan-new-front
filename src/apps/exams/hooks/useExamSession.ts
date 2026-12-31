"use client";

import { useEffect, useRef, useState } from 'react';
import {
  buildAutosaveEntry,
  saveExamAutosave,
  secondsUntil,
  type AutosaveAnswer,
  type AutosaveExpectation,
  type StorageLike,
} from '@shared/lib/examAutosave';
import {
  applyBatchResponse,
  buildBatchPayload,
  classifySyncError,
  emptyLedger,
  pendingAnswers,
  retryDelayMs,
  unsavedCount,
  type SyncAnswer,
  type SyncLedger,
  type SyncStatus,
} from '@shared/lib/answerSync';
import { apiClient } from '@shared/lib/apiClient';

/** window.localStorage, or null where it is unavailable (SSR, disabled). */
export function browserStorage(): StorageLike | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

/**
 * Seconds left until `deadline` (epoch ms), ticking once a second while
 * `running`. Returns null when there is no deadline (no time limit).
 * `onExpire` fires once per deadline when it is reached while running; it is
 * read through a ref, so it always sees the latest answers.
 */
export function useDeadlineCountdown(
  deadline: number | null,
  running: boolean,
  onExpire?: () => void,
): number | null {
  const [now, setNow] = useState(() => Date.now());
  const onExpireRef = useRef(onExpire);
  useEffect(() => {
    onExpireRef.current = onExpire;
  });
  const firedFor = useRef<number | null>(null);

  useEffect(() => {
    if (deadline === null || !running) return;
    const tick = () => setNow(Date.now());
    const first = setTimeout(tick, 0); // sync `now` right away, then every second
    const t = setInterval(tick, 1000);
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [deadline, running]);

  const secondsLeft = deadline === null ? null : secondsUntil(deadline, now);

  useEffect(() => {
    if (!running || deadline === null || secondsLeft !== 0) return;
    if (firedFor.current === deadline) return;
    firedFor.current = deadline;
    onExpireRef.current?.();
  }, [running, deadline, secondsLeft]);

  return secondsLeft;
}

/**
 * Write the in-progress attempt to localStorage whenever it changes, while
 * `enabled`. Disable it before clearing the entry after a successful submit.
 */
export function useAutosaveWriter(
  enabled: boolean,
  identity: AutosaveExpectation | null,
  state: {
    answers: Record<string | number, AutosaveAnswer | null | undefined>;
    currentIndex: number;
    deadline: number | null;
    extra?: Record<string, unknown>;
  },
): void {
  const payload = enabled && identity ? JSON.stringify({ identity, state }) : null;
  useEffect(() => {
    if (!payload) return;
    const parsed = JSON.parse(payload) as { identity: AutosaveExpectation; state: typeof state };
    saveExamAutosave(browserStorage(), buildAutosaveEntry(parsed.identity, parsed.state, Date.now()));
  }, [payload]);
}

/** mm:ss for a seconds count. */
export const formatClock = (seconds: number): string => {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
};

/**
 * Save answers to the server while the student works (not only at submit).
 *
 * A few seconds after the answers change, and when the tab is hidden or the
 * page is left, the answers that changed since the last accepted save go to
 * POST /student/exams/attempts/{id}/answers/batch. The device autosave stays
 * the fallback; nothing here blocks the UI or the final submit. A 423 (attempt
 * closed / time up) stops saving and leaves it to the page's submit/expiry
 * flow; a refused request (401/403/404/422) stops online saving for the
 * attempt; anything else retries with backoff.
 *
 * Returns the status to show (see syncStatusText).
 */
export function useServerAnswerSync(opts: {
  attemptId: string | number | null | undefined;
  answers: SyncAnswer[];
  /** False while loading, submitting or after completion. */
  enabled: boolean;
  debounceMs?: number;
}): SyncStatus {
  const { attemptId, enabled } = opts;
  const debounceMs = opts.debounceMs ?? 3000;
  const answersKey = JSON.stringify(opts.answers);

  const [status, setStatus] = useState<SyncStatus>('idle');
  const [ledger, setLedger] = useState<SyncLedger>(emptyLedger);

  const latest = useRef({ answers: opts.answers, attemptId, enabled });
  useEffect(() => {
    latest.current = { answers: opts.answers, attemptId, enabled };
  });
  const ledgerRef = useRef<SyncLedger>(emptyLedger());
  const run = useRef({
    inFlight: false,
    again: false,
    failures: 0,
    stopped: false,
    timer: null as ReturnType<typeof setTimeout> | null,
  });
  const flushRef = useRef<(keepalive?: boolean) => Promise<void>>(async () => {});

  useEffect(() => {
    const r = run.current;
    const schedule = (ms: number) => {
      if (r.timer) clearTimeout(r.timer);
      r.timer = setTimeout(() => {
        r.timer = null;
        void flushRef.current();
      }, ms);
    };
    flushRef.current = async (keepalive = false) => {
      const { answers, attemptId: id, enabled: on } = latest.current;
      if (!on || r.stopped || id === null || id === undefined || id === '') return;
      if (r.inFlight) {
        r.again = true;
        return;
      }
      if (r.timer) {
        clearTimeout(r.timer);
        r.timer = null;
      }
      const pending = pendingAnswers(answers, ledgerRef.current);
      if (pending.length === 0) return;
      const payload = buildBatchPayload(pending, ledgerRef.current);
      r.inFlight = true;
      setStatus('saving');
      try {
        const res = await apiClient.student.saveAnswersBatch(id, payload, { keepalive });
        ledgerRef.current = applyBatchResponse(ledgerRef.current, payload.answers, res);
        setLedger(ledgerRef.current);
        r.failures = 0;
        const now = latest.current.answers;
        if (pendingAnswers(now, ledgerRef.current).length > 0) {
          setStatus('pending');
          r.again = true;
        } else {
          setStatus(unsavedCount(now, ledgerRef.current) > 0 ? 'partial' : 'saved');
        }
      } catch (err) {
        const kind = classifySyncError(err);
        if (kind === 'closed') {
          r.stopped = true;
          setStatus('closed');
        } else if (kind === 'rejected') {
          r.stopped = true;
          setStatus('stopped');
        } else {
          r.failures += 1;
          setStatus('offline');
          r.again = false;
          schedule(retryDelayMs(r.failures, kind));
        }
      } finally {
        r.inFlight = false;
        if (r.again && !r.stopped) {
          r.again = false;
          schedule(1000);
        }
      }
    };
    return () => {
      if (r.timer) clearTimeout(r.timer);
      r.timer = null;
    };
  }, []);

  // A new attempt starts with a clean slate.
  const ledgerFor = useRef(attemptId);
  useEffect(() => {
    if (ledgerFor.current === attemptId) return;
    ledgerFor.current = attemptId;
    ledgerRef.current = emptyLedger();
    run.current.stopped = false;
    run.current.failures = 0;
  }, [attemptId]);

  // Debounced save after each change (a failing save keeps its own backoff).
  useEffect(() => {
    const r = run.current;
    if (!enabled || r.stopped) {
      if (r.timer) clearTimeout(r.timer);
      r.timer = null;
      return;
    }
    if (r.failures > 0 && r.timer) return;
    if (r.timer) clearTimeout(r.timer);
    r.timer = setTimeout(() => {
      r.timer = null;
      void flushRef.current();
    }, debounceMs);
  }, [answersKey, enabled, debounceMs]);

  // Save right away when the tab is hidden, the page is left or the
  // connection comes back.
  useEffect(() => {
    if (!enabled) return;
    const onHide = () => {
      if (document.visibilityState === 'hidden') void flushRef.current(true);
    };
    const onPageHide = () => void flushRef.current(true);
    const onOnline = () => void flushRef.current();
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('online', onOnline);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('online', onOnline);
    };
  }, [enabled]);

  if (!enabled && status !== 'closed' && status !== 'stopped') return 'idle';
  if (status === 'closed' || status === 'stopped' || status === 'saving' || status === 'offline') return status;
  // Answers changed since the last save: say so instead of "saved".
  if (pendingAnswers(opts.answers, ledger).length > 0) return 'pending';
  if (status === 'idle') return 'idle';
  return unsavedCount(opts.answers, ledger) > 0 ? 'partial' : 'saved';
}


/**
 * Track active time on the currently displayed exam question.
 * A heartbeat is sent every 15 seconds while the page is visible and the
 * student has interacted within the last five minutes. Hidden tabs and idle
 * periods stop the server-side timer; changing question closes the old one.
 */
export function useQuestionActiveTimeTracking(opts: {
  attemptId: string | number | null | undefined;
  questionId: string | number | null | undefined;
  enabled: boolean;
}): void {
  const { attemptId, questionId, enabled } = opts;

  useEffect(() => {
    if (!enabled || attemptId === null || attemptId === undefined || questionId === null || questionId === undefined) return;

    let lastInteraction = Date.now();
    let lastInteractionEvent = 0;
    let active = false;
    let busy = false;
    let disposed = false;

    const send = async (nextActive: boolean, keepalive = false) => {
      if (disposed || busy || (active === nextActive && !nextActive)) return;
      busy = true;
      try {
        await apiClient.student.recordAttemptQuestionTime(attemptId, questionId, nextActive, keepalive);
        active = nextActive;
      } catch {
        // Tracking is best-effort and must never interrupt the exam or answer sync.
      } finally {
        busy = false;
      }
    };

    const interact = () => {
      const now = Date.now();
      if (now - lastInteractionEvent >= 1000) {
        lastInteractionEvent = now;
        lastInteraction = now;
      }
      if (document.visibilityState === 'visible' && !active) void send(true);
    };

    const heartbeat = () => {
      if (document.visibilityState !== 'visible') {
        void send(false);
        return;
      }
      if (Date.now() - lastInteraction >= 5 * 60 * 1000) {
        void send(false);
        return;
      }
      void send(true);
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        void send(false, true);
      } else {
        lastInteraction = Date.now();
        void send(true);
      }
    };
    const onPageHide = () => void send(false, true);

    void send(true);
    const timer = window.setInterval(heartbeat, 15000);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    window.addEventListener('pointerdown', interact, { passive: true });
    window.addEventListener('keydown', interact);
    window.addEventListener('touchstart', interact, { passive: true });
    window.addEventListener('scroll', interact, { passive: true });

    return () => {
      disposed = true;
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      window.removeEventListener('pointerdown', interact);
      window.removeEventListener('keydown', interact);
      window.removeEventListener('touchstart', interact);
      window.removeEventListener('scroll', interact);
      void apiClient.student.recordAttemptQuestionTime(attemptId, questionId, false, true).catch(() => {});
    };
  }, [attemptId, questionId, enabled]);
}
