import "server-only";

import { normalizeExamDurationMinutes } from "./examDuration.ts";
import { cache } from "react";
import { API_BASE_URL } from "./config";
import { examAccess } from "./examAccess";
import { buildExitExamDepartmentIndex, EXIT_EXAM_CATEGORY_ID, type ExitExamDepartment } from "./exitExamDepartments";

const FETCH_TIMEOUT_MS = 10_000;
/** Department exam lists change when encoders publish; refresh with the five-minute inventory window. */
const REVALIDATE_SECONDS = 300;

/**
 * Every exit exam department with its readable slug, from the same cached
 * department list the homepage uses (no extra backend call). Empty when the
 * backend is unreachable.
 */
async function fetchExitExamDirectory(endpoint: string): Promise<ExitExamDepartment[] | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;
    const rawDepartments = json?.data ?? (Array.isArray(json) ? json : []);
    if (!Array.isArray(rawDepartments)) return null;
    return buildExitExamDepartmentIndex(rawDepartments as Parameters<typeof buildExitExamDepartmentIndex>[0]);
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Prefer the compact, cached homepage directory. Fall back to the legacy
 * endpoint during backend rollout or if the lightweight endpoint is unavailable.
 * This keeps the exit-exam hub and its metadata from downloading full nested
 * exam records when they only need department names, IDs and exam counts.
 */
export const getExitExamIndex = cache(async (): Promise<ExitExamDepartment[]> => {
  const compact = await fetchExitExamDirectory("/v1/homepage/departments");
  if (compact && compact.length > 0) return compact;

  const legacy = await fetchExitExamDirectory("/dept-list");
  return legacy ?? compact ?? [];
});

export interface ServerExam {
  id: string;
  title: string;
  year: string | null;
  seoTitle?: string | null;
  seoDescription?: string | null;
  seoSlug?: string | null;
  courseName?: string | null;
  questions: number | null;
  isPremium: boolean;
  audience: string;
  /** The backend asks for a password to open it. */
  hasPassword?: boolean;
  categoryId?: string | null;
  departmentId?: string | null;
  /** Last change the backend reports (ISO string), for sitemap lastmod. */
  updatedAt: string | null;
}

function toServerExam(raw: Record<string, unknown>): ServerExam | null {
  const id = raw?.id;
  const title = String(raw?.exam_title ?? raw?.name ?? raw?.title ?? "").trim();
  if (id == null || !title) return null;
  const year = raw.academic_year ?? raw.year ?? null;
  const course = raw.course && typeof raw.course === "object" ? raw.course as Record<string, unknown> : null;
  const count = Number(raw.questions_count ?? raw.question_count ?? raw.total_questions ?? NaN);
  return {
    id: String(id),
    title,
    year: year == null || year === "" ? null : String(year),
    seoTitle: typeof raw.seo_title === "string" && raw.seo_title.trim() ? raw.seo_title.trim() : null,
    seoDescription: typeof raw.seo_description === "string" && raw.seo_description.trim() ? raw.seo_description.trim() : null,
    seoSlug: typeof raw.seo_slug === "string" && raw.seo_slug.trim() ? raw.seo_slug.trim() : null,
    courseName: typeof course?.name === "string" && course.name.trim() ? course.name.trim() : null,
    questions: Number.isFinite(count) && count > 0 ? count : null,
    isPremium: Boolean(raw.is_premium ?? raw.isPremium),
    audience: String(raw.audience ?? ""),
    hasPassword: raw.has_password === true || raw.has_password === 1,
    categoryId: (() => {
      const nested = raw.exam_category && typeof raw.exam_category === "object"
        ? raw.exam_category as Record<string, unknown>
        : raw.category && typeof raw.category === "object"
          ? raw.category as Record<string, unknown>
          : null;
      const value = raw.exam_category_id ?? raw.category_id ?? nested?.id ?? nested?.slug ?? null;
      return value == null || value === "" ? null : String(value);
    })(),
    departmentId: (() => {
      const nested = raw.department && typeof raw.department === "object"
        ? raw.department as Record<string, unknown>
        : null;
      const value = raw.department_id ?? nested?.id ?? null;
      return value == null || value === "" ? null : String(value);
    })(),
    updatedAt: validDateString(raw.updated_at ?? raw.updatedAt),
  };
}

