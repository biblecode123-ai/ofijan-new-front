/** Local-calendar helpers for schedules. Avoid parsing YYYY-MM-DD with new Date(),
 * which treats date-only strings as UTC and shifts the displayed day in Ethiopia. */
export function localDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseLocalDate(value?: string | null): Date | null {
  if (!value) return null;
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!match) {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const parsed = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

export function daysUntil(value?: string | null, today: Date = new Date()): number | null {
  const target = parseLocalDate(value);
  if (!target) return null;
  const start = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const end = new Date(target.getFullYear(), target.getMonth(), target.getDate());
  return Math.ceil((end.getTime() - start.getTime()) / 86400000);
}

export function formatStudyDate(value?: string | null, options?: Intl.DateTimeFormatOptions): string {
  const date = parseLocalDate(value);
  if (!date) return "Date not set";
  return new Intl.DateTimeFormat("en-ET", options || { day: "numeric", month: "short", year: "numeric" }).format(date);
}
