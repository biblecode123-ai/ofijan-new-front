"use client";

import React, { useEffect, useRef } from 'react';
import Link from 'next/link';
import { Check, Flame, Loader2, X, Zap } from 'lucide-react';
import type { GamingPoints, GamingVerdict } from '@shared/lib/gamingScore';
import { timeBonusActive } from '@shared/lib/gamingScore';
import type { SyncStatus } from '@shared/lib/answerSync';
import {
  answerSegments,
  matchOptionIndex,
  optionIndexForKey,
  optionKey,
  timerFraction,
  tileTone,
  verdictTally,
  type SegmentState,
} from '@shared/lib/gameScreen';
import { formatClock } from '@apps/exams/hooks/useExamSession';
import AnswerSyncStatus from '@apps/exams/components/AnswerSyncStatus';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import LazyMathText from '@apps/exams/components/LazyMathText';

/**
 * The quiz game screen (gaming mode). Presentational only: every answer,
 * check, save and submit goes through the callbacks the page passes in, so
 * the game's logic lives in one place (student/exam/[id]/gaming/page.tsx).
 */

const FOCUS_RING = 'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary';

export type GameScreenResult = GamingPoints & {
  verdict: GamingVerdict;
  correctAnswer?: string | null;
  explanation?: string | null;
};

export interface GameScreenQuestion {
  id: number;
  type: string;
  question: string;
  options?: string[];
  points: number;
}

export interface GameScreenProps {
  title: string;
  questions: GameScreenQuestion[];
  currentIndex: number;
  /** The real number of questions in the quiz (may exceed those loaded). */
  totalQuestions: number;
  answers: Record<number, string>;
  scored: Record<number, GameScreenResult | undefined>;
  score: number;
  streak: number;
  timeBonusTotal: number;
  secondsLeft: number | null;
  /** True once the timer is armed and the quiz has no time limit. */
  noTimeLimit: boolean;
  totalSeconds: number;
  checking: boolean;
  completing: boolean;
  submitError: string | null;
  syncStatus: SyncStatus;
  onSelect: (questionId: number, answer: string) => void;
  onCheck: () => void;
  onNext: () => void;
}

const optionsFor = (q: GameScreenQuestion): string[] =>
  q.type === 'true_false' ? ['true', 'false'] : q.type === 'multiple_choice' ? (q.options ?? []) : [];

const SEGMENT_CLASS: Record<SegmentState, string> = {
  correct: 'bg-gold',
  wrong: 'bg-arena-line',
  unknown: 'bg-arena-line',
  current: 'bg-white',
  todo: 'bg-arena-raised',
};

/** Ring timer geometry (viewBox 128). */
const RING_R = 56;
const RING_C = 2 * Math.PI * RING_R;

const FOCUS_RING_LIGHT = 'focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white';

/** The four answer-tile tones (see tileTone), plus the muted look after an answer is checked. */
const TONES = [
  { tile: 'bg-primary text-white', key: 'bg-white text-primary', badge: 'bg-white text-ink' },
  { tile: 'bg-gold text-ink', key: 'bg-ink text-gold', badge: 'bg-ink text-white' },
  { tile: 'bg-arena-deep text-white', key: 'bg-white text-arena-deep', badge: 'bg-white text-ink' },
  { tile: 'bg-line text-ink', key: 'bg-ink text-white', badge: 'bg-ink text-white' },
] as const;
const MUTED = { tile: 'bg-arena-raised text-arena-soft', key: 'bg-arena-deep text-arena-soft' } as const;

