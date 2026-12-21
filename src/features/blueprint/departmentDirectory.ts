/**
 * Pure helpers for the public Blueprint department directory (/blueprint).
 *
 * Kept free of React and icon imports so `node --test` can exercise them
 * without a bundler.
 *
 * Departments are grouped by field of study (the same groups as the Exit Exam
 * hub), not by the backend `college` relation: many departments carry a
 * placeholder college there (Economics under "College of Medicine",
 * Chemistry under "College of Computing"), so it can't be shown to students.
 */

import {
  DEPARTMENT_FIELDS,
  EXIT_EXAM_CATEGORY_ID,
  cleanDepartmentName,
  departmentField,
} from "../../shared/lib/exitExamDepartments.ts";
import { formatDepartmentName } from "../../shared/lib/departmentName.ts";

export interface DirectoryDepartment {
  id: number;
  name: string;
  abbreviation?: string | null;
  college?: { id?: number; name?: string; abbreviation?: string | null } | null;
  exam_category_id?: number | null;
  exams_count?: number | null;
  exams?: Array<{ id: number; exam_title?: string; category_id?: number | null }>;
  /** Academic year of the department's newest published blueprint, as recorded. */
  academic_year?: string | null;
}

/**
 * Number of Exit Exam exams a department has. The embedded list is preferred
 * because `exams_count` also counts the department's exams in other
 * categories (e.g. Real Exam sessions), which this page doesn't link to.
 */
export function departmentExamCount(d: DirectoryDepartment): number {
  const n = Array.isArray(d.exams)
    ? d.exams.filter((e) => e.category_id == null || Number(e.category_id) === EXIT_EXAM_CATEGORY_ID).length
    : d.exams_count ?? 0;
  const num = Number(n);
  return Number.isFinite(num) && num > 0 ? num : 0;
}

/**
 * Display name with known misspellings and stray spaces fixed, and backend
 * "A || B" names shown as "A / B" (as on the Exit Exam pages).
 */
export function departmentDisplayName(d: Pick<DirectoryDepartment, "name">): string {
  return formatDepartmentName(cleanDepartmentName(d.name));
}

/** Short tile label: the abbreviation when short enough, else the name's initials. */
export function departmentMonogram(d: Pick<DirectoryDepartment, "name" | "abbreviation">): string {
  const abbr = (d.abbreviation ?? "").trim();
  if (abbr && abbr.length <= 4) return abbr.toUpperCase();
  const words = cleanDepartmentName(d.name)
    .replace(/[^A-Za-z\s&]/g, " ")
    .split(/\s+/)
    .filter((w) => w && !/^(and|of|the|&|for|in)$/i.test(w));
  const initials = words.slice(0, 2).map((w) => w[0]!.toUpperCase()).join("");
  return initials || d.name.slice(0, 2).toUpperCase();
}

/** Group label for a department: its field of study. */
export function departmentGroupName(d: DirectoryDepartment): string {
  return departmentField(cleanDepartmentName(d.name));
}

/** Case-insensitive search over name, abbreviation and field. */
export function matchesDepartmentQuery(d: DirectoryDepartment, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return [cleanDepartmentName(d.name), d.abbreviation, departmentGroupName(d)]
    .filter(Boolean)
    .join(" ")
    .toLowerCase()
    .includes(q);
}

export interface DepartmentGroup {
  name: string;
  departments: DirectoryDepartment[];
}

/**
 * Filter by query and (optionally) one field, grouped in the hub's field
 * order, departments A–Z inside each group.
 */
export function buildDepartmentGroups(
  departments: DirectoryDepartment[],
  query: string,
  group: string | null = null,
): DepartmentGroup[] {
  const map = new Map<string, DirectoryDepartment[]>();
  for (const d of departments) {
    if (!d?.name || !matchesDepartmentQuery(d, query)) continue;
    const g = departmentGroupName(d);
    if (group && g !== group) continue;
    const list = map.get(g);
    if (list) list.push(d);
    else map.set(g, [d]);
  }
  const order = (name: string) => {
    const i = (DEPARTMENT_FIELDS as readonly string[]).indexOf(name);
    return i === -1 ? DEPARTMENT_FIELDS.length : i;
  };
  return [...map.entries()]
    .sort(([a], [b]) => order(a) - order(b) || a.localeCompare(b))
    .map(([name, list]) => ({
      name,
      departments: [...list].sort((a, b) =>
        cleanDepartmentName(a.name).localeCompare(cleanDepartmentName(b.name)),
      ),
    }));
}

/** Distinct group names with their department counts, in display order. */
export function departmentGroupCounts(departments: DirectoryDepartment[]): Array<{ name: string; count: number }> {
  return buildDepartmentGroups(departments, "").map((g) => ({ name: g.name, count: g.departments.length }));
}
