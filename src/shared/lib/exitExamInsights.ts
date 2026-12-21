/**
 * Aggregate exit exam practice results on Ofijan (GET /v1/insights/exit-exam):
 * share of answers correct by department and course. Pure helpers here; the
 * server fetch lives in exitExamInsightsServer.ts.
 */

export const INSIGHTS_PATH = "/insights/exit-exam";

export interface InsightCourse {
  courseId: number;
  courseName: string;
  answers: number;
  students: number;
  correctRate: number;
}

export interface InsightDepartment {
  departmentId: string;
  departmentName: string;
  answers: number;
  students: number;
  attempts: number;
  correctRate: number;
  courses: InsightCourse[];
}

export interface ExitExamInsights {
  generatedAt: string | null;
  thresholds: { minCourseAnswers: number; minCourseStudents: number; minDepartmentStudents: number };
  totals: { departments: number; answers: number; students: number };
  departments: InsightDepartment[];
}

function num(v: unknown): number {
  const n = Number(v);
  return Number.isFinite(n) ? n : 0;
}

/** Parse the API payload; drops rows without a name or rate. */
export function parseInsights(json: unknown): ExitExamInsights | null {
  const data = (json as { data?: Record<string, unknown> } | null)?.data;
  if (!data || typeof data !== "object") return null;
  const t = (data.thresholds ?? {}) as Record<string, unknown>;
  const departments: InsightDepartment[] = (Array.isArray(data.departments) ? data.departments : [])
    .map((d: Record<string, unknown>) => ({
      departmentId: String(d.department_id ?? ""),
      departmentName: String(d.department_name ?? "").replace(/\s+/g, " ").trim(),
      answers: num(d.answers),
      students: num(d.students),
      attempts: num(d.attempts),
      correctRate: num(d.correct_rate),
      courses: (Array.isArray(d.courses) ? d.courses : [])
        .map((c: Record<string, unknown>) => ({
          courseId: num(c.course_id),
          courseName: String(c.course_name ?? "").replace(/\s+/g, " ").trim(),
          answers: num(c.answers),
          students: num(c.students),
          correctRate: num(c.correct_rate),
        }))
        .filter((c: InsightCourse) => c.courseName && c.answers > 0),
    }))
    .filter((d: InsightDepartment) => d.departmentId && d.departmentName && d.answers > 0);

  return {
    generatedAt: typeof data.generated_at === "string" ? data.generated_at : null,
    thresholds: {
      minCourseAnswers: num(t.min_course_answers),
      minCourseStudents: num(t.min_course_students),
      minDepartmentStudents: num(t.min_department_students),
    },
    totals: {
      departments: departments.length,
      answers: departments.reduce((s, d) => s + d.answers, 0),
      students: departments.reduce((s, d) => s + d.students, 0),
    },
    departments,
  };
}

export interface RankedCourse extends InsightCourse {
  departmentId: string;
  departmentName: string;
}

/** Courses across every department, lowest share correct first. */
export function hardestCourses(insights: ExitExamInsights, limit = 10): RankedCourse[] {
  return insights.departments
    .flatMap((d) => d.courses.map((c) => ({ ...c, departmentId: d.departmentId, departmentName: d.departmentName })))
    .sort((a, b) => a.correctRate - b.correctRate || b.answers - a.answers || a.courseName.localeCompare(b.courseName))
    .slice(0, limit);
}

/** Enough published data for the page to be worth indexing. */
export function hasPublishableInsights(insights: ExitExamInsights | null): insights is ExitExamInsights {
  return !!insights && insights.departments.some((d) => d.courses.length > 0);
}

export function formatRate(rate: number): string {
  return `${Number.isInteger(rate) ? rate : rate.toFixed(1)}%`;
}
