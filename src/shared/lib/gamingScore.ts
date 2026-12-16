/**
 * Client-side scoring for gaming mode (quizzes run there). Pure functions so
 * they can be unit-tested under node:test.
 *
 * The questions payload often carries no answer key; then the verdict is
 * 'unknown' and the UI must say "Answer recorded", never "Wrong!".
 */
import { parseCorrectAnswerIndex } from './answerKey.ts';

export type GamingVerdict = 'correct' | 'wrong' | 'unknown';

export interface GamingPoints {
  basePoints: number;
  timeBonus: number;
  streakBonus: number;
  totalPoints: number;
}

const norm = (s: unknown) => String(s ?? '').trim().toLowerCase();

/** Grade an answer (option text) against the question's answer key, if any. */
export function gradeGamingAnswer(
  userAnswer: string | null | undefined,
  options: string[],
  correctAnswer: unknown,
): GamingVerdict {
  const correctIndex = parseCorrectAnswerIndex(correctAnswer, options);
  if (correctIndex < 0) return 'unknown';
  if (userAnswer === undefined || userAnswer === null || userAnswer === '') return 'wrong';
  const userIndex = options.findIndex((o) => norm(o) === norm(userAnswer));
  return userIndex === correctIndex ? 'correct' : 'wrong';
}

/** The time bonus applies while more than 80% of the attempt's time is left. */
export function timeBonusActive(secondsRemaining: number, totalSeconds: number): boolean {
  return totalSeconds > 0 && secondsRemaining > totalSeconds * 0.8;
}

/**
 * Points for one answer. Only a correct answer earns points; a wrong or
 * ungradable answer earns nothing. `streak` is the streak BEFORE this answer;
 * `secondsRemaining`/`totalSeconds` are both in seconds.
 */
export function scoreGamingAnswer(opts: {
  verdict: GamingVerdict;
  points: number | null | undefined;
  streak: number;
  secondsRemaining: number;
  totalSeconds: number;
}): GamingPoints {
  if (opts.verdict !== 'correct') return { basePoints: 0, timeBonus: 0, streakBonus: 0, totalPoints: 0 };
  const base = Number(opts.points) > 0 ? Number(opts.points) : 1;
  const timeBonus = timeBonusActive(opts.secondsRemaining, opts.totalSeconds) ? Math.floor(base * 0.2) : 0;
  const streakBonus = opts.streak > 2 ? Math.floor(base * 0.1 * opts.streak) : 0;
  return { basePoints: base, timeBonus, streakBonus, totalPoints: base + timeBonus + streakBonus };
}
