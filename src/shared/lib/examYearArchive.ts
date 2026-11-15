import {
  academicYearKey,
  canonicalAcademicYearLabel,
} from "./academicYear.ts";

/**
 * Year-archive normalization shared by /api/exams/year-groups and
 * /api/exams/by-year so the cards and the detail page always agree.
 *
 * The CMS `academic_year` column is free text. Production data contains
 * "2015", "2015 E.C.", "2017/18"-style variants — all Ethiopian-calendar
 * labels for the same year — plus occasional garbage (e.g. an email address
 * typed into the field). The archive groups by the numeric core via
 * academicYearKey, but only digit-bearing labels classify as a year;
 * anything else falls into "unclassified" instead of becoming a bogus card.
 */

const DIGITS_ONLY = /^\d+$/;

/** Sentinel year param values that mean "no confirmed year". */
export const UNCLASSIFIED_YEAR_PARAMS = new Set(["unknown", "__none__"]);

/**
 * First non-empty year-ish value on an exam record.
 * Checks academic_year, academicYear, then year — the same precedence the
 * by-year route historically used.
 */
export function examYearLabel(
  exam: Record<string, unknown>,
): string | null {
  for (const field of ["academic_year", "academicYear", "year"] as const) {
    const value = exam[field];
    if (value != null && String(value).trim() !== "") {
      return String(value).trim();
    }
  }
  return null;
}

/**
 * Canonical grouping key for the year archive, or null when the exam has
 * no usable year (empty, or a label with no digits such as "sysadmin@…").
 * "2015", "2015 E.C." and "2015/16" all key to "2015".
 */
export function examYearKey(
  exam: Record<string, unknown>,
): string | null {
  return archiveYearKey(examYearLabel(exam));
}

/** Key for a raw year label (or a `?year=` param), digits only. */
export function archiveYearKey(label: string | null | undefined): string | null {
  if (label == null) return null;
  const trimmed = String(label).trim();
  if (trimmed === "") return null;
  const key = academicYearKey(trimmed);
  return key !== null && DIGITS_ONLY.test(key) ? key : null;
}

export interface YearArchiveGroup {
  /** Canonical numeric key, e.g. "2015". */
  key: string;
  /** Display label, e.g. "2015 E.C.". */
  label: string;
  count: number;
}

/**
 * Group exams into year cards. `exams` must already be department-filtered
 * by the caller. Returns groups sorted newest → oldest.
 */
export function groupExamsByYear(
  exams: Record<string, unknown>[],
): { groups: YearArchiveGroup[]; unclassifiedCount: number } {
  const byKey = new Map<
    string,
    { count: number; variants: Set<string>; firstSeen: string }
  >();
  let unclassifiedCount = 0;

  for (const exam of exams) {
    const label = examYearLabel(exam);
    const key = archiveYearKey(label);
    if (key === null) {
      unclassifiedCount++;
      continue;
    }
    const group = byKey.get(key);
    if (group) {
      group.count++;
      if (label !== null) group.variants.add(label);
    } else {
      byKey.set(key, {
        count: 1,
        variants: label !== null ? new Set([label]) : new Set(),
        firstSeen: label ?? key,
      });
    }
  }

  const groups = Array.from(byKey.entries())
    .map(([key, g]) => ({
      key,
      label: canonicalAcademicYearLabel(g.variants, g.firstSeen),
      count: g.count,
    }))
    .sort(
      (a, b) =>
        Number(b.key) - Number(a.key) ||
        b.key.localeCompare(a.key) ||
        a.label.localeCompare(b.label),
    );

  return { groups, unclassifiedCount };
}

/**
 * Filter exams for the year-detail page. `requestedYear` is the raw
 * `?year=` param — it may be a canonical key ("2015"), a full label
 * ("2015 E.C."), or a sentinel ("unknown" / "__none__"). Returns [] for
 * unusable params so callers render an empty state rather than erroring.
 */
export function filterExamsByYear<T extends Record<string, unknown>>(
  exams: T[],
  requestedYear: string | null,
): T[] {
  const param = (requestedYear ?? "").trim();
  if (UNCLASSIFIED_YEAR_PARAMS.has(param)) {
    return exams.filter((exam) => examYearKey(exam) === null);
  }
  const key = archiveYearKey(param);
  if (key === null) return [];
  return exams.filter((exam) => examYearKey(exam) === key);
}
