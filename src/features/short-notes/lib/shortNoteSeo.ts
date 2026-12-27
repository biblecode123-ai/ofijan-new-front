/**
 * Titles and descriptions for the short-notes browse pages, built from the
 * curriculum names the backend returns (or a plain fallback when it can't be
 * reached). Pure, so it can be unit tested with `node --test`.
 */

export type CurriculumLevel = "course" | "chapter" | "topic" | "subtopic";

type Json = Record<string, unknown>;

function isRecord(value: unknown): value is Json {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function firstText(...values: unknown[]): string | null {
  for (const value of values) {
    if (typeof value === "string" && value.trim()) return value.replace(/\s+/g, " ").trim();
  }
  return null;
}

/** The record inside `{ data: { data: x } }`, `{ data: x }` or a bare `x`. */
function unwrap(json: unknown): Json | null {
  if (!isRecord(json)) return null;
  const data = json.data;
  if (isRecord(data) && isRecord(data.data)) return data.data;
  if (isRecord(data)) return data;
  return json;
}

export interface CurriculumNames {
  name: string;
  /** The course a chapter belongs to, when the response includes it. */
  courseName: string | null;
}

/** The display name of a curriculum record, the same fields the browse pages show. */
export function curriculumNamesFrom(level: CurriculumLevel, json: unknown): CurriculumNames | null {
  const rec = unwrap(json);
  if (!rec) return null;
  const name =
    level === "course"
      ? firstText(rec.name)
      : level === "chapter"
        ? firstText(rec.title, rec.name)
        : level === "topic"
          ? firstText(rec.topic_name, rec.name)
          : firstText(rec.title, rec.name);
  if (!name) return null;
  const course = isRecord(rec.course) ? firstText(rec.course.name) : null;
  return { name, courseName: level === "chapter" ? course : null };
}

const LEVEL_FALLBACK: Record<CurriculumLevel, { title: string; description: string; noIndex: true }> = {
  course: {
    title: "Course Short Notes by Chapter",
    description: "Exit exam revision short notes for this course on Ofijan, organised by chapter, topic and subtopic.",
    noIndex: true,
  },
  chapter: {
    title: "Chapter Short Notes by Topic",
    description: "Exit exam revision short notes for this chapter on Ofijan, organised by topic and subtopic.",
    noIndex: true,
  },
  topic: {
    title: "Topic Short Notes by Subtopic",
    description: "Exit exam revision short notes for this topic on Ofijan, organised by subtopic.",
    noIndex: true,
  },
  subtopic: {
    title: "Subtopic Short Note",
    description: "A concise exit exam revision note for this subtopic on Ofijan.",
    noIndex: true,
  },
};

/** Page title and description for a short-notes browse page. */
export function shortNotePageSeo(
  level: CurriculumLevel,
  names: CurriculumNames | null,
): { title: string; description: string; noIndex: true } {
  if (!names) return LEVEL_FALLBACK[level];
  const { name, courseName } = names;
  switch (level) {
    case "course":
      return {
        title: `${name} Short Notes`,
        description: `Exit exam revision short notes for ${name} on Ofijan, organised by chapter, topic and subtopic.`,
        noIndex: true,
      };
    case "chapter":
      return {
        title: courseName ? `${name} - ${courseName} Short Notes` : `${name} Short Notes`,
        description: `Exit exam revision short notes for ${name}${courseName ? ` (${courseName})` : ""} on Ofijan, organised by topic and subtopic.`,
        noIndex: true,
      };
    case "topic":
      return {
        title: `${name} Short Notes`,
        description: `Exit exam revision short notes for ${name} on Ofijan, organised by subtopic.`,
        noIndex: true,
      };
    case "subtopic":
      return {
        title: `${name} Short Note`,
        description: `A concise exit exam revision note on ${name} on Ofijan.`,
        noIndex: true,
      };
  }
}
