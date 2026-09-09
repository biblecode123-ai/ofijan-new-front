import {
  BookOpenCheck,
  Briefcase,
  Building2,
  GraduationCap,
  Sparkles,
  Target,
  type LucideIcon,
} from "lucide-react";

/**
 * Single source of truth for exam-category metadata (id → name/slug/color/icon).
 *
 * The ids mirror the backend `exam_categories` table (ofijan-backend):
 *   1 Grade 6 · 2 Grade 8 · 3 Grade 12-natural · 4 COC · 5 Exit Exam ·
 *   6 Job Exam · 7 GAT · 8 Real Exam · 9 Quiz · 10 Grade 12-social ·
 *   11 Freshman Exam (referenced by departments; not yet returned by
 *   /exam-categories, so surfaces that fetch the list still need this entry).
 *
 * When the backend adds/renames a category, update ONLY this file — every
 * surface (Blueprint pages, Short Notes, student blueprint picker, Home
 * departments grid) reads from here.
 */

export interface ExamCategoryMeta {
  id: number;
  name: string;
  slug: string;
}

export const EXAM_CATEGORY_LIST: ExamCategoryMeta[] = [
  { id: 1, name: "Grade 6", slug: "grade-6" },
  { id: 2, name: "Grade 8", slug: "grade-8" },
  { id: 3, name: "Grade 12-natural", slug: "grade-12-natural" },
  { id: 4, name: "COC", slug: "coc" },
  { id: 5, name: "Exit Exam", slug: "exit-exam" },
  { id: 6, name: "Job Exam", slug: "job-exam" },
  { id: 7, name: "GAT", slug: "gat" },
  { id: 8, name: "Real Exam", slug: "real-exam" },
  { id: 9, name: "Quiz", slug: "quiz" },
  { id: 10, name: "Grade 12-social", slug: "grade-12-social" },
  { id: 11, name: "Freshman Exam", slug: "freshman-exam" },
];

export const EXAM_CATEGORY_NAMES: Record<number, string> = Object.fromEntries(
  EXAM_CATEGORY_LIST.map((c) => [c.id, c.name]),
);

/** Tailwind badge classes (bg/text/border) per category id. */
export const EXAM_CATEGORY_COLORS: Record<number, string> = {
  1: "bg-emerald-100 text-emerald-800 border-emerald-200",
  2: "bg-blue-100 text-blue-800 border-blue-200",
  3: "bg-purple-100 text-purple-800 border-purple-200",
  4: "bg-amber-100 text-amber-800 border-amber-200",
  5: "bg-red-100 text-red-800 border-red-200",
  6: "bg-orange-100 text-orange-800 border-orange-200",
  7: "bg-indigo-100 text-indigo-800 border-indigo-200",
  8: "bg-rose-100 text-rose-800 border-rose-200",
  9: "bg-yellow-100 text-yellow-800 border-yellow-200",
  10: "bg-violet-100 text-violet-800 border-violet-200",
  11: "bg-teal-100 text-teal-800 border-teal-200",
};

export const EXAM_CATEGORY_ICONS: Record<number, LucideIcon> = {
  1: BookOpenCheck,
  2: BookOpenCheck,
  3: GraduationCap,
  4: Building2,
  5: GraduationCap,
  6: Briefcase,
  7: Target,
  8: GraduationCap,
  9: Sparkles,
  10: BookOpenCheck,
  11: GraduationCap,
};

const DEFAULT_NAME = "General";
const DEFAULT_COLOR = "bg-gray-100 text-gray-700 border-gray-200";
const DEFAULT_ICON = BookOpenCheck;

/** Backend ids arrive as numbers or numeric strings; anything else → null. */
function parseId(id: number | string | null | undefined): number | null {
  if (id === null || id === undefined) return null;
  const numId = typeof id === "number" ? id : parseInt(id, 10);
  return Number.isFinite(numId) ? numId : null;
}

/** Display name for a category id (falls back to "General" for unknown ids). */
export function examCategoryName(
  id: number | string | null | undefined,
  fallback: string = DEFAULT_NAME,
): string {
  const numId = parseId(id);
  return (numId !== null && EXAM_CATEGORY_NAMES[numId]) || fallback;
}

/** Badge color classes for a category id. */
export function examCategoryColor(id: number | string | null | undefined): string {
  const numId = parseId(id);
  return (numId !== null && EXAM_CATEGORY_COLORS[numId]) || DEFAULT_COLOR;
}

/** Lucide icon for a category id. */
export function examCategoryIcon(
  id: number | string | null | undefined,
  fallback: LucideIcon = DEFAULT_ICON,
): LucideIcon {
  const numId = parseId(id);
  return (numId !== null && EXAM_CATEGORY_ICONS[numId]) || fallback;
}
