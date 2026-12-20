/**
 * Pure helpers for the standings page (/student/leaderboard): one shape for
 * the overall XP board and a league's board, and the "who do I pass next"
 * ladder. No React, no fetch, so they run under `node --test`.
 */

export type StandingsPeriod = "daily" | "weekly" | "monthly" | "all_time";

export interface StandingRow {
  rank: number;
  userId: number;
  name: string;
  xp: number;
  quizzes: number;
  /** Places moved since the last change: + up, − down, 0 same, null new or unknown. */
  movement: number | null;
  isMe: boolean;
}

export interface StandingMe {
  rank: number;
  xp: number;
  quizzes: number;
  movement: number | null;
}

export interface Standings {
  rows: StandingRow[];
  /** The viewer's own place, or null when they have no XP on this board yet. */
  me: StandingMe | null;
  /** Students with XP on this board for the period. */
  players: number;
  /** Page shown (1-based) and how many pages the board has. */
  page: number;
  lastPage: number;
}

const num = (v: unknown, fallback = 0): number => {
  const n = Number(v);
  return Number.isFinite(n) ? n : fallback;
};

const movementOf = (v: unknown): number | null => (v == null || v === "" || !Number.isFinite(Number(v)) ? null : Number(v));

/** GET /quizzes/leaderboard/xp → Standings. */
export function fromOverall(res: unknown): Standings {
  const body = (res ?? {}) as {
    data?: unknown;
    me?: Record<string, unknown> | null;
    players?: unknown;
    meta?: { current_page?: unknown; last_page?: unknown };
  };
  const raw = Array.isArray(body.data) ? (body.data as Record<string, unknown>[]) : [];
  const rows: StandingRow[] = raw.map((r) => ({
    rank: num(r.rank),
    userId: num(r.user_id),
    name: String(r.name ?? "Student"),
    xp: num(r.total_xp),
    quizzes: num(r.quizzes ?? r.awards),
    movement: null,
    isMe: Boolean(r.is_current_user),
  }));
  const m = body.me;
  const me = m && num(m.rank) > 0 ? { rank: num(m.rank), xp: num(m.total_xp), quizzes: num(m.quizzes), movement: null } : null;

  return {
    rows,
    me,
    players: num(body.players, rows.length),
    page: Math.max(1, num(body.meta?.current_page, 1)),
    lastPage: Math.max(1, num(body.meta?.last_page, 1)),
  };
}

/** GET /leagues/{id}/leaderboard (unwrapped `data`) → Standings. */
export function fromLeague(data: unknown): Standings {
  const d = (data ?? {}) as {
    leaderboard?: { data?: Record<string, unknown>[]; total?: unknown; current_page?: unknown; total_pages?: unknown };
    me?: Record<string, unknown> | null;
  };
  const raw = Array.isArray(d.leaderboard?.data) ? d.leaderboard!.data! : [];
  const rows: StandingRow[] = raw.map((r) => ({
    rank: num(r.rank),
    userId: num(r.user_id),
    name: String(r.name ?? "Student"),
    xp: num(r.total_xp),
    quizzes: num(r.quizzes_completed),
    movement: movementOf(r.movement),
    isMe: Boolean(r.is_current_user),
  }));
  const m = d.me;
  const me =
    m && num(m.rank) > 0
      ? { rank: num(m.rank), xp: num(m.total_xp), quizzes: num(m.quizzes_completed), movement: movementOf(m.movement ?? m.rank_delta) }
      : null;

  return {
    rows,
    me,
    players: num(d.leaderboard?.total, rows.length),
    page: Math.max(1, num(d.leaderboard?.current_page, 1)),
    lastPage: Math.max(1, num(d.leaderboard?.total_pages, 1)),
  };
}

/** The page of a board that holds a given rank. */
export function pageOfRank(rank: number, perPage: number): number {
  return rank > 0 && perPage > 0 ? Math.ceil(rank / perPage) : 1;
}

export interface Ladder {
  /** The student just above you, when they are among the loaded rows. */
  above: StandingRow | null;
  /** The student just below you, when loaded. */
  below: StandingRow | null;
  /** XP needed to move above `above` (their XP − yours + 1), or null. */
  gapToPass: number | null;
  /** Your lead over `below`, or null. */
  lead: number | null;
}

/**
 * Who is right above and below the viewer. Ties share a rank, so "above"
 * is the nearest row with more XP, and "below" the nearest with less.
 */
export function ladder(standings: Standings): Ladder {
  const { rows, me } = standings;
  if (!me) return { above: null, below: null, gapToPass: null, lead: null };
  const others = rows.filter((r) => !r.isMe);
  const above = [...others].filter((r) => r.xp > me.xp).sort((a, b) => a.xp - b.xp)[0] ?? null;
  const below = [...others].filter((r) => r.xp < me.xp).sort((a, b) => b.xp - a.xp)[0] ?? null;

  return {
    above,
    below,
    gapToPass: above ? above.xp - me.xp + 1 : null,
    lead: below ? me.xp - below.xp : null,
  };
}

/** Whether the viewer's row is among the loaded rows (otherwise it is pinned below the table). */
export function meIsListed(standings: Standings): boolean {
  return standings.rows.some((r) => r.isMe);
}

/** Medal for positions 1–3, used to tint the position cell. */
export function medalFor(rank: number): "gold" | "silver" | "bronze" | null {
  return rank === 1 ? "gold" : rank === 2 ? "silver" : rank === 3 ? "bronze" : null;
}

/** Up to two initials for an avatar: "Abebe K." → "AK". */
export function initials(name: string): string {
  const parts = name.replace(/[^\p{L}\p{N}\s]/gu, " ").trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

/** Share (0–100) of the way from `below` to `above` the viewer has climbed. */
export function climbShare(l: Ladder, myXp: number): number {
  if (!l.above) return 100;
  const floor = l.below ? l.below.xp : 0;
  const span = l.above.xp - floor;
  if (span <= 0) return 0;
  return Math.max(0, Math.min(100, Math.round(((myXp - floor) / span) * 100)));
}

export const PERIOD_LABEL: Record<StandingsPeriod, string> = {
  daily: "Today",
  weekly: "This week",
  monthly: "This month",
  all_time: "All time",
};
