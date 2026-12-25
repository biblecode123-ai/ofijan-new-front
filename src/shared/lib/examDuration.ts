/**
 * Convert an exam duration to minutes.
 *
 * The exam API's legacy records are inconsistent: most values are minutes,
 * but some records store seconds in the duration/total_time field. Values
 * above 24 hours when interpreted as minutes are treated as seconds. This
 * keeps normal 30–240 minute exams unchanged while correcting values such as
 * 7,200 (two hours in seconds) that would otherwise create a 120-hour timer.
 */
export function normalizeExamDurationMinutes(value: unknown): number | null {
  if (value === null || value === undefined || value === "") return null;

  const duration = Number(value);
  if (!Number.isFinite(duration) || duration <= 0) return null;

  const minutes = duration > 24 * 60 && duration <= 24 * 60 * 60
    ? duration / 60
    : duration;

  return Number.isFinite(minutes) && minutes > 0 ? minutes : null;
}
