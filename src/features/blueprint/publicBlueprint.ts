/**
 * Pure helpers for the public blueprint pages (/blueprint and
 * /blueprint/department/{id}).
 *
 * Everything shown to students and crawlers is derived here from the backend
 * blueprint record, and only from it: a number that the record doesn't carry
 * (a weight, an item count, a date) is left out, never filled in.
 *
 * Kept free of React and server-only imports so `node --test` can exercise it.
 */

import type { Blueprint, BlueprintCourse, BlueprintOutcome } from "../../shared/lib/apiTypes.ts";

/* ─── Raw shapes the backend may send beyond the shared Blueprint type ──── */

interface RawRef {
  id?: number | string;
  name?: string | null;
  title?: string | null;
  topic_name?: string | null;
  code?: string | null;
}

/** Newer CMS structure: an area is a course reference, competencies are chapter/topic references. */
export interface RawBlueprintArea {
  id?: number;
  name?: string | null;
  weight_percentage?: string | number | null;
  is_active?: boolean | number | string | null;
  course?: RawRef | null;
  competencies?: Array<{
    name?: string | null;
    question_count?: number | string | null;
    chapter?: RawRef | null;
    topic?: RawRef | null;
    sub_topic?: RawRef | null;
    subTopic?: RawRef | null;
  }> | null;
}

export type RawBlueprint = Blueprint & {
  name?: string | null;
  is_active?: boolean | number | string | null;
  areas?: RawBlueprintArea[] | null;
  areas_count?: number | null;
};

/* ─── Published check ───────────────────────────────────────────────────── */

/** `is_active` is a boolean column (default true); MySQL can send it as 0/1 or "0"/"1". */
export function isActiveFlag(value: unknown): boolean {
  return !(value === false || value === 0 || value === "0" || value === "false");
}

/**
 * A blueprint row from the light list endpoint (`/v1/blueprints/department/{id}`,
 * which carries `themes_count` but no tree) that may be published: active, and
 * not known to be empty. The department page still checks the full tree.
 */
export function isListedBlueprint(row: Partial<RawBlueprint> | null | undefined): boolean {
  if (!row || !isActiveFlag(row.is_active)) return false;
  const themes = row.themes_count;
  const areas = row.areas_count;
  if (themes == null && areas == null) return true;
  return Number(themes ?? 0) > 0 || Number(areas ?? 0) > 0;
}

/** Number in a "2016", "2016 E.C." or "2015/16" academic year label, for sorting. */
function yearNumber(label: unknown): number {
  const m = String(label ?? "").match(/\d{4}/);
  return m ? Number(m[0]) : 0;
}

/* ─── Outline ───────────────────────────────────────────────────────────── */

export interface OutlineChapter {
  name: string;
  topics: string[];
}

export interface OutlineCourse {
  name: string;
  /** Curriculum course ID, when the published blueprint references one. */
  courseId: number | null;
  code: string | null;
  /** Share of the exam, only when the record sets one above zero. */
  weight: number | null;
  /** Planned number of questions, only when the record carries an item distribution. */
  items: number | null;
  cognitive: number | null;
  attitude: number | null;
  psychomotor: number | null;
  generalObjective: string | null;
  chapters: OutlineChapter[];
  outcomes: string[];
}

export interface OutlineTheme {
  /** Null for the newer course-area structure, which has no themes. */
  name: string | null;
  share: number | null;
  courses: OutlineCourse[];
}

function positive(value: unknown): number | null {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 100) / 100 : null;
}

function text(value: unknown): string {
  return String(value ?? "").replace(/\s+/g, " ").trim();
}

function refName(ref: RawRef | null | undefined): string {
  return text(ref?.name ?? ref?.topic_name ?? ref?.title);
}

/** Chapters with their topics, in first-seen order, from chapter/topic references. */
function collectChapters(refs: Array<{ chapter?: RawRef | null; topic?: RawRef | null }>): OutlineChapter[] {
  const chapters = new Map<string, Set<string>>();
  for (const r of refs) {
    const chapter = refName(r.chapter);
    if (!chapter) continue;
    const topics = chapters.get(chapter) ?? new Set<string>();
    const topic = refName(r.topic);
    if (topic) topics.add(topic);
    chapters.set(chapter, topics);
  }
  return [...chapters.entries()].map(([name, topics]) => ({ name, topics: [...topics] }));
}

function courseFromThemeCourse(c: BlueprintCourse): OutlineCourse | null {
  const name = text(c.course?.name);
  if (!name) return null;
  const dist = c.itemDistribution ?? c.item_distribution ?? null;
  const outcomes: BlueprintOutcome[] = Array.isArray(c.outcomes) ? c.outcomes : [];
  const courseId = Number(c.course?.id);
  return {
    name,
    courseId: Number.isInteger(courseId) && courseId > 0 ? courseId : null,
    code: text(c.course?.code) || null,
    weight: positive(c.weight_percentage),
    items: dist ? positive(dist.total_items) : null,
    cognitive: dist ? positive(dist.cognitive_items) : null,
    attitude: dist ? positive(dist.attitude_items) : null,
    psychomotor: dist ? positive(dist.psychomotor_items) : null,
    generalObjective: text(c.general_objective) || null,
    chapters: collectChapters(outcomes),
    outcomes: [...new Set(outcomes.map((o) => text(o.objective_statement)).filter(Boolean))],
  };
}

