/**
 * Academic-year normalization (exam `academic_year` labels).
 *
 * The column is CMS free text — "2017 E.C.", "2017 EC", "2017/18" and "2017"
 * all describe the same Ethiopian-calendar year. Grouping exams by their
 * numeric core keeps the department-page year tabs from splitting one year
 * across near-duplicate labels.
 */

/**
 * Grouping key for an academic-year label.
 *
 * - First run of digits wins: "2017 E.C." / "2017 EC" / "2017/18" → "2017".
 * - Case and punctuation are ignored for the non-numeric part.
 * - Labels with no digits at all keep a trimmed, lower-cased text key so
 *   genuinely distinct text labels ("Foundation") still group sensibly.
 * - Returns null for empty/whitespace input (treated as unclassified).
 */
export function academicYearKey(raw: string | null | undefined): string | null {
  if (raw == null) return null;
  const trimmed = String(raw).trim();
  if (trimmed === '') return null;
  const digits = trimmed.match(/\d+/);
  if (digits) return digits[0];
  return trimmed.toLowerCase().replace(/\s+/g, ' ');
}

/**
 * Canonical display label for a group of academic-year labels.
 *
 * Picks the most complete variant among those sharing a key, so "2017 E.C."
 * beats "2017" and "2017/18" beats "2017/1": more characters carry more
 * information, and ties keep the first-seen label for stable rendering.
 */
export function canonicalAcademicYearLabel(
  labels: Iterable<string>,
  firstSeen?: string
): string {
  let best: string | null = null;
  for (const label of labels) {
    if (best === null || label.length > best.length) best = label;
  }
  if (best === null && firstSeen != null) return firstSeen;
  return best ?? '';
}

const GC_MARK = /\bg\.?\s?c\.?(?=\s|$)/i;
/** "2017", "2017/18", "2017-18", optionally followed by an E.C. mark. */
const YEAR_LABEL = /^(\d{4})(?:\s*[/-]\s*(\d{2,4}))?(?:\s*e\.?\s?c\.?)?$/i;

/**
 * Display label for an academic year, always naming the Ethiopian calendar.
 *
 * Exam `academic_year` labels on Ofijan are Ethiopian-calendar years whether
 * or not the CMS typed the "E.C." (see examYearArchive.ts), so the chips must
 * not mix "2016" with "2017 E.C.":
 *
 * - "2016", "2016 EC", "2016 e.c." -> "2016 E.C."
 * - "2017/18", "2017 / 18 EC"      -> "2017/18 E.C."
 * - A label that names the Gregorian calendar (G.C.), or isn't a year
 *   ("Foundation"), comes back trimmed and otherwise unchanged.
 */
export function formatAcademicYearLabel(raw: string | null | undefined): string {
  if (raw == null) return '';
  const trimmed = String(raw).trim().replace(/\s+/g, ' ');
  if (trimmed === '' || GC_MARK.test(trimmed)) return trimmed;
  const match = trimmed.match(YEAR_LABEL);
  if (!match) return trimmed;
  const [, start, end] = match;
  return `${start}${end ? `/${end}` : ''} E.C.`;
}

/**
 * Sort comparator for academic-year group keys: newest year first. Keys that
 * aren't numeric (text labels) come after every year, alphabetically.
 */
export function compareAcademicYearKeysDesc(a: string, b: string): number {
  const aNum = /^\d+$/.test(a);
  const bNum = /^\d+$/.test(b);
  if (aNum && bNum) return Number(b) - Number(a);
  if (aNum) return -1;
  if (bNum) return 1;
  return a.localeCompare(b);
}
