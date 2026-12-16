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
  wrong: 'bg-white/50',
  unknown: 'bg-white/50',
  current: 'bg-white/20 ring-2 ring-white',
  todo: 'bg-white/15',
};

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

  return (
    <div className="min-h-screen bg-mist pb-12">
      {/* Header: quiz name, clock, score, one segment per question */}
      <header className="bg-ink text-white">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-4">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-display text-lg sm:text-xl font-bold leading-snug truncate" title={title}>
                {title}
              </h1>
              <p className="text-sm text-white/70 mt-0.5">
                Question {currentIndex + 1} of {totalQuestions}
              </p>
            </div>
            <div className="flex items-stretch gap-2 shrink-0">
              <div
                role="timer"
                aria-label="Time remaining"
                className={`rounded-xl px-3 py-1.5 text-right ${lowTime ? 'bg-gold text-ink' : 'bg-white/10'}`}
              >
                <span className="block text-[11px] leading-none text-current opacity-75">Time left</span>
                <span className="block font-mono tabular-nums text-lg font-bold leading-tight">
                  {secondsLeft !== null ? formatClock(secondsLeft) : noTimeLimit ? 'No limit' : '--:--'}
                </span>
              </div>
              <div className="rounded-xl px-3 py-1.5 text-right bg-white/10">
                <span className="block text-[11px] leading-none opacity-75">Score</span>
                <span className="block tabular-nums text-lg font-bold leading-tight">{score.toLocaleString()}</span>
              </div>
            </div>
            <TimerAnnouncer secondsLeft={secondsLeft} />
          </div>

          <ol className="mt-4 flex gap-[3px]" aria-label={`Progress: ${tally.answered} of ${questions.length} answered`}>
            {segments.map((s, i) => (
              <li
                key={questions[i].id}
                className={`h-2 flex-1 rounded-full transition-colors ${SEGMENT_CLASS[s]}`}
                aria-hidden="true"
              />
            ))}
          </ol>

          <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-xs text-white/75">
            <p className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <Flame className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                {streak} in a row
              </span>
              <span className="flex items-center gap-1">
                <Zap className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                +{timeBonusTotal} time bonus
              </span>
              <span>{tally.correct} correct</span>
            </p>
            <AnswerSyncStatus status={syncStatus} tone="dark" />
          </div>
          {totalQuestions > questions.length && (
            <p className="mt-2 text-xs text-white/75">
              You can answer {questions.length} of the {totalQuestions} questions in this quiz.
            </p>
          )}
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 sm:px-6 mt-6">
        <section className="bg-white rounded-2xl border border-line p-5 sm:p-7" aria-labelledby={`q-${question.id}`}>
          <div className="flex items-center justify-between gap-3 text-sm text-ink-soft">
            <span>{question.points || 1} {(question.points || 1) === 1 ? 'point' : 'points'}</span>
            {bonusOn && !result && (
              <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 text-gold-deep px-2.5 py-0.5 font-semibold">
                <Zap className="w-3.5 h-3.5" aria-hidden="true" />
                Time bonus on
              </span>
            )}
          </div>

          <h2
            id={`q-${question.id}`}
            ref={headingRef}
            tabIndex={-1}
            className="mt-3 text-xl sm:text-2xl font-semibold text-ink leading-snug outline-none"
          >
            <LazyMathText>{question.question}</LazyMathText>
          </h2>

          {options.length > 0 ? (
            <div role="radiogroup" aria-labelledby={`q-${question.id}`} className="mt-6 space-y-3">
              {options.map((option, i) => {
                const selected = chosen === option;
                const isRight = (selected && result?.verdict === 'correct') || i === rightIndex;
                const isWrong = selected && result?.verdict === 'wrong';
                const tone = isRight
                  ? 'border-primary bg-primary/5'
                  : isWrong
                    ? 'border-ink-soft/50 bg-mist'
                    : selected
                      ? 'border-primary bg-primary/5'
                      : 'border-line hover:border-primary/40 hover:bg-mist';
                return (
                  <label
                    key={`${question.id}-${i}`}
                    className={`flex items-center gap-4 rounded-xl border-2 px-4 py-3.5 transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-primary ${tone} ${
                      locked ? 'cursor-default' : 'cursor-pointer'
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
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-sm font-bold ${
                        selected || isRight ? 'bg-primary text-white' : 'bg-mist text-ink-soft'
                      }`}
                      aria-hidden="true"
                    >
                      {optionKey(i)}
                    </span>
                    <LazyMathText className={`flex-1 text-ink ${question.type === 'true_false' ? 'capitalize' : ''}`}>
                      {option}
                    </LazyMathText>
                    {result && isRight && (
                      <span className="flex items-center gap-1 text-sm font-semibold text-primary">
                        <Check className="w-4 h-4" aria-hidden="true" />
                        {selected ? 'Correct' : 'Right answer'}
                      </span>
                    )}
                    {result && isWrong && (
                      <span className="flex items-center gap-1 text-sm font-semibold text-ink-soft">
                        <X className="w-4 h-4" aria-hidden="true" />
                        Your answer
                      </span>
                    )}
                  </label>
                );
              })}
            </div>
          ) : (
            <p className="mt-6 text-ink-soft">This question type can&apos;t be answered in the game. Move on to the next one.</p>
          )}

          {result && <Feedback result={result} />}
        </section>

        {submitError && (
          <div role="alert" className="mt-4 rounded-xl border border-gold/60 bg-gold/10 p-4 text-sm">
            <p className="font-semibold text-ink">Your quiz was not submitted.</p>
            <p className="text-ink-soft mt-1">
              {submitError} Your answers are still here and saved on this device. Press Finish quiz to try again.
            </p>
          </div>
        )}
      </main>

      {/* Action: one button that checks the answer, then moves on */}
      <div className="mt-6">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 flex items-center justify-between gap-4">
          <p className="hidden sm:block text-xs text-ink-soft">
            {result ? 'Press Enter for the next question.' : `Press ${optionKey(0)}–${optionKey(Math.max(options.length - 1, 0))} to choose, Enter to check.`}
          </p>
          {!result ? (
            <button
              type="button"
              onClick={onCheck}
              disabled={!chosen || checking || options.length === 0}
              aria-busy={checking}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-7 py-3.5 font-bold text-white hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50 transition-colors ${FOCUS_RING}`}
            >
              {checking && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
              {checking ? 'Checking…' : 'Check answer'}
            </button>
          ) : (
            <button
              type="button"
              onClick={onNext}
              disabled={completing}
              aria-busy={completing}
              className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-xl bg-ink px-7 py-3.5 font-bold text-white hover:bg-primary-dark disabled:opacity-60 transition-colors ${FOCUS_RING}`}
            >
              {completing && <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />}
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
    <div role="status" className="mt-6 border-t border-line pt-5">
      {verdict === 'correct' && (
        <>
          <p className="flex items-baseline gap-3">
            <span className="font-display text-xl font-bold text-primary">Correct</span>
            <span className="text-lg font-bold text-gold-deep tabular-nums">+{result.totalPoints}</span>
          </p>
          <p className="mt-1 text-sm text-ink-soft">{parts.join(', ')}</p>
        </>
      )}
      {verdict === 'wrong' && (
        <>
          <p className="font-display text-xl font-bold text-ink">Not quite</p>
          {result.correctAnswer ? (
            <p className="mt-1 text-sm text-ink-soft">
              The right answer is <LazyMathText className="font-semibold text-ink">{result.correctAnswer}</LazyMathText>.
            </p>
          ) : (
            <p className="mt-1 text-sm text-ink-soft">You&apos;ll see the right answer on your results after you finish.</p>
          )}
        </>
      )}
      {verdict === 'unknown' && (
        <>
          <p className="font-display text-xl font-bold text-ink">Answer saved</p>
          <p className="mt-1 text-sm text-ink-soft">We couldn&apos;t check this answer right now. It will be marked when you finish.</p>
        </>
      )}
      {verdict !== 'unknown' && result.explanation && (
        <div className="mt-4 rounded-xl bg-mist p-4 text-sm text-ink">
          <p className="font-semibold mb-1">Why</p>
          <LazyMathText>{result.explanation}</LazyMathText>
        </div>
      )}
    </div>
  );
}

/** Placeholder with the game's shape while the quiz loads. */
export function GameScreenSkeleton() {
  return (
    <div className="min-h-screen bg-mist" aria-busy="true" aria-label="Loading the quiz">
      <div className="bg-ink">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 pt-5 pb-4 animate-pulse">
          <div className="h-5 w-2/3 rounded bg-white/15" />
          <div className="mt-2 h-3.5 w-32 rounded bg-white/10" />
          <div className="mt-5 h-2 rounded-full bg-white/10" />
        </div>
      </div>
      <div className="max-w-3xl mx-auto px-4 sm:px-6 mt-6">
        <div className="rounded-2xl border border-line bg-white p-7 animate-pulse">
          <div className="h-6 w-4/5 rounded bg-mist" />
          <div className="mt-6 space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-14 rounded-xl bg-mist" />
            ))}
          </div>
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
          href="/quizzes"
          className={`rounded-xl border border-line bg-white px-5 py-3 font-bold text-ink hover:bg-mist ${FOCUS_RING}`}
        >
          Back to quizzes
        </Link>
      </div>
    </div>
  );
}

