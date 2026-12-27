"use client";

import { normalizeExamDurationMinutes } from "@shared/lib/examDuration";
import { useEffect, useState, useMemo } from "react";
import { apiClient } from "@shared/lib/apiClient";
import {
  resolveMissingExamCounts,
  applyResolvedCounts,
} from "@shared/lib/resolveExamCounts";
import {
  academicYearKey,
  canonicalAcademicYearLabel,
  compareAcademicYearKeysDesc,
  formatAcademicYearLabel,
} from "@shared/lib/academicYear";

/* ─── Types ───────────────────────────────────────────────────────────── */

interface ExamItem {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  audience: string;
  /** Exam's audience excludes plan-less users (premium/tutorial) — hidden for them. */
  gated: boolean;
  preferences: string[];
  departmentName: string;
  departmentId?: string | number;
  academicYear: string | null;
}

/* ─── Shared raw-exam mapper (used here AND by CategoryExamsPage) ─────── */

/** Extract a 4-digit year from an exam title when metadata carries none. */
function extractYearFromTitle(
  title: string | null | undefined,
): string | null {
  if (!title) return null;
  const match = title.match(/\b(20\d{2})\b/);
  return match ? match[1] : null;
}

interface MapRawExamsOptions {
  /** Category/department name used when the raw record has none. */
  fallbackCategory: string;
  /** Also try `year` field and 4-digit title extraction when academic_year is missing. */
  yearFromTitle?: boolean;
}

/**
 * Normalize raw backend exam records into the shared ExamItem shape.
 * Handles both payload variants (dept-exams and category-exams endpoints):
 * category/department as object or string, snake_case or camelCase count
 * fields, optional academic year.
 */
export function mapRawExams(
  data: unknown[],
  opts: MapRawExamsOptions,
): ExamItem[] {
  const { fallbackCategory, yearFromTitle = false } = opts;
  return data
    .filter(
      (exam): exam is Record<string, unknown> =>
        exam !== null && typeof exam === "object",
    )
    .map((raw, index) => {
      const categoryData = (raw.category ?? raw.exam_category ?? raw.examCategory ?? raw.category_data) as
        | Record<string, unknown>
        | string
        | undefined;
      let category = fallbackCategory;
      if (typeof categoryData === 'string') {
        category = categoryData;
      } else if (categoryData && typeof categoryData === 'object' && 'name' in categoryData) {
        category = String(categoryData.name);
      } else if (categoryData && typeof categoryData === 'object' && 'id' in categoryData) {
        // Fallback for objects without name but with id
        category = String(categoryData.id);
      }
      const departmentData = raw.department as
        | Record<string, unknown>
        | undefined;
      const isPremium = Boolean(raw.isPremium || raw.is_premium || false);
      const audience = String(raw.audience || "");
      const categoryUnitData = [raw.category, raw.exam_category, raw.examCategory, raw.category_data]
        .find((value) => value !== null && typeof value === "object") as Record<string, unknown> | undefined;
      const unitFlag = raw.time_limit_unit_seconds ?? categoryUnitData?.time_limit_unit_seconds;
      const categoryUsesSeconds = unitFlag === true || unitFlag === 1 || unitFlag === "1";
      const rawDuration =
        raw.duration != null ? Number(raw.duration) : Number(raw.total_time ?? raw.duration_minutes ?? raw.time_limit ?? 0);
      // The API has legacy duration fields: total_time follows the category
      // unit, while some duration values are already minutes and others are
      // seconds. Convert configured seconds and guard against implausible
      // 7,200-minute outliers (7,200 seconds = 120 minutes).
      const duration =
        raw.duration == null && categoryUsesSeconds
          ? Math.ceil(rawDuration / 60)
          : normalizeExamDurationMinutes(rawDuration) ?? 0;
      const academicYearRaw =
        raw.academic_year != null && String(raw.academic_year).trim() !== ""
          ? String(raw.academic_year).trim()
          : null;

      return {
        id: String(raw.id || raw.exam_id || `exam-${index}`),
        name: String(raw.name || raw.exam_title || "Untitled Exam"),
        category,
        topic: String(raw.topic || category || fallbackCategory || "General"),
        totalQuestions: Number(
          raw.questions_count ||
            raw.question_count ||
            raw.totalQuestions ||
            raw.total_questions ||
            0,
        ),
        // 0 when unknown — ExamCard renders "—" instead of a fake duration.
        duration,
        hasGamingMode: Boolean(raw.hasGamingMode ?? true),
        isPremium,
        audience,
        gated:
          isPremium || audience === "premium" || audience === "tutorial",
        preferences: Array.isArray(raw.preferences) ? raw.preferences : [],
        departmentName: String(
          departmentData?.name || raw.department_name || "",
        ),
        departmentId:
          (departmentData?.id as string | number | undefined) ||
          (raw.department_id as string | number | undefined) ||
          undefined,
        academicYear: yearFromTitle
          ? (academicYearRaw ??
            (raw.year != null ? String(raw.year) : null) ??
            extractYearFromTitle(String(raw.exam_title || raw.name || "")))
          : academicYearRaw,
      };
    });
}

/* ─── Hook ────────────────────────────────────────────────────────────── */