/** An ISO date string the backend sent, or null when missing or unparseable. */
function validDateString(value: unknown): string | null {
  if (typeof value !== "string" || !value.trim()) return null;
  return Number.isNaN(Date.parse(value)) ? null : value;
}

/**
 * One department's exams, fetched on the server so the exam links are in the
 * first HTML (the homepage bundle only carries the first page of exams, so
 * most departments showed none to crawlers). Uses the same public endpoint
 * the department page already calls in the browser; no new backend API.
 */
export type DepartmentExamsLookup =
  | { status: "ok"; exams: ServerExam[] }
  /** Neither supported endpoint returned a valid department exam list. */
  | { status: "error"; exams: [] };

/**
 * Distinguishes a genuinely empty published exam list from an API outage or
 * malformed response. This matters for SEO: transient backend failures must
 * not turn valid department pages into noindex pages or erase them from the
 * sitemap. The legacy array helper below remains for existing app callers.
 */
export const getDepartmentExamsLookupServer = cache(async (id: string): Promise<DepartmentExamsLookup> => {
  for (const endpoint of [`/v1/departments/${encodeURIComponent(id)}`, `/departments/${encodeURIComponent(id)}`]) {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(`${API_BASE_URL}${endpoint}`, {
        signal: controller.signal,
        headers: { Accept: "application/json" },
        next: { revalidate: REVALIDATE_SECONDS },
      });
      if (!res.ok) continue;
      const json = (await res.json()) as Record<string, unknown>;
      const data = (json?.data ?? json) as Record<string, unknown>;
      const dept = (data?.department ?? data) as Record<string, unknown>;
      const rawExams = Array.isArray(dept?.exams)
        ? dept.exams
        : Array.isArray(data?.exams)
          ? data.exams
          : null;
      // A 200 response without the documented list is not proof that there
      // are zero exams; try the legacy endpoint before reporting an error.
      if (!rawExams) continue;
      const exams = (rawExams as Record<string, unknown>[])
        .map(toServerExam)
        .filter((exam): exam is ServerExam => exam !== null)
        .sort((a, b) =>
          String(b.year ?? "").localeCompare(String(a.year ?? "")) || a.title.localeCompare(b.title),
        );
      return { status: "ok", exams };
    } catch {
      // Try the next supported endpoint.
    } finally {
      clearTimeout(timeout);
    }
  }
  return { status: "error", exams: [] };
});

/** Backwards-compatible array helper for existing non-SEO page consumers. */
export const getDepartmentExamsServer = cache(async (id: string): Promise<ServerExam[]> => {
  const result = await getDepartmentExamsLookupServer(id);
  return result.exams;
});

/**
 * Public NGAT/GAT category exams for the server-rendered category page.
 * Uses the same public category endpoint as the browser client, but fetches
 * the first 100 records on the server so search crawlers receive real links
 * in the initial HTML instead of an empty client-only list.
 */
export interface PublicCategoryExams {
  exams: Record<string, unknown>[];
  total: number;
  lastPage: number;
}

export const getPublicCategoryExamsServer = cache(async (categoryId: number): Promise<PublicCategoryExams> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `${API_BASE_URL}/v1/exams/public/category/${encodeURIComponent(String(categoryId))}?page=1&per_page=12`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: 300 },
    });
    if (!res.ok) return { exams: [], total: 0, lastPage: 1 };
    const json = (await res.json()) as Record<string, unknown>;
    const raw = Array.isArray(json?.data) ? json.data : Array.isArray(json?.exams) ? json.exams : [];
    const exams = (raw as Record<string, unknown>[]).filter((exam) => {
      const audience = String(exam.audience ?? "public").toLowerCase();
      return exam.is_active !== false &&
        (audience === "" || audience === "public" || audience === "premium");
    });
    // PublicExamController returns pagination at the top level (not Laravel's
    // default meta object), so read that contract first and keep safe fallbacks.
    const pagination = (json.pagination ?? json.meta ?? {}) as Record<string, unknown>;
    const total = Number(pagination.total ?? json.total ?? exams.length) || exams.length;
    const lastPage = Math.max(
      1,
      Number(pagination.last_page ?? json.last_page ?? Math.ceil(total / 12)) || 1,
    );
    return { exams, total, lastPage };
  } catch {
    return { exams: [], total: 0, lastPage: 1 };
  } finally {
    clearTimeout(timeout);
  }
});

