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