interface DepartmentSummary {
  id: string;
  name: string;
}

export interface InitialDepartmentExam {
  id: string;
  title: string;
  year: string | null;
  questions: number | null;
  isPremium: boolean;
  audience: string;
}

export interface InitialDepartmentExamData {
  departmentName: string;
  exams: InitialDepartmentExam[];
}

export function useDepartmentExams(
  id: string,
  isPlanHolder: boolean,
  yearTab: string,
  setYearTab: (v: string) => void,
  searchQuery: string,
  initialData?: InitialDepartmentExamData,
) {
  const [department, setDepartment] = useState<DepartmentSummary | null>(() =>
    initialData ? { id, name: initialData.departmentName } : null,
  );
  const [exams, setExams] = useState<ExamItem[]>(() =>
    initialData
      ? mapRawExams(
          initialData.exams.map((exam) => ({
            id: exam.id,
            name: exam.title,
            academic_year: exam.year,
            questions_count: exam.questions,
            is_premium: exam.isPremium,
            audience: exam.audience,
          })),
          { fallbackCategory: initialData.departmentName, yearFromTitle: true },
        )
      : [],
  );
  const hasInitialData = Boolean(initialData);
  const initialDepartmentName = initialData?.departmentName;
  const [loading, setLoading] = useState(!hasInitialData);

  // ── Refresh from the API without replacing the server-rendered first view ──
  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      if (!hasInitialData) setLoading(true);
      try {
        const res = await apiClient.index.getDepartmentExams(id);
        if (cancelled) return;
        const dept = res.department;
        if (dept) {
          setDepartment({
            id: String(dept.id ?? id),
            name: String(dept.name ?? initialDepartmentName ?? "General"),
          });
          const mapped = mapRawExams(
            Array.isArray(res.exams) ? res.exams : [],
            {
              fallbackCategory: dept?.name || initialDepartmentName || "General",
              yearFromTitle: true,
            },
          );
          setExams(mapped);

          // Resolve true counts for exams whose metadata omitted them.
          resolveMissingExamCounts(mapped).then((counts) => {
            if (cancelled) return;
            setExams((prev) => applyResolvedCounts(prev, counts));
          });
        }
      } catch {
        // Keep the server-rendered list when the browser refresh request fails.
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [id, hasInitialData, initialDepartmentName]);

  // ── Derived: visibility gate ────────────────────────────────────────
  const visibleExams = useMemo(() => exams, [exams]);

  // ── Derived: question-count gate (hide micro-sets) ──────────────────
  const gatedExams = useMemo(
    () =>
      visibleExams.filter((e) => !e.totalQuestions || e.totalQuestions >= 15),
    [visibleExams],
  );

  // ── Derived: year groups ────────────────────────────────────────────
  const yearGroups = useMemo(() => {
    const groups = new Map<
      string,
      { variants: Set<string>; firstSeen: string }
    >();
    for (const exam of exams) {
      if (!exam.academicYear) continue;
      const key = academicYearKey(exam.academicYear) ?? exam.academicYear;
      const group = groups.get(key);
      if (group) group.variants.add(exam.academicYear);
      else
        groups.set(key, {
          variants: new Set([exam.academicYear]),
          firstSeen: exam.academicYear,
        });
    }
    // Newest year first, every year labelled "E.C." (the page adds the
    // Unclassified chip after these, so it always comes last).
    return Array.from(groups.entries())
      .map(([key, g]) => ({
        key,
        label: formatAcademicYearLabel(
          canonicalAcademicYearLabel(g.variants, g.firstSeen),
        ),
      }))
      .sort((a, b) => compareAcademicYearKeysDesc(a.key, b.key));
  }, [exams]);

  const hasYearData = yearGroups.length > 0;

  const unclassifiedCount = useMemo(
    () => exams.filter((e) => !e.academicYear).length,
    [exams],
  );

  const totalQuestions = useMemo(
    () => exams.reduce((sum, e) => sum + (e.totalQuestions || 0), 0),
    [exams],
  );

  // ── Reset year tab if invalid ───────────────────────────────────────
  useEffect(() => {
    const valid =
      yearTab === "all" ||
      (yearTab === "__none__" && unclassifiedCount > 0) ||
      yearGroups.some((g) => g.key === yearTab);
    if (!valid) setYearTab("all");
  }, [yearGroups, yearTab, unclassifiedCount, setYearTab]);

  // ── Derived: filtered exams (year tab + search) ─────────────────────
  const filteredExams = useMemo(() => {
    let result = gatedExams;
    if (hasYearData) {
      result = result.filter((exam) =>
        yearTab === "all"
          ? true
          : yearTab === "__none__"
            ? !exam.academicYear
            : academicYearKey(exam.academicYear) === yearTab,
      );
    }
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(
      (exam) =>
        (exam.name || "").toLowerCase().includes(q) ||
        (exam.category || "").toLowerCase().includes(q) ||
        (exam.topic || "").toLowerCase().includes(q),
    );
  }, [gatedExams, searchQuery, yearTab, hasYearData]);

  return {
    department,
    loading,
    gatedExams,
    filteredExams,
    yearGroups,
    hasYearData,
    unclassifiedCount,
    totalQuestions,
  };
}