function courseFromArea(a: RawBlueprintArea): OutlineCourse | null {
  if (!isActiveFlag(a.is_active)) return null;
  const name = refName(a.course) || text(a.name);
  if (!name) return null;
  const competencies = Array.isArray(a.competencies) ? a.competencies : [];
  const counted = competencies.map((c) => positive(c.question_count)).filter((n): n is number => n != null);
  const courseId = Number(a.course?.id);
  return {
    name,
    courseId: Number.isInteger(courseId) && courseId > 0 ? courseId : null,
    code: text(a.course?.code) || null,
    weight: positive(a.weight_percentage),
    items: counted.length ? counted.reduce((s, n) => s + n, 0) : null,
    cognitive: null,
    attitude: null,
    psychomotor: null,
    generalObjective: null,
    chapters: collectChapters(competencies),
    outcomes: [],
  };
}

/**
 * Themes and courses of one blueprint. The theme structure is used when it has
 * courses; otherwise the newer course-area structure.
 */
export function blueprintOutline(bp: RawBlueprint | null | undefined): OutlineTheme[] {
  if (!bp) return [];
  const themes: OutlineTheme[] = (Array.isArray(bp.themes) ? bp.themes : [])
    .map((t) => ({
      name: text(t.name) || null,
      share: positive(t.theme_share_percentage),
      courses: (Array.isArray(t.courses) ? t.courses : [])
        .map(courseFromThemeCourse)
        .filter((c): c is OutlineCourse => c !== null),
    }))
    .filter((t) => t.courses.length > 0);
  if (themes.length > 0) return themes;

  const areaCourses = (Array.isArray(bp.areas) ? bp.areas : [])
    .map(courseFromArea)
    .filter((c): c is OutlineCourse => c !== null);
  return areaCourses.length ? [{ name: null, share: null, courses: areaCourses }] : [];
}

/** Active, with at least one named course: the only blueprints shown or indexed. */
export function isPublishedBlueprint(bp: RawBlueprint | null | undefined): boolean {
  return Boolean(bp) && isActiveFlag(bp!.is_active) && blueprintOutline(bp).length > 0;
}

/** The newest published blueprint of a department, or null. */
export function pickPublishedBlueprint(list: RawBlueprint[] | null | undefined): RawBlueprint | null {
  const published = (Array.isArray(list) ? list : []).filter(isPublishedBlueprint);
  published.sort(
    (a, b) =>
      yearNumber(b.academic_year_ec) - yearNumber(a.academic_year_ec) ||
      String(b.created_at ?? "").localeCompare(String(a.created_at ?? "")) ||
      Number(b.id ?? 0) - Number(a.id ?? 0),
  );
  return published[0] ?? null;
}

/* ─── Facts and summary ─────────────────────────────────────────────────── */

export interface BlueprintFacts {
  /** Label the record gives this blueprint (e.g. a version name), if any. */
  title: string | null;
  academicYear: string | null;
  publishedDate: string | null;
  compiledBy: string | null;
}

export function blueprintFacts(bp: RawBlueprint): BlueprintFacts {
  return {
    title: text(bp.name) || null,
    academicYear: text(bp.academic_year_ec) || null,
    publishedDate: text(bp.published_date) || null,
    compiledBy: text(bp.compiled_by) || null,
  };
}

/** "2016" -> "2016 E.C."; labels that already name the calendar are kept. */
export function formatAcademicYear(label: string | null): string | null {
  if (!label) return null;
  return /e\.?\s?c\.?|g\.?\s?c\.?|\//i.test(label) || !/^\d{4}$/.test(label) ? label : `${label} E.C.`;
}

export interface BlueprintSummary {
  themes: number;
  courses: number;
  /** Sum of planned questions over the courses that state one; null when none do. */
  items: number | null;
  /** Courses that state an item count, so a partial total can be labelled as such. */
  coursesWithItems: number;
  chapters: number;
  outcomes: number;
}

export function summarizeOutline(outline: OutlineTheme[]): BlueprintSummary {
  const courses = outline.flatMap((t) => t.courses);
  const withItems = courses.filter((c) => c.items != null);
  return {
    themes: outline.filter((t) => t.name).length,
    courses: courses.length,
    items: withItems.length ? withItems.reduce((s, c) => s + (c.items ?? 0), 0) : null,
    coursesWithItems: withItems.length,
    chapters: courses.reduce((s, c) => s + c.chapters.length, 0),
    outcomes: courses.reduce((s, c) => s + c.outcomes.length, 0),
  };
}

/**
 * Meta description for a department blueprint page, built only from the
 * record, kept under ~160 characters where possible.
 */
export function blueprintDescription(department: string, summary: BlueprintSummary, facts: BlueprintFacts): string {
  const parts = [`${summary.courses} course${summary.courses === 1 ? "" : "s"}`];
  if (summary.themes > 0) parts[0] += ` in ${summary.themes} theme${summary.themes === 1 ? "" : "s"}`;
  const year = formatAcademicYear(facts.academicYear);
  const lead = `${department} exit exam blueprint${year ? ` (${year})` : ""}: ${parts[0]}`;
  const items =
    summary.items != null && summary.coursesWithItems === summary.courses ? `, ${summary.items} planned questions` : "";
  return `${lead}${items}, with chapters, topics and learning outcomes to plan your revision.`;
}
