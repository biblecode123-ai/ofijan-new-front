/**
 * Types and pure helpers for the live quiz show (TikTok Live): the stage
 * screen at /live/[code] (also shown on /leagues/[id]/live while a show
 * runs) and the phone page at /play/[code]. No React, no fetch, so the
 * helpers run under `node --test`.
 */

export type LiveShowStatus = "lobby" | "question" | "reveal" | "leaderboard" | "ended";

export interface LiveShowOption {
  id: number;
  letter: string;
  text: string;
  image: string | null;
}

export interface LiveShowQuestion {
  id: number;
  text: string;
  type: string;
  image: string | null;
  points: number;
  options: LiveShowOption[];
  seconds: number;
  started_at: string | null;
  ends_at: string | null;
}

export interface LiveShowReveal {
  correct_option_ids: number[];
  correct_letters: string[];
  counts: Record<string, number>;
  correct_count: number;
  explanation: string | null;
}

export interface LiveShowRow {
  rank: number;
  player_id: number;
  name: string;
  source: "web" | "tiktok";
  score: number;
  correct: number;
  streak: number;
}

export interface LiveShowState {
  code: string;
  status: LiveShowStatus;
  auto_advance: boolean;
  allow_tiktok: boolean;
  tiktok_delay_seconds: number;
  quiz: { id: number | null; title: string | null };
  league: { id: number; name: string; icon: string | null } | null;
  question_index: number;
  question_count: number;
  question: LiveShowQuestion | null;
  reveal: LiveShowReveal | null;
  leaderboard: LiveShowRow[];
  players: number;
  answered: number;
  next_at: string | null;
  join_path: string;
  server_time: string;
  refresh_ms: number;
}

export interface LiveShowMe {
  joined: boolean;
  name?: string;
  score?: number;
  correct_count?: number;
  answer_streak?: number;
  rank?: number;
  answer?: { question_id: number; option_id: number | null; is_correct: boolean | null; points: number | null } | null;
}

/** Kahoot-style colour and shape per answer letter. */
export const OPTION_STYLES: Record<string, { bg: string; ring: string; shape: string; label: string }> = {
  A: { bg: "bg-rose-600", ring: "ring-rose-300", shape: "▲", label: "triangle" },
  B: { bg: "bg-sky-600", ring: "ring-sky-300", shape: "◆", label: "diamond" },
  C: { bg: "bg-amber-500", ring: "ring-amber-200", shape: "●", label: "circle" },
  D: { bg: "bg-emerald-600", ring: "ring-emerald-300", shape: "■", label: "square" },
  E: { bg: "bg-violet-600", ring: "ring-violet-300", shape: "★", label: "star" },
  F: { bg: "bg-teal-600", ring: "ring-teal-300", shape: "⬟", label: "pentagon" },
};

export function optionStyle(letter: string) {
  return OPTION_STYLES[letter] ?? OPTION_STYLES.A;
}

/**
 * Milliseconds the device clock is behind the server: add it to Date.now()
 * to get server time. `serverIso` was the server time when the response
 * arrived at `receivedAtMs` (device clock).
 */
export function clockOffset(serverIso: string | null | undefined, receivedAtMs: number): number {
  const server = serverIso ? Date.parse(serverIso) : NaN;
  return Number.isNaN(server) ? 0 : server - receivedAtMs;
}

/** Milliseconds until `iso` on the server clock, never below 0; null without a time. */
export function msUntil(iso: string | null | undefined, offsetMs: number, nowMs: number): number | null {
  if (!iso) return null;
  const at = Date.parse(iso);
  if (Number.isNaN(at)) return null;
  return Math.max(0, at - (nowMs + offsetMs));
}

/** Whole seconds shown on a countdown: 4.2 s left shows 5, 0 shows 0. */
export function countdownSeconds(ms: number | null): number | null {
  return ms == null ? null : Math.ceil(ms / 1000);
}

/** Share of answers per option, as whole percentages (bar widths). */
export function answerShares(counts: Record<string, number>, optionIds: number[]): Record<number, number> {
  const total = optionIds.reduce((sum, id) => sum + (counts[String(id)] ?? 0), 0);
  const out: Record<number, number> = {};
  for (const id of optionIds) out[id] = total > 0 ? Math.round(((counts[String(id)] ?? 0) / total) * 100) : 0;
  return out;
}

/** A key that changes whenever the show moves to a new phase. */
export function phaseKey(state: Pick<LiveShowState, "status" | "question_index"> | null): string {
  return state ? `${state.status}:${state.question_index}` : "";
}

/** Normalise what someone typed as a show code: letters and digits, upper case. */
export function normaliseCode(input: string): string {
  return input.toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 12);
}

/** Heading for the stage screen in each phase. */
export function phaseLabel(state: Pick<LiveShowState, "status" | "question_index" | "question_count">): string {
  switch (state.status) {
    case "lobby":
      return "Starting soon";
    case "question":
    case "reveal":
      return `Question ${state.question_index + 1} of ${state.question_count}`;
    case "leaderboard":
      return "Top players";
    case "ended":
      return "Final results";
    default:
      return "";
  }
}
