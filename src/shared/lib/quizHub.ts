/**
 * Pure helpers for the Quiz Hub (standalone quizzes). Kept free of React so
 * they run under `node --test`.
 */

export type QuestionType = "single_choice" | "multiple_choice";

/** The answer set after a student taps an option. */
export function toggleSelection(type: QuestionType, current: number[], optionId: number): number[] {
  if (type === "single_choice") return current.includes(optionId) ? [] : [optionId];
  return current.includes(optionId) ? current.filter((id) => id !== optionId) : [...current, optionId];
}

export interface HubBonus { type: string; label: string; xp: number }

export interface HubGamification {
  xp_earned?: number;
  awards_withheld?: string | null;
  question_xp?: number;
  bonuses?: HubBonus[];
  streak_reward_xp?: number;
  milestone?: { name?: string; required_days?: number } | null;
  streak_freeze_awarded?: number;
  total_xp_this_quiz?: number;
  total_xp?: number;
  league?: { id: number; name: string; slug?: string } | null;
  league_points?: number;
  league_member?: boolean;
  league_rank?: number | null;
  quiz_rank?: number | null;
  streak?: { current_streak?: number; longest_streak?: number; freezes_available?: number; freezes_used_now?: number };
  daily_participation_current?: number;
  consecutive_correct_current?: number;
}

export interface XpLine { key: string; label: string; xp: number }

/** The XP the student just won, one line per source, largest share first after correct answers. */
export function xpLines(g: HubGamification | null | undefined): XpLine[] {
  if (!g) return [];
  const lines: XpLine[] = [];
  if ((g.question_xp ?? 0) > 0) lines.push({ key: "QUESTION_CORRECT", label: "Correct answers", xp: Number(g.question_xp) });
  for (const b of g.bonuses ?? []) {
    if ((b?.xp ?? 0) > 0) lines.push({ key: b.type, label: b.label || b.type, xp: Number(b.xp) });
  }
  if ((g.streak_reward_xp ?? 0) > 0) {
    const name = g.milestone?.name ? `Streak milestone: ${g.milestone.name}` : "Streak milestone";
    lines.push({ key: "STREAK_MILESTONE", label: name, xp: Number(g.streak_reward_xp) });
  }
  // Old backends only send xp_earned.
  if (lines.length === 0 && (g.xp_earned ?? 0) > 0) lines.push({ key: "XP", label: "Quiz XP", xp: Number(g.xp_earned) });
  return lines;
}

/** Total of the XP lines, or the server's own total when it sends one. */
export function xpTotal(g: HubGamification | null | undefined): number {
  if (!g) return 0;
  if (typeof g.total_xp_this_quiz === "number") return g.total_xp_this_quiz;
  return xpLines(g).reduce((sum, l) => sum + l.xp, 0);
}

/** Seconds left on a timed attempt, from when it started; null when untimed. */
export function attemptSecondsLeft(startedAtIso: string | null | undefined, durationSeconds: number | null | undefined, nowMs: number): number | null {
  if (!durationSeconds || durationSeconds <= 0) return null;
  const started = startedAtIso ? Date.parse(startedAtIso) : NaN;
  if (Number.isNaN(started)) return durationSeconds;
  return Math.max(0, Math.ceil((started + durationSeconds * 1000 - nowMs) / 1000));
}

/** How many questions have at least one answer picked. */
export function answeredCount(questionIds: number[], selected: Record<number, number[]>): number {
  return questionIds.filter((id) => (selected[id] ?? []).length > 0).length;
}

export interface HubLeague { id: number; name: string }

/** The leagues that quizzes in the list belong to, sorted by name, without repeats. */
export function leaguesOf(quizzes: Array<{ league?: HubLeague | null }>): HubLeague[] {
  const seen = new Map<number, HubLeague>();
  for (const q of quizzes) {
    if (q.league && !seen.has(q.league.id)) seen.set(q.league.id, { id: q.league.id, name: q.league.name });
  }
  return [...seen.values()].sort((a, b) => a.name.localeCompare(b.name));
}

/** Quiz ids the student has already finished, from their history rows. */
export function finishedQuizIds(history: Array<{ quiz_id?: number | string; status?: string }>): Set<number> {
  return new Set(
    history
      .filter((h) => h && h.status && h.status !== "in_progress")
      .map((h) => Number(h.quiz_id))
      .filter((id) => Number.isFinite(id) && id > 0)
  );
}
