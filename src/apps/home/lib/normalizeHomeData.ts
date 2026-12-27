import { normalizeExamDurationMinutes } from "@shared/lib/examDuration";
import type { IndexData } from "@shared/lib/indexData";
import { isStudentFacingCategory } from "@shared/lib/examCategories";
import { toPublicTestimonials } from "@shared/lib/publicTestimonials";
import type {
  CategoryIconKey,
  HomeCategory,
  HomeDepartment,
  HomeExam,
  HomePost,
  HomeScholarship,
  HomeTestimonial,
  HomepageStats,
  HomepageViewModel,
  PlatformStatsPayload,
} from "./homeTypes";

export function getCategoryIconKey(name: string): CategoryIconKey {
  const n = name.toLowerCase();
  if (n.includes("math")) return "pen";
  if (n.includes("science") || n.includes("phys") || n.includes("chem") || n.includes("bio"))
    return "graduation";
  if (n.includes("business") || n.includes("econ") || n.includes("accounting")) return "briefcase";
  if (n.includes("social") || n.includes("history") || n.includes("geog")) return "globe";
  if (n.includes("grade 12") || n.includes("grade 8")) return "file";
  if (n.includes("university") || n.includes("exit")) return "building";
  if (n.includes("grade 6")) return "graduation";
  if (n.includes("coc")) return "building";
  if (n.includes("job")) return "briefcase";
  if (n.includes("gat")) return "globe";
  return "book";
}

function examCategoryName(exam: Record<string, unknown>): string {
  const cat = exam.category ?? exam.exam_category;
  if (typeof cat === "object" && cat !== null) {
    const o = cat as Record<string, unknown>;
    return String(o.name || o.category_name || "General");
  }
  return String(cat || exam.category_name || exam.exam_type || "Uncategorized");
}

function questionCount(exam: Record<string, unknown>): number {
  const q = Number(
    exam.totalQuestions ??
      exam.question_count ??
      exam.total_questions ??
      exam.questions_count ??
      exam.questionCount ??
      0,
  );
  // Return 0 for missing counts instead of fabricating a value; consumers
  // show a neutral label ("General") when the count is unknown.
  return q > 0 ? q : 0;
}

/**
 * Extract a per-exam attempt count from any of the field names the backend
 * may expose (e.g. attempt_count, attempts_count, total_attempts, times_taken,
 * popularity). Returns 0 when the API doesn't provide it.
 */
function examAttemptCount(exam: Record<string, unknown>): number {
  const value = Number(
    exam.attempt_count ??
      exam.attempts_count ??
      exam.total_attempts ??
      exam.times_attempted ??
      exam.times_taken ??
      exam.taken_count ??
      exam.popularity ??
      0,
  );
  return value > 0 ? value : 0;
}

/**
 * Sort exams by number of attempts (desc) and return the top `limit`.
 * Exams without attempt data keep their original order behind any that have it.
 */
export function rankFeaturedExams(exams: HomeExam[], limit = 10): HomeExam[] {
  const withAttempts = exams.filter((e) => (e.attempts ?? 0) > 0);
  const withoutAttempts = exams.filter((e) => !(e.attempts ?? 0));
  const ranked = [...withAttempts].sort((a, b) => (b.attempts ?? 0) - (a.attempts ?? 0));
  return [...ranked, ...withoutAttempts].slice(0, limit);
}

function examsMatchCategory(exam: Record<string, unknown>, cat: HomeCategory): boolean {
  const examCat = examCategoryName(exam).toLowerCase().trim();
  const catName = cat.name.toLowerCase().trim();
  const hasNatural = examCat.includes("natural");
  const hasSocial = examCat.includes("social");
  const catHasNatural = catName.includes("natural");
  const catHasSocial = catName.includes("social");
  if (catName.includes("12")) {
    if (catHasNatural && !hasNatural) return false;
    if (catHasSocial && !hasSocial) return false;
    if (!catHasNatural && !catHasSocial && (hasNatural || hasSocial)) return false;
  }
const gradeMatch =
    examCat.includes("grade") &&
    catName.includes("grade") &&
    Boolean(examCat.match(/\d+/) && catName.match(/\d+/) && examCat.match(/\d+/)![0] === catName.match(/\d+/)![0]);
  return (
  examCat === catName ||
    examCat.includes(catName) ||
    catName.includes(examCat) ||
    examCat.replace(/-/g, " ").includes(catName) ||
    catName.replace(/-/g, " ").includes(examCat) ||
    gradeMatch
  );
}

