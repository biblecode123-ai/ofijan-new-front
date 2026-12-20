/**
 * Small, pure helpers for the quiz league screens (live board, league page,
 * result page). No React and no fetch, so they run under `node --test`.
 */

/**
 * Seconds left until `endIso`, measured on the SERVER clock: `serverTimeIso`
 * is the server's time when the data was fetched at `fetchedAtMs` (device
 * clock), and `nowMs` is the device clock now. Null when there is no end.
 */
export function secondsLeft(
  endIso: string | null | undefined,
  serverTimeIso: string | null | undefined,
  fetchedAtMs: number,
  nowMs: number,
): number | null {
  if (!endIso) return null;
  const end = Date.parse(endIso);
  if (Number.isNaN(end)) return null;
  const server = serverTimeIso ? Date.parse(serverTimeIso) : NaN;
  const serverNow = Number.isNaN(server) ? nowMs : server + (nowMs - fetchedAtMs);
  return Math.max(0, Math.floor((end - serverNow) / 1000));
}

/** "4:05", "1:02:09" or "2d 3h" for a countdown. */
export function formatCountdown(seconds: number | null): string {
  if (seconds == null || !Number.isFinite(seconds)) return "";
  const s = Math.max(0, Math.floor(seconds));
  const d = Math.floor(s / 86400);
  if (d >= 1) return `${d}d ${Math.floor((s % 86400) / 3600)}h`;
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
}

/** "3m 05s" for time used on a quiz. */
export function formatDuration(seconds: number | null | undefined): string {
  const s = Math.max(0, Math.floor(Number(seconds) || 0));
  if (s < 60) return `${s}s`;
  return `${Math.floor(s / 60)}m ${String(s % 60).padStart(2, "0")}s`;
}

const BONUS_ICONS: Record<string, string> = {
  QUIZ_COMPLETED: "✅",
  ANSWER_STREAK: "🔥",
  SPEED_BONUS: "⚡",
  PERFECT_SCORE: "🏆",
};

/** Emoji shown next to an XP bonus line; a dot for unknown types. */
export function bonusIcon(type: string): string {
  return BONUS_ICONS[type] ?? "•";
}

/** "1st", "2nd", "3rd", "4th", "11th", "22nd". */
export function ordinal(n: number): string {
  const v = n % 100;
  if (v >= 11 && v <= 13) return `${n}th`;
  switch (n % 10) {
    case 1: return `${n}st`;
    case 2: return `${n}nd`;
    case 3: return `${n}rd`;
    default: return `${n}th`;
  }
}

/** Board period from a query value, weekly unless one of the four known ones. */
export function parsePeriod(value: unknown): "daily" | "weekly" | "monthly" | "all_time" {
  return value === "daily" || value === "monthly" || value === "all_time" ? value : "weekly";
}
