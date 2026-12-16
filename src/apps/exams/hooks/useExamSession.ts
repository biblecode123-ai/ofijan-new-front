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
