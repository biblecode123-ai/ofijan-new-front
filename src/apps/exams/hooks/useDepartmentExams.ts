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
  academicYear: string | null;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  gated: boolean;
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

/* ─── Helpers ─────────────────────────────────────────────────────────── */

/** Extract a 4-digit year from an exam title when academic_year is not set. */
function extractYearFromTitle(
  title: string | null | undefined,
): string | null {
  if (!title) return null;
  const match = title.match(/\b(20\d{2})\b/);
  return match ? match[1] : null;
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
        const mapped = (Array.isArray(res.exams) ? res.exams : []).map(
          (e: any) => ({
            id: String(e.id),
            name: e.exam_title || e.name || "Untitled Exam",
            category: dept?.name || e.category || "General",
            topic: e.topic || dept?.name || "General",
            academicYear:
              (
                e.academic_year != null
                  ? String(e.academic_year)
                  : e.year != null
                    ? String(e.year)
                    : extractYearFromTitle(e.exam_title || e.name)
              )?.trim() || null,
            totalQuestions: Number(
              e.totalQuestions || e.questions_count || e.question_count || 0,
            ),
            duration: Number(e.duration || e.total_time || 60),
            hasGamingMode: Boolean(e.hasGamingMode ?? true),
            isPremium: Boolean(e.isPremium || e.is_premium || false),
            gated:
              Boolean(e.isPremium || e.is_premium) ||
              e.audience === "premium" ||
              e.audience === "tutorial",
          }),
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
