/**
 * Pure helpers for the /quizzes page: sort the quiz list into open, coming
 * up and closed, pick the quiz to feature, and work out how far through its
 * window a quiz is and how far a student is from the next league. Every
 * number comes from the backend's payload; nothing here reads the device
 * clock except where a caller passes `nowMs` in.
 */
import type { QuizEngineMeProfile, QuizEngineQuiz } from "./apiTypes";

export type QuizState = "open" | "upcoming" | "closed";

type QuizTiming = Pick<QuizEngineQuiz, "availability" | "expires_at" | "remaining_availability">;

/**
 * Where a quiz stands. The backend's `availability` decides; a live
 * countdown that has reached zero closes an open quiz without a reload.
 */
export function quizState(quiz: QuizTiming, liveRemainingSec: number | null = quiz.remaining_availability): QuizState {
  if (quiz.availability === "expired") return "closed";
  if (quiz.availability === "upcoming") return "upcoming";
  if (quiz.expires_at && liveRemainingSec !== null && liveRemainingSec <= 0) return "closed";
  return "open";
}

export interface QuizGroups {
  open: QuizEngineQuiz[];
  upcoming: QuizEngineQuiz[];
  closed: QuizEngineQuiz[];
}

function startMs(quiz: QuizEngineQuiz): number {
  const ms = quiz.starts_at ? Date.parse(quiz.starts_at) : Number.NaN;
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

function endMs(quiz: QuizEngineQuiz): number {
  const ms = quiz.expires_at ? Date.parse(quiz.expires_at) : Number.NaN;
  return Number.isNaN(ms) ? Number.POSITIVE_INFINITY : ms;
}

/**
 * Open quizzes closing soonest first (no closing time last), coming-up
 * quizzes opening soonest first, closed quizzes most recent first.
 */
export function groupQuizzes(quizzes: QuizEngineQuiz[]): QuizGroups {
  const groups: QuizGroups = { open: [], upcoming: [], closed: [] };
  for (const quiz of quizzes) groups[quizState(quiz)].push(quiz);
  groups.open.sort((a, b) => endMs(a) - endMs(b));
  groups.upcoming.sort((a, b) => startMs(a) - startMs(b));
  groups.closed.sort((a, b) => {
    const ea = endMs(a);
    const eb = endMs(b);
    if (ea === eb) return 0;
    if (!Number.isFinite(ea)) return 1;
    if (!Number.isFinite(eb)) return -1;
    return eb - ea;
  });
  return groups;
}

/** The quiz to put first: the open one closing soonest, else the next to open. */
export function featuredQuiz(groups: QuizGroups): QuizEngineQuiz | null {
  return groups.open[0] ?? groups.upcoming[0] ?? null;
}

/**
 * How much of an open quiz's window has passed, 0 to 1, from the window's
 * length and the server-anchored seconds left. Null when the quiz has no
 * window or the times can't be read.
 */
export function windowElapsed(
  quiz: Pick<QuizEngineQuiz, "starts_at" | "expires_at">,
  remainingSec: number | null,
): number | null {
  if (!quiz.starts_at || !quiz.expires_at || remainingSec === null) return null;
  const totalSec = (Date.parse(quiz.expires_at) - Date.parse(quiz.starts_at)) / 1000;
  if (!Number.isFinite(totalSec) || totalSec <= 0) return null;
  return Math.min(1, Math.max(0, 1 - remainingSec / totalSec));
}

/**
 * Seconds until a coming-up quiz opens, measured on the server's clock at
 * response time. Null when there is no start time or server time.
 */
export function secondsUntilOpen(quiz: Pick<QuizEngineQuiz, "starts_at" | "server_time">): number | null {
  if (!quiz.starts_at || !quiz.server_time) return null;
  const diff = (Date.parse(quiz.starts_at) - Date.parse(quiz.server_time)) / 1000;
  return Number.isFinite(diff) ? Math.max(0, Math.round(diff)) : null;
}

/** A quiz's attempt length in whole minutes (at least 1), or null when unknown. */
export function quizMinutes(quiz: Pick<QuizEngineQuiz, "duration_seconds" | "duration_minutes">): number | null {
  if (quiz.duration_seconds != null && quiz.duration_seconds > 0) {
    return Math.max(1, Math.round(quiz.duration_seconds / 60));
  }
  return quiz.duration_minutes > 0 ? quiz.duration_minutes : null;
}

export interface LeagueProgress {
  current: string | null;
  next: string;
  /** XP still needed for the next league. */
  xpToNext: number;
  /** Share of the way from the current league's floor to the next one, 0 to 1. */
  fraction: number;
}

/** Progress toward the next league, or null when there is no next league. */
export function leagueProgress(
  profile: Pick<QuizEngineMeProfile, "lifetime_xp" | "my_league" | "next_league" | "xp_to_next_league">,
): LeagueProgress | null {
  const next = profile.next_league;
  if (!next) return null;
  const floor = profile.my_league?.min_xp ?? 0;
  const span = next.min_xp - floor;
  const xp = Math.max(0, profile.lifetime_xp ?? 0);
  const xpToNext = profile.xp_to_next_league ?? Math.max(0, next.min_xp - xp);
  const fraction = span > 0 ? Math.min(1, Math.max(0, (xp - floor) / span)) : 0;
  return { current: profile.my_league?.name ?? null, next: next.name, xpToNext, fraction };
}