function mapRawCategories(raw: unknown[]): HomeCategory[] {
  return raw.map((item) => {
    const cat = item as Record<string, unknown>;
    const name = String(cat.name || cat.category_name || "Unknown");
    return {
      id: (cat.id as string | number) ?? name,
      name,
      slug: String(cat.slug || name.toLowerCase().replace(/\s+/g, "-")),
      description: String(
        cat.description ||
          cat.description_text ||
          `Explore ${name} exams and assessments`,
      ),
      exam_count: Number(cat.exam_count || cat.exams_count || cat.total_exams || 0),
      attempt_count: Number(cat.attempt_count || 0),

      total_questions: Number(cat.total_questions || cat.questions_count || 0),

      avg_duration: Number(cat.avg_duration || cat.average_duration || 0),

      iconKey: getCategoryIconKey(name),

      is_premium: Boolean(cat.is_premium),

      is_real_exam: Boolean(cat.is_real_exam),

    };

  });

}



function mapRawExams(raw: unknown[]): HomeExam[] {
  return raw.map((item) => {
    const exam = item as Record<string, unknown>;
    const category = examCategoryName(exam);
    const categoryUnitData = [exam.category, exam.exam_category]
      .find((value) => value !== null && typeof value === "object") as Record<string, unknown> | undefined;
    const unitFlag = exam.time_limit_unit_seconds ?? categoryUnitData?.time_limit_unit_seconds;
    const categoryUsesSeconds = unitFlag === true || unitFlag === 1 || unitFlag === "1";
    const hasDuration = Number(exam.duration) > 0;
    const hasTotalTime = Number(exam.total_time) > 0;
    const durationValue = hasDuration
      ? exam.duration
      : hasTotalTime
        ? exam.total_time
        : exam.average_time ?? 60;
    const duration =
      !hasDuration && hasTotalTime && categoryUsesSeconds
        ? Math.ceil(Number(durationValue) / 60)
        : normalizeExamDurationMinutes(durationValue) ?? 60;
    const premiumValue = exam.isPremium ?? exam.is_premium;
    const isPremium = premiumValue === true || premiumValue === 1 || premiumValue === "1";

    return {
      id: String(exam.id),
      name: String(exam.name || exam.exam_title || exam.title || `Exam #${exam.id}`),
      category,
      category_id: (exam.category_id ?? exam.exam_category_id) as string | number | undefined,
      topic: String(exam.topic || exam.exam_type || "General"),
      totalQuestions: questionCount(exam),
      duration,
      hasGamingMode:
        Boolean(exam.hasGamingMode || exam.has_gaming_mode) &&
        category.toLowerCase().includes("quiz"),
      isPremium,
      academicYear:
        exam.academic_year != null && String(exam.academic_year).trim() !== ""
          ? String(exam.academic_year).trim()
          : null,
      department_id: exam.department_id as string | number | undefined,
      attempts: examAttemptCount(exam),
    };
  });
}

function enrichCategoriesWithExams(categories: HomeCategory[], exams: HomeExam[]): HomeCategory[] {

  return categories.map((cat) => {

    const matched = exams.filter((e) =>

      examsMatchCategory(e as unknown as Record<string, unknown>, cat),

    );

    if (matched.length === 0) return cat;



    const calculatedQuestions = matched.reduce((sum, e) => sum + (e.totalQuestions ?? 0), 0);

    const total_questions = Math.max(cat.total_questions, calculatedQuestions);



    let avg_duration = cat.avg_duration;

    if (!avg_duration) {

      const totalDur = matched.reduce((sum, e) => sum + (e.duration ?? 0), 0);

      avg_duration = Math.round(totalDur / matched.length) || 60;

    }



    return {

      ...cat,

      exam_count: Math.max(cat.exam_count, matched.length),

      total_questions,

      avg_duration,

    };

  });

}



export function mapPlatformStats(raw?: PlatformStatsPayload | null): HomepageStats {
  return {
    examCount: Number(raw?.total_exams ?? 0),
    categoryCount: Number(raw?.total_categories ?? 0),
    questionCount: Number(raw?.total_questions ?? 0),
    studentCount: Number(raw?.total_students ?? 0),
    departmentCount: Number(raw?.total_departments ?? 0),
    exitExamDepartmentCount: Number(raw?.exit_exam_departments ?? 0),
    exitExamQuestionCount: Number(raw?.exit_exam_questions ?? 0),
    gatDepartmentCount: Number(raw?.gat_providers ?? 0),
    gatQuestionCount: Number(raw?.gat_questions ?? 0),
  };
}

