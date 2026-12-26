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
  /** Route override for categories that live outside /exams/{slug}. */
  path?: string;
}

export const EXAM_CATEGORY_LIST: ExamCategoryMeta[] = [
  { id: 1, name: "Grade 6", slug: "grade-6" },
  { id: 2, name: "Grade 8", slug: "grade-8" },
  { id: 3, name: "Grade 12-natural", slug: "grade-12-natural" },
  { id: 4, name: "COC", slug: "coc" },
  { id: 5, name: "Exit Exam", slug: "exit-exam" },
  { id: 6, name: "Job Exam", slug: "job-exam" },
  { id: 7, name: "NGAT", slug: "gat" },
  { id: 8, name: "Real Exam", slug: "real-exam", path: "/real-exam" },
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

/**
 * Link target for a category: uses the explicit `path` override when the
 * category lives outside /exams/{slug} (Real Exam → /real-exam),
 * otherwise /exams/{slug}. Unknown slugs still get the
 * conventional route so new backend categories link sensibly by default.
 */
export function examCategoryHref(slugOrId: number | string): string {
  const cat =
    typeof slugOrId === "number"
      ? EXAM_CATEGORY_LIST.find((c) => c.id === slugOrId)
      : EXAM_CATEGORY_LIST.find((c) => c.slug === slugOrId);
  if (cat) return cat.path ?? `/exams/${cat.slug}`;
  return typeof slugOrId === "string" ? `/exams/${slugOrId}` : "/exams";
}

// ── Navbar Exams menu ────────────────────────────────────────────────
// Curated grouping + ordering of categories for the navbar dropdown.
// Labels/paths are resolved from EXAM_CATEGORY_LIST, so a rename here or in
// the list above updates the menu automatically.

/**
 * Backend category id for a frontend route slug (e.g. "gat" → 7).
 *
 * The backend resolves non-numeric category params by its own `slug` column,
 * and its slug for the NGAT/GAT category is not "gat" — so
 * /exams/public/category/gat returned 404 on every /exams/gat visit. Asking
 * by id avoids depending on the backend's slug spelling. Numeric input is
 * passed through; unknown slugs return null so callers can fall back.
 */
export function examCategoryIdForSlug(slugOrId: string | number | null | undefined): number | null {
  if (slugOrId == null) return null;
  const raw = String(slugOrId).trim().toLowerCase();
  if (raw === "") return null;
  if (/^\d+$/.test(raw)) return Number(raw);
  const aliases: Record<string, string> = { ngat: "gat", "ngat-gat": "gat", "gat-ngat": "gat", "exit-exams": "exit-exam" };
  const slug = aliases[raw] ?? raw;
  return EXAM_CATEGORY_LIST.find((c) => c.slug === slug)?.id ?? null;
}

const NAV_GROUP_IDS: Record<string, number[]> = {
  // Ofijan covers only the exit exam and NGAT (owner's decision, Dec 2026).
  Exams: [5, 7], // Exit Exam, NGAT
};

export interface ExamCategoryNavItem {
  id: number;
  slug: string;
  label: string;
  path: string;
}

export interface ExamCategoryNavGroup {
  title: string;
  items: ExamCategoryNavItem[];
}

/** Grouped exam categories for navbar-style menus (label + href per item). */
export const NAV_EXAM_CATEGORY_GROUPS: ExamCategoryNavGroup[] = Object.entries(
  NAV_GROUP_IDS,
).map(([title, ids]) => ({
  title,
  items: ids.map((id) => {
    const cat = EXAM_CATEGORY_LIST.find((c) => c.id === id)!;
    return { id: cat.id, slug: cat.slug, label: cat.name, path: cat.path ?? `/exams/${cat.slug}` };
  }),
}));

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

// ── Slug/id-icon + gradient lookups for surfaces that only hold a slug or name ──

/** Lucide icon for a category slug or name (e.g. "grade-8" or "Grade 8"). */
export function examCategoryIconForSlug(slugOrName: string | null | undefined, fallback: LucideIcon = DEFAULT_ICON): LucideIcon {
  const key = String(slugOrName ?? "").toLowerCase().trim();
  if (!key) return fallback;
  const cat = EXAM_CATEGORY_LIST.find(
    (c) => c.slug === key || c.name.toLowerCase() === key ||
      key.includes(c.slug) || key.startsWith(c.name.toLowerCase()),
  );
  if (cat) return EXAM_CATEGORY_ICONS[cat.id] ?? fallback;
  return fallback;
}

/** Tailwind gradient classes per category id (hero/heading backdrops). */
export const EXAM_CATEGORY_GRADIENTS: Record<number, string> = {
  1: "from-green-500 to-emerald-500",
  2: "from-blue-500 to-cyan-500",
  3: "from-purple-500 to-violet-500",
  4: "from-amber-500 to-yellow-500",
  5: "from-red-500 to-orange-500",
  6: "from-rose-500 to-pink-500",
  7: "from-indigo-500 to-blue-500",
  8: "from-rose-500 to-orange-500",
  9: "from-yellow-500 to-orange-500",
  10: "from-violet-500 to-fuchsia-500",
  11: "from-teal-500 to-cyan-500",
};

/**
 * Gradient classes for a category slug or name, with a sane default when the
 * category is unknown (new backend categories get the default, not a crash).
 */
export function examCategoryGradient(slugOrName: string | null | undefined, fallback = "from-primary to-purple-600"): string {
  const key = String(slugOrName ?? "").toLowerCase().trim();
  if (!key) return fallback;
  const cat = EXAM_CATEGORY_LIST.find(
    (c) => c.slug === key || c.name.toLowerCase() === key ||
      key.includes(c.slug) || key.startsWith(c.name.toLowerCase()),
  );
  if (cat) return EXAM_CATEGORY_GRADIENTS[cat.id] ?? fallback;
  return fallback;
}

/** Slug for a category name (e.g. "Grade 12 Exams" → "grade-12"); null when unknown. */
export function examCategorySlugForName(name: string | null | undefined): string | null {
  const key = String(name ?? "").toLowerCase().trim();
  if (!key) return null;
  const cat = EXAM_CATEGORY_LIST.find(
    (c) => key === c.name.toLowerCase() || key.startsWith(c.name.toLowerCase()),
  );
  return cat ? cat.slug : null;
}

/**
 * Ofijan covers only two exams: the national university exit exam and NGAT
 * (the National Graduate Admission Test, backend slug "gat"). Every other
 * category (Grade 6/8/12, COC, Job Exam, Freshman, Real Exam) is
 * hidden from student-facing grids, tabs, menus, the footer and the sitemap.
 * The backend still holds those categories; this only hides them.
 *
 * The ONE place this visibility rule is defined — every dashboard, category
 * page and browser that filters its grid uses it.
 */
export const FOCUS_CATEGORY_IDS: readonly number[] = [5, 7];

const FOCUS_CATEGORY_SLUGS = new Set(["exit-exam", "exit-exams", "gat", "ngat", "ngat-gat", "gat-ngat", "ngatgat"]);

export function isStudentFacingCategory(slugOrName: string | null | undefined): boolean {
  const key = String(slugOrName ?? "").toLowerCase().trim();
  if (!key) return true;
  // Accept both slug and human-name forms ("exit-exam" / "Exit Exam", "NGAT/GAT").
  const hyphenated = key.replace(/[\s/_]+/g, "-");
  if (FOCUS_CATEGORY_SLUGS.has(key) || FOCUS_CATEGORY_SLUGS.has(hyphenated)) return true;
  return /\bexit\b/.test(key) || /\bn?gat\b/.test(key);
}

/** True for the exit exam and NGAT category ids. */
export function isFocusCategoryId(id: number | string | null | undefined): boolean {
  const numId = parseId(id);
  return numId !== null && FOCUS_CATEGORY_IDS.includes(numId);
}

/**
 * The NGAT/GAT department rows (id 57 "NGAT/GAT", id 889 "GAT/NGAT") duplicate
 * the single /exams/gat page. Recognise them by category id or name so links
 * and the sitemap never point at the numeric /exams/department/{id} copies.
 */
export function isGatDepartment(dept: {
  id?: string | number | null;
  name?: string | null;
  exam_category_id?: string | number | null;
  category_id?: string | number | null;
}): boolean {
  const cat = parseId(dept?.exam_category_id ?? dept?.category_id);
  if (cat !== null && (cat === 7 || cat === 18)) return true;
  return /\b(ngat|gat)\b/i.test(String(dept?.name ?? ""));
}

/** Public URL for a NGAT/GAT department row: /exams/gat; null for any other row. */
export function gatDepartmentHref(dept: {
  id?: string | number | null;
  name?: string | null;
  exam_category_id?: string | number | null;
  category_id?: string | number | null;
}): string | null {
  return isGatDepartment(dept) ? "/exams/gat" : null;
}