export interface PublicExamSummary {
  id: string;
  title: string;
  departmentId: string | null;
  departmentName: string | null;
  year: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  courseName: string | null;
  questions: number | null;
  durationMinutes: number | null;
  isPremium: boolean;
  hasPassword: boolean;
  /** Backend exam category ID; null when the public API omits it. */
  categoryId: string | null;
}

export type PublicExamLookup =
  | { status: "ok"; exam: PublicExamSummary }
  /** The backend answered 404: the exam does not exist. */
  | { status: "missing" }
  /** The backend could not be reached or answered with an error. */
  | { status: "error" };

/**
 * One exam's public details for /exam/[id], from the same public endpoint the
 * page's metadata already used (GET /v1/exams/{id}); no new backend API.
 * "missing" only when the backend says 404, so a backend outage never turns
 * real exam pages into 404s.
 */
export const getPublicExamServer = cache(async (id: string): Promise<PublicExamLookup> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}/v1/exams/${encodeURIComponent(id)}`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (res.status === 404) return { status: "missing" };
    if (!res.ok) return { status: "error" };
    const json = (await res.json()) as Record<string, unknown>;
    const raw = (json?.data ?? json?.exam ?? json) as Record<string, unknown>;
    const base = toServerExam(raw);
    if (!base) return { status: "error" };
    const dept = (raw.department ?? null) as Record<string, unknown> | null;
    const deptName = typeof dept?.name === "string" ? dept.name.trim() : "";
    const deptId = dept?.id ?? raw.department_id ?? null;
    const categoryData = raw.exam_category ?? raw.category;
    const nestedCategory =
      categoryData && typeof categoryData === "object"
        ? categoryData as Record<string, unknown>
        : null;
    const unitFlag = raw.time_limit_unit_seconds ?? nestedCategory?.time_limit_unit_seconds;
    const categoryUsesSeconds = unitFlag === true || unitFlag === 1 || unitFlag === "1";
    const durationValue = raw.duration ?? raw.duration_minutes ?? raw.total_time ?? raw.time_limit;
    const rawDuration = Number(durationValue ?? NaN);
    const durationMinutes =
      Number.isFinite(rawDuration) && rawDuration > 0
        ? raw.duration == null && categoryUsesSeconds
          ? Math.ceil(rawDuration / 60)
          : normalizeExamDurationMinutes(rawDuration)
        : null;
    return {
      status: "ok",
      exam: {
        id: base.id,
        title: base.title,
        departmentId: deptId == null ? null : String(deptId),
        departmentName: deptName || null,
        year: base.year,
        seoTitle: base.seoTitle ?? null,
        seoDescription: base.seoDescription ?? null,
        courseName: base.courseName ?? null,
        questions: base.questions,
        durationMinutes,
        isPremium: base.isPremium,
        hasPassword: base.hasPassword === true,
        categoryId: (() => {
          const category = raw.exam_category ?? raw.category ?? null;
          const nestedCategory = category && typeof category === "object" ? category as Record<string, unknown> : null;
          const categoryValue = nestedCategory?.id ?? nestedCategory?.slug ?? nestedCategory?.name ?? (typeof category === "string" ? category : null);
          const categoryId = raw.exam_category_id ?? raw.category_id ?? raw.exam_category_name ?? raw.category_name ?? dept?.exam_category_id ?? dept?.category_id ?? categoryValue;
          return categoryId == null || categoryId === "" ? null : String(categoryId);
        })(),
      },
    };
  } catch {
    return { status: "error" };
  } finally {
    clearTimeout(timeout);
  }
});

export interface SampleOption {
  label: string;
  text: string;
}

export interface SampleQuestion {
  number: number;
  question: string;
  options: SampleOption[];
}

export interface ExamSample {
  totalQuestions: number;
  questions: SampleQuestion[];
}

export type ExamSampleLookup =
  | { status: "ok"; sample: ExamSample }
  /** The backend said this exam has no public sample (premium, locked, or no usable questions). */
  | { status: "none" }
  /** Unknown: backend unreachable, an error, or an older backend without the endpoint. */
  | { status: "error" };

/** Message the backend's sample endpoint sends with its 404, so a missing route is not read as "no sample". */
const NO_SAMPLE_MESSAGE = "No public sample for this exam.";

/** Usable questions from a sample payload (exam or department endpoint), or null when there are none. */
function parseSamplePayload(data: Record<string, unknown> | null): ExamSample | null {
  const rawQuestions = Array.isArray(data?.questions) ? (data!.questions as Record<string, unknown>[]) : [];
  const questions: SampleQuestion[] = rawQuestions
    .map((q, i) => {
      const options = (Array.isArray(q.options) ? (q.options as Record<string, unknown>[]) : [])
        .map((o, j) => ({
          label: String(o.label ?? "").trim() || String.fromCharCode(65 + j),
          text: String(o.text ?? "").trim(),
        }))
        .filter((o) => o.text);
      return {
        number: Number(q.number) || i + 1,
        question: String(q.question ?? "").trim(),
        options,
      };
    })
    .filter((q) => q.question && q.options.length >= 2);
  if (questions.length === 0) return null;
  return { totalQuestions: Number(data?.total_questions) || questions.length, questions };
}

/**
 * Keyless sample questions of a free exam, from
 * GET /v1/exams/{id}/sample-questions. "none" only when that endpoint itself
 * says so; anything else is "error", so a backend that hasn't deployed the
 * endpoint yet never makes exam pages look empty.
 */
export const getExamSampleServer = cache(async (id: string): Promise<ExamSampleLookup> => {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const res = await fetch(`${API_BASE_URL}/v1/exams/${encodeURIComponent(id)}/sample-questions?version=2`, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      // Samples can become unavailable when an exam is locked or upgraded.
      // Revalidate this endpoint more frequently than the general exam index.
      next: { revalidate: 300 },
    });
    const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
    if (res.status === 404) {
      return json?.message === NO_SAMPLE_MESSAGE ? { status: "none" } : { status: "error" };
    }
    if (!res.ok) return { status: "error" };
    const sample = parseSamplePayload((json?.data ?? null) as Record<string, unknown> | null);
    return sample ? { status: "ok", sample } : { status: "none" };
  } catch {
    return { status: "error" };
  } finally {
    clearTimeout(timeout);
  }
});

export interface DepartmentSampleGroup {
  exam: ServerExam;
  sample: ExamSample;
  /** True when the questions are a preview of a premium exam. */
  premium?: boolean;
}

/**
 * Keyless sample questions for a department page, taken only from exams that
 * are already free to everyone: the same questions each free exam's own page
 * shows. Nothing premium or locked is ever included (the backend refuses a
 * sample for those). Stops once `maxQuestions` are collected.
 */
export async function getDepartmentSamplesServer(
  exams: ServerExam[],
  { maxQuestions = 10, maxExams = 4 }: { maxQuestions?: number; maxExams?: number } = {},
): Promise<DepartmentSampleGroup[]> {
  const candidates = exams.filter(isFreeServerExam).slice(0, maxExams * 2);
  const lookups = await Promise.all(candidates.map((exam) => getExamSampleServer(exam.id)));
  const groups: DepartmentSampleGroup[] = [];
  let collected = 0;
  for (let i = 0; i < candidates.length && collected < maxQuestions && groups.length < maxExams; i++) {
    const lookup = lookups[i];
    if (lookup.status !== "ok") continue;
    const questions = lookup.sample.questions.slice(0, maxQuestions - collected);
    if (questions.length === 0) continue;
    groups.push({ exam: candidates[i], sample: { ...lookup.sample, questions } });
    collected += questions.length;
  }
  return groups;
}

/** Exams a guest can open for free (the ones the backend may offer a sample for). */
export function isFreeServerExam(exam: Pick<ServerExam, "isPremium" | "audience" | "hasPassword">): boolean {
  return examAccess(exam) === "free";
}

/**
 * For a department with no free exam sample: up to 10 answered questions
 * from one premium exam, from GET /v1/departments/{id}/sample-questions.
 * The backend decides eligibility and answers 404 when the department has a
 * free sample or no premium exam to preview. Null on any failure, so the
 * page simply shows no sample section.
 */
export const getDepartmentPremiumSampleServer = cache(
  async (departmentId: string, exams: ServerExam[]): Promise<DepartmentSampleGroup | null> => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
    try {
      const res = await fetch(
        `${API_BASE_URL}/v1/departments/${encodeURIComponent(departmentId)}/sample-questions?version=2`,
        {
          signal: controller.signal,
          headers: { Accept: "application/json" },
          next: { revalidate: 300 },
        },
      );
      if (!res.ok) return null;
      const json = (await res.json().catch(() => null)) as Record<string, unknown> | null;
      const data = (json?.data ?? null) as Record<string, unknown> | null;
      const sample = parseSamplePayload(data);
      if (!sample || data?.exam_id == null) return null;
      const examId = String(data.exam_id);
      const exam =
        exams.find((e) => e.id === examId) ??
        toServerExam({ id: examId, exam_title: data.exam_title, is_premium: true, audience: "premium" });
      if (!exam) return null;
      return { exam, sample: { ...sample, questions: sample.questions.slice(0, 10) }, premium: true };
    } catch {
      return null;
    } finally {
      clearTimeout(timeout);
    }
  },
);

export interface DepartmentExamList {
  department: ExitExamDepartment;
  exams: ServerExam[];
}

/**
 * Every exit exam department that has published exams, with its exam list,
 * for the by-year pages. The preferred path fetches the public Exit Exam
 * category in a few paginated requests and groups records by department.
 * Per-department requests remain as a compatibility fallback.
 */
async function fetchExitExamCategoryPage(page: number): Promise<{
  exams: Record<string, unknown>[];
  lastPage: number;
} | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);
  try {
    const url = `${API_BASE_URL}/v1/exams/public/category/${EXIT_EXAM_CATEGORY_ID}?page=${page}&per_page=200`;
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { Accept: "application/json" },
      next: { revalidate: REVALIDATE_SECONDS },
    });
    if (!res.ok) return null;
    const json = (await res.json()) as Record<string, unknown>;
    const raw = Array.isArray(json?.data)
      ? json.data
      : Array.isArray(json?.exams)
        ? json.exams
        : null;
    if (!raw) return null;
    const pagination = (json.pagination ?? json.meta ?? {}) as Record<string, unknown>;
    const reportedLastPage = Number(pagination.last_page ?? json.last_page ?? 1);
    if (!Number.isInteger(reportedLastPage) || reportedLastPage < 1 || reportedLastPage > 100) return null;
    return { exams: raw as Record<string, unknown>[], lastPage: reportedLastPage };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch the Exit Exam catalogue in category-wide pages rather than making one
 * or two HTTP requests for every department. The public category endpoint
 * applies the same audience rules and includes question counts. The old
 * per-department path remains a safe fallback during backend/API outages.
 */
export const getExitExamDepartmentListsServer = cache(async (): Promise<DepartmentExamList[]> => {
  const index = await getExitExamIndex();
  if (index.length === 0) return [];

  const firstPage = await fetchExitExamCategoryPage(1);
  if (firstPage) {
    const allRaw = [...firstPage.exams];
    let complete = true;
    const pageConcurrency = 4;
    for (let start = 2; start <= firstPage.lastPage; start += pageConcurrency) {
      const pages = Array.from(
        { length: Math.min(pageConcurrency, firstPage.lastPage - start + 1) },
        (_, offset) => start + offset,
      );
      const results = await Promise.all(pages.map(fetchExitExamCategoryPage));
      if (results.some((result) => result === null)) {
        complete = false;
        break;
      }
      for (const result of results) {
        if (result) allRaw.push(...result.exams);
      }
    }

    if (complete) {
      const departmentsById = new Map(index.map((department) => [department.id, department]));
      const examsByDepartment = new Map<string, ServerExam[]>();
      for (const raw of allRaw) {
        const exam = toServerExam(raw);
        if (!exam?.departmentId || !departmentsById.has(exam.departmentId)) continue;
        const list = examsByDepartment.get(exam.departmentId) ?? [];
        list.push(exam);
        examsByDepartment.set(exam.departmentId, list);
      }

      return [...examsByDepartment.entries()]
        .map(([id, exams]) => ({
          department: departmentsById.get(id)!,
          exams: exams.sort((a, b) =>
            String(b.year ?? "").localeCompare(String(a.year ?? "")) || a.title.localeCompare(b.title),
          ),
        }))
        .sort((a, b) => a.department.name.localeCompare(b.department.name));
    }
  }

  // Fallback retains the previous per-department contract if the bulk
  // catalogue endpoint is unavailable or returns incomplete pagination.
  const out: DepartmentExamList[] = [];
  for (let i = 0; i < index.length; i += 8) {
    const batch = index.slice(i, i + 8);
    const lookups = await Promise.all(batch.map((department) => getDepartmentExamsLookupServer(department.id)));
    lookups.forEach((lookup, j) => {
      if (lookup.status === "ok" && lookup.exams.length > 0) {
        out.push({ department: batch[j], exams: lookup.exams });
      }
    });
  }
  return out;
});