export function filterCategoriesForDisplay(

  categories: HomeCategory[],

  isPremium = false,

): HomeCategory[] {

  // Hide admin/non-student categories (Grade 6/8, COC, Real Exam, weekly/
  // monthly quiz) — same shared visibility rule as every other surface.
  return categories.filter((c) => isStudentFacingCategory(c.slug || c.name));

}



export function normalizeHomepage(

  index: IndexData & { stats?: PlatformStatsPayload },

  options?: { isPremium?: boolean },

): HomepageViewModel {

  const isPremium = options?.isPremium ?? false;

  const exams = mapRawExams(index.exams);

  let categories = enrichCategoriesWithExams(mapRawCategories(index.categories), exams);

  // Hide admin/non-student categories (Grade 6/8, COC, Real Exam, …) from
  // the homepage grid — the shared student-visibility rule.
  categories = filterCategoriesForDisplay(categories, isPremium);



  // Only reviews about the Exit Exam or GAT, featured first, at most 3.
  const testimonials: HomeTestimonial[] = toPublicTestimonials(index.testimonials, 3);

  // Departments are serialized into the RSC payload, so only the fields the
  // UI actually renders may cross that boundary. `/dept-list` nests FULL raw
  // exam objects under each department (previously shipped wholesale — ~96
  // full backend rows inflating the home HTML); the grid only ever needed the
  // exam count and one category name, so both are precomputed here.
  const departments: HomeDepartment[] = (index.departments as Record<string, unknown>[])
    .map((item) => {
      const nestedExams = Array.isArray(item.exams) ? (item.exams as Record<string, unknown>[]) : [];
      const categoryFallback = (() => {
        for (const exam of nestedExams) {
          const raw = exam.category;
          if (typeof raw === "string" && raw) return raw;
          if (raw && typeof raw === "object") {
            const name = (raw as { name?: unknown }).name ?? (raw as { category_name?: unknown }).category_name;
            if (name != null && String(name).trim() !== "") return String(name);
          }
        }
        return null;
      })();
      const collegeRaw = item.college as { name?: unknown } | null | undefined;
      return {
        id: item.id as string | number,
        name: String(item.name),
        // The grid only searches by college name — timestamps/abbreviation stay server-side.
        college:
          collegeRaw && typeof collegeRaw === "object"
            ? { name: String(collegeRaw.name ?? "") || undefined }
            : undefined,
        exams_count: Math.max(Number(item.exams_count || 0), nestedExams.length),
        category_id: item.category_id as string | number | undefined,
        exam_category_id: item.exam_category_id as string | number | undefined,
        category_slug: item.category_slug as string | undefined,
        category_name: categoryFallback,
      };
    })
    // Dead links (0 exams) never rendered — HomeDepartmentsGrid filters them.
    .filter((dept) => dept.exams_count > 0);



  const posts: HomePost[] = (index.posts as Record<string, unknown>[]).slice(0, 2).map((p) => ({

    id: Number(p.id),

    title: String(p.title),

    slug: String(p.slug || p.id),

    excerpt: String(p.excerpt || ""),

    featured_image: p.featured_image as string | undefined,

    published_at: String(p.published_at || ""),

  }));



  const scholarships: HomeScholarship[] = (index.scholarships as Record<string, unknown>[])

    .slice(0, 3)

    .map((s) => ({

      id: Number(s.id),

      title: String(s.title),

      description: String(s.description || ""),

      deadline: String(s.deadline || s.application_deadline || ""),

      type: String(s.type || ""),

      amount: s.amount as string | undefined,

    }));



  // Do not estimate public totals by summing exam-level counts: a question
  // can belong to multiple exams. If canonical stats are unavailable, the
  // UI receives zero and omits the unavailable counter.
  const stats = mapPlatformStats(index.stats);

  return {

    categories,

    exams,

    posts,

    scholarships,

    testimonials,

    departments,

    stats,

  };

}



export const EMPTY_HOMEPAGE: HomepageViewModel = normalizeHomepage({

  categories: [],

  exams: [],

  posts: [],

  scholarships: [],

  testimonials: [],

  departments: [],

});

