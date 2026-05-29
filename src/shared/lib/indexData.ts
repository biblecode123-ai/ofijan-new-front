/** Shared index-page data shape and normalizers (server + client). */

export interface PlatformStatsRaw {
  total_exams?: number;
  total_questions?: number;
  total_categories?: number;
  total_students?: number;
}

export interface IndexData {
  categories: unknown[];
  exams: unknown[];
  posts: unknown[];
  scholarships: unknown[];
  testimonials: unknown[];
  departments: unknown[];
  stats?: PlatformStatsRaw;
}

const EMPTY_INDEX: IndexData = {
  categories: [],
  exams: [],
  posts: [],
  scholarships: [],
  testimonials: [],
  departments: [],
};

function unwrapList<T>(value: unknown): T[] {
  if (Array.isArray(value)) return value as T[];
  if (value && typeof value === "object" && "data" in value) {
    const data = (value as { data?: unknown }).data;
    return Array.isArray(data) ? (data as T[]) : [];
  }
  return [];
}

export function normalizeCategories(raw: unknown[]): unknown[] {
  return raw
    .filter((c) => Number((c as { exam_count?: number; exams_count?: number }).exam_count ?? (c as { exams_count?: number }).exams_count ?? 0) > 0)
    .sort(
      (a, b) =>
        Number((b as { exam_count?: number; exams_count?: number }).exam_count ?? (b as { exams_count?: number }).exams_count ?? 0) -
        Number((a as { exam_count?: number; exams_count?: number }).exam_count ?? (a as { exams_count?: number }).exams_count ?? 0),
    )
    .slice(0, 12);
}

export function normalizeExams(raw: unknown[]): unknown[] {
  return raw.map((e) => {
    const exam = e as Record<string, unknown>;
    const count = Number(
      exam.total_questions_count ??
        exam.questions_count ??
        exam.question_count ??
        exam.total_questions ??
        exam.totalQuestions ??
        0,
    );
    return { ...exam, totalQuestions: count };
  });
}

export function buildIndexData(parts: {
  categories?: unknown;
  exams?: unknown;
  posts?: unknown;
  scholarships?: unknown;
  testimonials?: unknown;
  departments?: unknown;
  stats?: PlatformStatsRaw;
}): IndexData {
  let categories = unwrapList(parts.categories);
  if (categories.length === 0) {
    categories = [];
  } else {
    categories = normalizeCategories(categories);
  }

  return {
    categories,
    exams: normalizeExams(unwrapList(parts.exams)),
    posts: unwrapList(parts.posts),
    scholarships: unwrapList(parts.scholarships),
    testimonials: unwrapList(parts.testimonials),
    departments: unwrapList(parts.departments),
    stats: parts.stats,
  };
}

export { EMPTY_INDEX };
