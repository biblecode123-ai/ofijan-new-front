"use client";

import { useEffect, useState, useMemo } from "react";
import { apiClient } from "@shared/lib/apiClient";
import {
  resolveMissingExamCounts,
  applyResolvedCounts,
} from "@shared/lib/resolveExamCounts";
import {
  academicYearKey,
  canonicalAcademicYearLabel,
} from "@shared/lib/academicYear";

/* ─── Types ───────────────────────────────────────────────────────────── */

export interface ExamItem {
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
  examPassword: string;
  departmentName: string;
  departmentId?: string | number;
  academicYear: string | null;
}

export interface YearGroup {
  key: string;
  label: string;
}

export interface DepartmentExamsState {
  department: any | null;
  exams: ExamItem[];
  loading: boolean;
  /** Exams after visibility + question-count gates. */
  gatedExams: ExamItem[];
  /** Filtered by year tab + search query. */
  filteredExams: ExamItem[];
  yearGroups: YearGroup[];
  hasYearData: boolean;
  unclassifiedCount: number;
  totalQuestions: number;
}

/* ─── Shared raw-exam mapper (used here AND by CategoryExamsPage) ─────── */

/** Extract a 4-digit year from an exam title when academic_year is not set. */
function extractYearFromTitle(
  title: string | null | undefined,
): string | null {
  if (!title) return null;
  const match = title.match(/\b(20\d{2})\b/);
  return match ? match[1] : null;
}

export interface MapRawExamsOptions {
  /** Category/department name used when the raw record has none. */
  fallbackCategory: string;
  /** Also try `year` field and 4-digit title extraction when academic_year is missing. */
  yearFromTitle?: boolean;
}

/**
 * Normalize raw backend exam records into the shared ExamItem shape.
 * Handles both payload variants seen in the wild (dept-exams and
 * category-exams endpoints): category/department as object or string,
 * snake_case or camelCase count fields, optional academic year.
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
      const categoryData = raw.category as
        | Record<string, unknown>
        | string
        | undefined;
      const category = String(
        (categoryData as Record<string, unknown>)?.name ??
          categoryData ??
          fallbackCategory,
      );
      const departmentData = raw.department as
        | Record<string, unknown>
        | undefined;
      const isPremium = Boolean(raw.isPremium || raw.is_premium || false);
      const audience = String(raw.audience || "");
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
        duration: Number(raw.duration || raw.total_time || 0),
        hasGamingMode: Boolean(raw.hasGamingMode ?? true),
        isPremium,
        audience,
        gated:
          isPremium || audience === "premium" || audience === "tutorial",
        preferences: Array.isArray(raw.preferences) ? raw.preferences : [],
        examPassword: String(raw.examPassword || raw.password || ""),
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

export function useDepartmentExams(
  id: string,
  isPlanHolder: boolean,
  yearTab: string,
  setYearTab: (v: string) => void,
  searchQuery: string,
): DepartmentExamsState {
  const [department, setDepartment] = useState<any>(null);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);

  // ── Fetch department + exams ────────────────────────────────────────
  useEffect(() => {
    let cancelled = false;
    async function fetchData() {
      setLoading(true);
      const res = await apiClient.index.getDepartmentExams(id);
      if (cancelled) return;
      const dept = res.department;
      if (dept) {
        setDepartment(dept);
        const mapped = mapRawExams(
          Array.isArray(res.exams) ? res.exams : [],
          {
            fallbackCategory: dept?.name || "General",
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
      setLoading(false);
    }
    fetchData();
    return () => {
      cancelled = true;
    };
  }, [id]);

  // ── Derived: visibility gate ────────────────────────────────────────
  const visibleExams = useMemo(
    () => (isPlanHolder ? exams : exams.filter((e) => !e.gated)),
    [exams, isPlanHolder],
  );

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
    return Array.from(groups.entries())
      .map(([key, g]) => ({
        key,
        label: canonicalAcademicYearLabel(g.variants, g.firstSeen),
      }))
      .sort((a, b) =>
        a.key.localeCompare(b.key, undefined, { numeric: true }),
      );
  }, [exams]);

  const hasYearData = yearGroups.length > 0;

  const unclassifiedCount = useMemo(
    () => exams.filter((e) => !e.academicYear).length,
    [exams],
  );

  const totalQuestions = useMemo(
    () => gatedExams.reduce((sum, e) => sum + (e.totalQuestions || 0), 0),
    [gatedExams],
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
    exams,
    loading,
    gatedExams,
    filteredExams,
    yearGroups,
    hasYearData,
    unclassifiedCount,
    totalQuestions,
  };
}