export default function GameScreen(props: GameScreenProps) {
  const {
    title,
    questions,
    currentIndex,
    totalQuestions,
    answers,
    scored,
    score,
    streak,
    timeBonusTotal,
    secondsLeft,
    noTimeLimit,
    totalSeconds,
    checking,
    completing,
    submitError,
    syncStatus,
    onSelect,
    onCheck,
    onNext,
  } = props;

  const question = questions[currentIndex];
  const options = question ? optionsFor(question) : [];
  const result = question ? scored[question.id] : undefined;
  const chosen = question ? answers[question.id] : undefined;
  const isLast = currentIndex === questions.length - 1;
  const locked = !!result || checking;

  const segments = answerSegments(questions.map((q) => q.id), scored, currentIndex);
  const tally = verdictTally(segments);

  // Move focus to the new question so keyboard and screen reader users start
  // from its text, not from the button they just pressed.
  const headingRef = useRef<HTMLHeadingElement>(null);
  const firstRender = useRef(true);
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    headingRef.current?.focus();
  }, [currentIndex]);

  // Keyboard: A–D or 1–4 picks an option, Enter checks or moves on.
  const keyState = useRef({ options, locked, result, chosen, completing, question, onSelect, onCheck, onNext });
  useEffect(() => {
    keyState.current = { options, locked, result, chosen, completing, question, onSelect, onCheck, onNext };
  });
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      const tag = t?.tagName;
      if (tag === 'TEXTAREA' || tag === 'SELECT' || t?.isContentEditable) return;
      if (tag === 'INPUT' && (t as HTMLInputElement).type !== 'radio') return;
      const s = keyState.current;
      if (!s.question) return;
      if (e.key === 'Enter') {
        if (tag === 'BUTTON' || tag === 'A') return; // the focused control handles Enter itself
        if (s.result && !s.completing) {
          e.preventDefault();
          s.onNext();
        } else if (!s.locked && s.chosen) {
          e.preventDefault();
          s.onCheck();
        }
        return;
      }
      if (s.locked) return;
      const i = optionIndexForKey(e.key, s.options.length);
      if (i >= 0) {
        e.preventDefault();
        s.onSelect(s.question.id, s.options[i]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  if (!question) return null;

  const lowTime = secondsLeft !== null && secondsLeft < 60;
  const bonusOn = secondsLeft !== null && timeBonusActive(secondsLeft, totalSeconds);
  const rightIndex = result?.verdict === 'wrong' ? matchOptionIndex(result.correctAnswer, options) : -1;
  const ringDash = RING_C * timerFraction(secondsLeft, totalSeconds);
  const points = question.points || 1;

  return (
    <div className="min-h-screen bg-arena text-white pb-16">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8">
        {/* Scoreboard: score, ring timer, question count */}
        <header className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 sm:gap-6">
          <div className="min-w-0">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.08em] text-arena-soft">Score</p>
            <p className="font-display font-extrabold text-4xl sm:text-6xl leading-none text-gold tabular-nums">
              {score.toLocaleString()}
            </p>
            <p className="mt-2 hidden sm:flex flex-wrap gap-2 text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-arena-raised px-3 py-1">
                <Flame className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                {streak} in a row
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-arena-raised px-3 py-1">
                <Zap className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                +{timeBonusTotal} time bonus
              </span>
            </p>
          </div>

          <div
            role="timer"
            aria-label="Time remaining"
            className="relative w-[76px] h-[76px] sm:w-32 sm:h-32"
          >
            <svg viewBox="0 0 128 128" className="w-full h-full -rotate-90" aria-hidden="true">
              <circle cx="64" cy="64" r={RING_R} fill="none" strokeWidth="10" className="stroke-arena-raised" />
              <circle
                cx="64"
                cy="64"
                r={RING_R}
                fill="none"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={`${ringDash} ${RING_C}`}
                className={`transition-[stroke-dasharray] duration-1000 ease-linear ${lowTime ? 'stroke-white' : 'stroke-gold'}`}
              />
            </svg>
            <span className="absolute inset-0 flex flex-col items-center justify-center">
              <span
                className={`font-display font-extrabold tabular-nums leading-none ${
                  secondsLeft === null && noTimeLimit ? 'text-sm sm:text-lg' : 'text-base sm:text-[28px]'
                } ${lowTime ? 'motion-safe:animate-pulse' : ''}`}
              >
                {secondsLeft !== null ? formatClock(secondsLeft) : noTimeLimit ? 'No limit' : '--:--'}
              </span>
              <span className="hidden sm:block mt-1 text-[11px] text-arena-soft">{lowTime ? 'hurry' : 'time left'}</span>
            </span>
            <TimerAnnouncer secondsLeft={secondsLeft} />
          </div>

          <div className="min-w-0 text-right">
            <p className="text-[11px] sm:text-xs uppercase tracking-[0.08em] text-arena-soft">Question</p>
            <p className="font-display font-extrabold text-4xl sm:text-6xl leading-none tabular-nums">
              {currentIndex + 1}
              <span className="text-lg sm:text-2xl text-arena-soft">/{totalQuestions}</span>
            </p>
            <p className="mt-2 hidden sm:block text-sm text-arena-soft truncate" title={title}>
              {title}
            </p>
          </div>
        </header>

        {/* Phone: the quiz name and streak line the desktop shows in the scoreboard */}
        <div className="sm:hidden mt-3 flex items-center justify-between gap-3 text-xs text-arena-soft">
          <span className="truncate" title={title}>{title}</span>
          <span className="shrink-0 flex items-center gap-2">
            <span className="flex items-center gap-1"><Flame className="w-3.5 h-3.5 text-gold" aria-hidden="true" />{streak}</span>
            <span className="flex items-center gap-1"><Zap className="w-3.5 h-3.5 text-gold" aria-hidden="true" />+{timeBonusTotal}</span>
          </span>
        </div>

        <ol
          className="mt-4 sm:mt-6 flex gap-1 sm:gap-1.5"
          aria-label={`Progress: ${tally.answered} of ${questions.length} answered, ${tally.correct} correct`}
        >
          {segments.map((s, i) => (
            <li key={questions[i].id} className={`h-2 sm:h-2.5 flex-1 rounded-full transition-colors ${SEGMENT_CLASS[s]}`} aria-hidden="true" />
          ))}
        </ol>
        <div className="mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-arena-soft">
          <span>{tally.correct} correct so far</span>
          <AnswerSyncStatus status={syncStatus} tone="dark" />
        </div>
        {totalQuestions > questions.length && (
          <p className="mt-1 text-xs text-arena-soft">
            You can answer {questions.length} of the {totalQuestions} questions in this quiz.
          </p>
        )}

        <main className="mt-6 sm:mt-10" aria-labelledby={`q-${question.id}`}>
          <section className="sm:text-center max-w-3xl mx-auto">
            <p className="flex sm:justify-center flex-wrap gap-2">
              <span className="rounded-full bg-arena-raised px-3 py-1 text-xs sm:text-sm font-semibold">
                {points} {points === 1 ? 'point' : 'points'}
              </span>
              {bonusOn && !result && (
                <span className="inline-flex items-center gap-1 rounded-full bg-gold text-ink px-3 py-1 text-xs sm:text-sm font-bold">
                  <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                  Time bonus on
                </span>
              )}
            </p>
            <h2
              id={`q-${question.id}`}
              ref={headingRef}
              tabIndex={-1}
              className="mt-4 font-display font-extrabold text-2xl sm:text-4xl leading-tight outline-none"
            >
              <LazyMathText>{question.question}</LazyMathText>
            </h2>
          </section>

          {options.length > 0 ? (
            <div
              role="radiogroup"
              aria-labelledby={`q-${question.id}`}
              className="mt-6 sm:mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4"
            >
              {options.map((option, i) => {
                const tone = TONES[tileTone(i)];
                const selected = chosen === option;
                const isRight = !!result && ((selected && result.verdict === 'correct') || i === rightIndex);
                const isWrong = !!result && selected && result.verdict === 'wrong';
                const muted = !!result && !isRight && !(selected && result.verdict === 'unknown');
                const look = muted ? MUTED : tone;
                const ring = isRight || (!result && selected) || (result?.verdict === 'unknown' && selected)
                  ? 'ring-4 ring-white'
                  : isWrong
                    ? 'ring-2 ring-arena-line'
                    : '';
                return (
                  <label
                    key={`${question.id}-${i}`}
                    className={`relative flex items-center gap-3 sm:gap-4 min-h-[60px] sm:min-h-24 rounded-2xl px-3.5 sm:px-5 py-3 font-bold text-base sm:text-xl transition-[transform,filter] ${look.tile} ${ring} has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-4 has-[:focus-visible]:outline-white ${
                      locked ? 'cursor-default' : 'cursor-pointer hover:brightness-110 motion-safe:active:scale-[0.98]'
                    }`}
                  >
                    <input
                      type="radio"
                      className="sr-only"
                      name={`question-${question.id}`}
                      value={option}
                      checked={selected}
                      disabled={locked}
                      onChange={(e) => onSelect(question.id, e.target.value)}
                    />
                    <span
                      className={`flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl font-display text-lg sm:text-2xl font-extrabold ${look.key}`}
                      aria-hidden="true"
                    >
                      {optionKey(i)}
                    </span>
                    <LazyMathText className={`flex-1 min-w-0 break-words ${question.type === 'true_false' ? 'capitalize' : ''}`}>
                      {option}
                    </LazyMathText>
                    {!result && selected && (
                      <span className={`shrink-0 rounded-full px-2.5 py-1 text-xs sm:text-sm ${tone.badge}`}>Your pick</span>
                    )}
                    {isRight && (
                      <span className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs sm:text-sm ${tone.badge}`}>
                        <Check className="w-4 h-4" aria-hidden="true" />
                        {selected ? 'Correct' : 'Right answer'}
                      </span>
                    )}
                    {isWrong && (
                      <span className="shrink-0 inline-flex items-center gap-1 rounded-full bg-arena-line/30 px-2.5 py-1 text-xs sm:text-sm text-white">
                        <X className="w-4 h-4" aria-hidden="true" />
                        Your answer
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="mt-6 text-arena-soft sm:text-center">This question type can&apos;t be answered in the game. Move on to the next one.</p>
          )}

          {result && <Feedback result={result} />}

          {submitError && (
            <div role="alert" className="mt-6 rounded-2xl border border-gold/60 bg-gold/10 p-4 text-sm">
              <p className="font-semibold text-white">Your quiz was not submitted.</p>
              <p className="text-arena-soft mt-1">
                {submitError} Your answers are still here and saved on this device. Press Finish quiz to try again.
              </p>
            </div>
          )}
        </main>

        {/* Action: one button that locks the answer in, then moves on */}
        <div className="mt-6 sm:mt-8 flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <p className="hidden sm:block text-sm text-arena-soft">
            {result ? 'Press Enter for the next question.' : `Press ${optionKey(0)}–${optionKey(Math.max(options.length - 1, 0))} to choose, Enter to lock it in.`}
          </p>
          {!result ? (
            <button
              type="button"
              onClick={onCheck}
              disabled={!chosen || checking || options.length === 0}
              aria-busy={checking}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-gold px-10 py-4 font-display text-lg sm:text-xl font-extrabold text-ink hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-40 transition ${FOCUS_RING_LIGHT}`}
            >
              {checking && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
              {checking ? 'Checking…' : 'Lock it in'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              disabled={completing}
              aria-busy={completing}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-2xl bg-white px-10 py-4 font-display text-lg sm:text-xl font-extrabold text-ink hover:bg-line disabled:opacity-60 transition ${FOCUS_RING_LIGHT}`}
            >
              {completing && <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" />}
              {isLast ? (completing ? 'Submitting…' : 'Finish quiz') : 'Next question'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

function Feedback({ result }: { result: GameScreenResult }) {
  const { verdict } = result;
  const parts: string[] = [];
  if (verdict === 'correct') {
    parts.push(`${result.basePoints} for the answer`);
    if (result.timeBonus > 0) parts.push(`${result.timeBonus} time bonus`);
    if (result.streakBonus > 0) parts.push(`${result.streakBonus} streak bonus`);
  }
  return (
    <div role="status" className="mt-8 text-center">
      {verdict === 'correct' && (
        <>
          <p className="font-display text-3xl sm:text-4xl font-extrabold text-gold motion-safe:animate-[arena-pop_300ms_ease-out]">
            Correct! <span className="tabular-nums">+{result.totalPoints}</span>
          </p>
          <p className="mt-1 text-sm text-arena-soft">{parts.join(', ')}</p>
        </>
      )}
      {verdict === 'wrong' && (
        <>
          <p className="font-display text-3xl sm:text-4xl font-extrabold">Not quite</p>
          {result.correctAnswer ? (
            <p className="mt-1 text-sm sm:text-base text-arena-soft">
              The right answer is <LazyMathText className="font-semibold text-white">{result.correctAnswer}</LazyMathText>.
            </p>
          ) : (
            <p className="mt-1 text-sm text-arena-soft">You&apos;ll see the right answer on your results after you finish.</p>
          )}
        </>
      )}
      {verdict === 'unknown' && (
        <>
          <p className="font-display text-3xl sm:text-4xl font-extrabold">Answer saved</p>
          <p className="mt-1 text-sm text-arena-soft">We couldn&apos;t check this answer right now. It will be marked when you finish.</p>
        </>
      )}
      {verdict !== 'unknown' && result.explanation && (
        <div className="mt-5 mx-auto max-w-2xl rounded-2xl bg-arena-raised p-4 sm:p-5 text-left text-sm sm:text-base text-white">
          <p className="font-semibold text-gold mb-1">Why</p>
          <LazyMathText>{result.explanation}</LazyMathText>
        </div>
      )}
    </div>
  );
}

/** Placeholder with the game's shape while the quiz loads. */
export function GameScreenSkeleton() {
  return (
    <div className="min-h-screen bg-arena" aria-busy="true" aria-label="Loading the quiz">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 sm:pt-8 animate-pulse">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-6">
          <div className="h-12 w-24 rounded-lg bg-arena-raised" />
          <div className="h-[76px] w-[76px] sm:h-32 sm:w-32 rounded-full border-[10px] border-arena-raised" />
          <div className="h-12 w-20 justify-self-end rounded-lg bg-arena-raised" />
        </div>
        <div className="mt-6 h-2.5 rounded-full bg-arena-raised" />
        <div className="mt-10 mx-auto h-9 w-4/5 rounded-lg bg-arena-raised" />
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[60px] sm:h-24 rounded-2xl bg-arena-raised" />
          ))}
        </div>
      </div>
    </div>
  );
}

/** Shown when the quiz, its attempt or its questions didn't load. */
export function GameUnavailable() {
  return (
    <div className="max-w-md mx-auto px-4 py-16 text-center">
      <h1 className="font-display text-2xl font-bold text-ink">This quiz didn&apos;t load</h1>
      <p className="mt-2 text-ink-soft">Check your connection and try again, or pick another quiz.</p>
      <div className="mt-6 flex flex-col sm:flex-row gap-3 justify-center">
        <button
          type="button"
          onClick={() => window.location.reload()}
          className={`rounded-xl bg-primary px-5 py-3 font-bold text-white hover:bg-primary-dark ${FOCUS_RING}`}
        >
          Try again
        </button>
        <Link
          href="/student/exam"
          className={`rounded-xl border border-line bg-white px-5 py-3 font-bold text-ink hover:bg-mist ${FOCUS_RING}`}
        >
          Back to exams
        </Link>
      </div>
    </div>
  );
}

