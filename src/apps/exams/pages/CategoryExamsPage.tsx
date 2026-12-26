"use client";

import React, { useEffect, useState, useMemo, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  Building2,
  ArrowRight,
  GraduationCap,
  Grid3X3,
  List,
  X,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  FileText,
} from "lucide-react";
import Link from "next/link";
import ExamCard from "@shared/components/ExamCard";
import BackToTop from "@shared/components/BackToTop";
import QuizPremiumModal from "@shared/components/QuizPremiumModal";
import { resolveMissingExamCounts, applyResolvedCounts } from "@shared/lib/resolveExamCounts";
import { mapRawExams } from "@shared/hooks/useDepartmentExams";
import { useTrafficTracker } from "@shared/hooks/useTraffic";
import { useExamsByCategory } from "@shared/hooks/useOptimizedApi";
import { useAuth } from "@shared/contexts/AuthContext";
import { examCategoryGradient, examCategoryIdForSlug, gatDepartmentHref } from "@shared/lib/examCategories";
import { examCategoriesStore } from "@shared/hooks/useExamCategories";
import { apiClient } from "@shared/lib/apiClient";
import { filterCategoryExamsForStudent } from "@shared/lib/categoryExamVisibility";

/* ─── Types ───────────────────────────────────────────────────────────── */

interface ExamCardData {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  preferences?: string[];
  departmentName?: string;
  departmentId?: string | number;
  academicYear?: string | null;
}

interface DepartmentGroup {
  id: string;
  name: string;
  exams: ExamCardData[];
}

interface DepartmentRow {
  id: string;
  name: string;
  examCount?: number | null;
}

interface CategoryExamsPageProps {
  slug?: string;
  /** Page heading. When set, it replaces the heading built from the slug. */
  title?: string;
  /** One-line lead under the heading. */
  intro?: string;
  /** Hide the client-side hero title when a server-rendered heading is supplied. */
  hideHeading?: boolean;
  /** Public category records fetched on the server for crawler-visible initial HTML. */
  initialExams?: Record<string, unknown>[];
  initialTotal?: number;
  initialLastPage?: number;
  /** Server-rendered title sponsor block, shown above the exam list. */
  sponsor?: React.ReactNode;
}

/* ─── Helpers ─────────────────────────────────────────────────────────── */

const gradientFor = (categorySlug: string): string =>
  examCategoryGradient(String(categorySlug).toLowerCase());

function getPageWindow(page: number, lastPage: number, max = 5): number[] {
  const count = Math.min(max, lastPage);
  let start = 1;
  if (lastPage > max) {
    if (page <= Math.ceil(max / 2)) start = 1;
    else if (page >= lastPage - Math.floor(max / 2)) start = lastPage - max + 1;
    else start = page - Math.floor(max / 2);
  }
  return Array.from({ length: count }, (_, i) => start + i);
}

/** Icon/label for a category, used in the hero. */
function categoryLabel(slug: string): string {
  return String(slug || "").replace(/-/g, " ");
}

/* ─── Skeleton ────────────────────────────────────────────────────────── */

/** Search bar and exam-card placeholders, sized like the loaded grid. */
export function CategoryContentSkeleton() {
  return (
    <div aria-hidden="true">
          <div className="flex gap-3 mb-8">
            <div className="flex-1 h-12 bg-gray-200 rounded-xl animate-pulse" />
            <div className="w-24 h-12 bg-gray-200 rounded-xl animate-pulse" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse">
                <div className="flex justify-between mb-4">
                  <div className="h-6 w-20 bg-gray-200 rounded-lg" />
                  <div className="h-6 w-16 bg-gray-200 rounded-lg" />
                </div>
                <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
                <div className="h-4 w-1/2 bg-gray-100 rounded mb-4" />
                <div className="h-10 w-full bg-gray-200 rounded-xl" />
              </div>
            ))}
          </div>
    </div>
  );
}

/* ─── Shared Sub-components ───────────────────────────────────────────── */

function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="text-center py-20">
      <div className="w-20 h-20 bg-gray-100 rounded-3xl flex items-center justify-center mx-auto mb-5">
        {icon}
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">{title}</h2>
      <p className="text-gray-500 max-w-md mx-auto mb-6">{description}</p>
      {action}
    </div>
  );
}

function ErrorState({
  onRetry,
}: {
  onRetry: () => void;
}) {
  return (
    <div className="text-center py-20">
      <div className="w-20 h-20 bg-red-50 rounded-3xl flex items-center justify-center mx-auto mb-5">
        <AlertTriangle className="w-10 h-10 text-red-400" />
      </div>
      <h2 className="text-xl font-bold text-gray-900 mb-2">Couldn&apos;t load exams</h2>
      <p className="text-gray-500 max-w-md mx-auto mb-6">
        Something went wrong while fetching exams. Check your connection and try again.
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all hover:shadow-lg hover:shadow-primary/25 text-sm"
      >
        <ArrowRight className="w-4 h-4" />
        Retry
      </button>
    </div>
  );
}

function Pagination({
  page,
  lastPage,
  total,
  onPageChange,
  label,
}: {
  page: number;
  lastPage: number;
  total: number;
  onPageChange: (p: number) => void;
  label: string;
}) {
  if (lastPage <= 1) return null;
  return (
    <div className="flex flex-col items-center gap-4 mt-12">
      <div className="flex items-center gap-1.5">
        <button
          onClick={() => onPageChange(Math.max(1, page - 1))}
          disabled={page === 1}
          className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {getPageWindow(page, lastPage).map((pageNum) => (
          <button
            key={pageNum}
            onClick={() => onPageChange(pageNum)}
            className={`w-9 h-9 rounded-lg text-sm font-semibold transition-all ${
              page === pageNum
                ? "bg-primary text-white shadow-sm shadow-primary/20"
                : "border border-gray-200 bg-white text-gray-500 hover:border-primary hover:text-primary"
            }`}
          >
            {pageNum}
          </button>
        ))}
        <button
          onClick={() => onPageChange(Math.min(lastPage, page + 1))}
          disabled={page === lastPage}
          className="w-9 h-9 rounded-lg border border-gray-200 bg-white flex items-center justify-center text-gray-400 hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
      <p className="text-sm text-gray-400">
        Page <span className="font-semibold text-gray-600">{page}</span> of{" "}
        <span className="font-semibold text-gray-600">{lastPage}</span>
        {total > 0 && (
          <>
            {" "}· <span className="font-semibold text-gray-600">{total}</span> {label}
          </>
        )}
      </p>
    </div>
  );
}

/* ─── Main Component ──────────────────────────────────────────────────── */

const CategoryExamsPage: React.FC<CategoryExamsPageProps> = ({
  slug: slugProp,
  title,
  intro,
  hideHeading,
  initialExams,
  initialTotal,
  initialLastPage,
  sponsor,
}) => {
  const params = useParams<any>();
  const slug = slugProp || params?.slug || params?.category;
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();
  // Hero element — measured for the back-to-top scroll threshold.
  const heroRef = useRef<HTMLDivElement>(null);
  const [page, setPage] = useState(1);
  const [showQuizPremium, setShowQuizPremium] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  const isQuiz = String(slug).toLowerCase().includes("quiz");
  const isQuizLocked = isQuiz && (!user || !user.is_premium);
  const {
    res,
    loading,
    error: swrError,
    validating,
    mutate,
  } = useExamsByCategory(slug as string, page);
  const [exams, setExams] = useState<ExamCardData[]>(() =>
    initialExams?.length
      ? mapRawExams(initialExams, { fallbackCategory: String(slug), yearFromTitle: false })
      : [],
  );
  const [allPublicExams, setAllPublicExams] = useState<any[] | null>(null);
  const [isFallbackLoading, setIsFallbackLoading] = useState(false);
  const [fallbackError, setFallbackError] = useState(false);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: initialLastPage ?? 1,
    total: initialTotal ?? initialExams?.length ?? 0,
    per_page: 12,
  });
  const [searchQuery, setSearchQuery] = useState("");

  // Department mode state
  const [categoryId, setCategoryId] = useState<number | string | null>(null);
  const [apiDepartments, setApiDepartments] = useState<DepartmentRow[]>([]);
  const [deptPagination, setDeptPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 12,
  });
  const [deptPage, setDeptPage] = useState(1);
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptFetchFailed, setDeptFetchFailed] = useState(false);
  const [deptSearchInput, setDeptSearchInput] = useState("");
  const [deptSearchQuery, setDeptSearchQuery] = useState("");

  useTrafficTracker("exam", slug as string);

  const isDeptCategory = useMemo(() => {
    const s = String(slug).toLowerCase();
    return (
      s.includes("exit-exam") ||
      s.includes("exit exam") ||
      s === "exit" ||
      s === "exitexam" ||
      s === "coc"
    );
  }, [slug]);

  const openQuizPremium = () => setShowQuizPremium(true);
  const closeQuizPremium = () => setShowQuizPremium(false);

  const loadFailed =
    !loading && !isFallbackLoading && !validating && exams.length === 0 && fallbackError;

  const handleRetry = () => {
    setFallbackError(false);
    mutate();
  };

  // Resolve category id for department mode
  useEffect(() => {
    if (!isDeptCategory) return;
    let cancelled = false;
    const norm = (s: unknown) =>
      String(s ?? "")
        .toLowerCase()
        .replace(/-/g, " ")
        .replace(/\s+/g, " ")
        .trim();
    examCategoriesStore.load().then((cats) => {
      if (cancelled) return;
      const target = norm(slug);
      const found = cats.find(
        (c) => norm(c.name) === target || norm(c.slug) === target,
      );
      setCategoryId(found ? found.id : null);
    });
    return () => {
      cancelled = true;
    };
  }, [isDeptCategory, slug]);

  // Debounce department search
  useEffect(() => {
    const t = setTimeout(
      () => setDeptSearchQuery(deptSearchInput.trim()),
      300,
    );
    return () => clearTimeout(t);
  }, [deptSearchInput]);
  useEffect(() => {
    setDeptPage(1);
  }, [deptSearchQuery]);

  // Department fetch
  useEffect(() => {
    if (!isDeptCategory || categoryId == null) return;
    let cancelled = false;
    setDeptLoading(true);
    setDeptFetchFailed(false);
    apiClient.index
      .getDepartments({
        exam_category_id: categoryId,
        page: deptPage,
        per_page: 12,
        q: deptSearchQuery || undefined,
        // Departments with no published exams have nothing to open.
        has_exams: true,
      })
      .then((res) => {
        if (cancelled) return;
        let raw = Array.isArray(res.data) ? (res.data as any[]) : [];
        let pag = res.pagination;
        if (!pag) {
          raw = raw.filter(
            (d) =>
              String(d.exam_category_id ?? d.category_id ?? "") ===
              String(categoryId),
          );
          pag = {
            total: raw.length,
            per_page: raw.length || 1,
            current_page: 1,
            last_page: 1,
          };
        }
        setApiDepartments(
          raw
            .map((d: any) => ({
              id: String(d.id ?? d.department_id ?? d.name ?? ""),
              name: String(d.name || d.department_name || ""),
              examCount:
                typeof d.exams_count === "number"
                  ? d.exams_count
                  : typeof d.exam_count === "number"
                    ? d.exam_count
                    : Array.isArray(d.exams)
                      ? d.exams.length
                      : null,
            }))
            .filter((d) => d.name && d.examCount !== 0),
        );
        setDeptPagination({
          current_page: Number(pag.current_page || 1),
          last_page: Number(pag.last_page || 1),
          total: Number(pag.total || 0),
          per_page: Number(pag.per_page || 12),
        });
      })
      .catch(() => {
        if (!cancelled) setDeptFetchFailed(true);
      })
      .finally(() => {
        if (!cancelled) setDeptLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [isDeptCategory, categoryId, deptPage, deptSearchQuery]);

  // Exam data processing + fallback
  useEffect(() => {
    const processData = (data: any[]) => {
      // Shared mapper (same one useDepartmentExams uses) normalizes both
      // payload variants — dept-exams and category-exams endpoints.
      const mappedExams = mapRawExams(data, {
        fallbackCategory: String(slug),
        yearFromTitle: false,
      });

      // Department isolation applies only to department-first categories
      // (Exit Exam / COC). GAT/NGAT is a shared exam category: filtering it by
      // the signed-in student's university department hides valid GAT exams
      // whose department_id is null or belongs to a different institution.
      const filtered = filterCategoryExamsForStudent(
        mappedExams,
        isDeptCategory,
        user?.department_id,
      );

      setExams(filtered);
      resolveMissingExamCounts(filtered).then((counts) => {
        setExams((prev) => applyResolvedCounts(prev, counts));
      });
    };

    const triggerFallback = () => {
      if (allPublicExams || isFallbackLoading) return;
      setFallbackError(false);
      setIsFallbackLoading(true);
      apiClient.index
        .getPublicExams(1, null)
        .then(async (firstRes) => {
          // The public list is paginated. Searching only page 1 can make a
          // category appear empty when its exams are on later pages.
          const firstPage = Array.isArray(firstRes.data) ? firstRes.data : [];
          const reportedLastPage = Number(
            firstRes.pagination?.last_page ?? firstRes.pagination?.lastPage ?? 1,
          );
          const lastPage = Math.min(
            Number.isFinite(reportedLastPage) && reportedLastPage > 0 ? reportedLastPage : 1,
            100,
          );
          const allData = [...firstPage];

          // Fetch in small batches to avoid flooding the API during fallback.
          for (let start = 2; start <= lastPage; start += 5) {
            const pageNumbers = Array.from(
              { length: Math.min(5, lastPage - start + 1) },
              (_, index) => start + index,
            );
            const pageResults = await Promise.allSettled(
              pageNumbers.map((pageNumber) =>
                apiClient.index.getPublicExams(pageNumber, null),
              ),
            );
            for (const result of pageResults) {
              if (result.status === "fulfilled" && Array.isArray(result.value.data)) {
                allData.push(...result.value.data);
              }
            }
          }

          setAllPublicExams(allData);

          const normalizedSlug = String(slug)
            .toLowerCase()
            .replace(/-/g, " ")
            .replace(/\s+/g, " ")
            .trim();
          const targetCategoryId = examCategoryIdForSlug(String(slug));
          const filtered = allData.filter((exam: any) => {
            const rawCategoryId =
              exam.exam_category_id ??
              exam.category_id ??
              exam.category?.id ??
              exam.category?.category_id ??
              exam.exam_category?.id;
            const isIdMatch =
              targetCategoryId != null &&
              rawCategoryId != null &&
              Number(rawCategoryId) === targetCategoryId;

            const examCat = String(
              exam.category?.name ||
                exam.category?.category_name ||
                exam.category ||
                exam.category_name ||
                exam.exam_category?.name ||
                "",
            )
              .toLowerCase()
              .replace(/-/g, " ")
              .replace(/\s+/g, " ")
              .trim();
            const examName = String(
              exam.name || exam.exam_title || exam.title || "",
            )
              .toLowerCase()
              .replace(/\s+/g, " ")
              .trim();

            // Never let an empty category label match every slug.
            const isCatMatch =
              Boolean(examCat) &&
              (examCat.includes(normalizedSlug) ||
                normalizedSlug.includes(examCat) ||
                (normalizedSlug === "exit exam" && examCat === "exit exams") ||
                (normalizedSlug === "exit exams" && examCat === "exit exam"));
            const isTitleMatch =
              examName.includes(normalizedSlug) ||
              (normalizedSlug === "gat" &&
                (examName.includes("ngat") || examName.includes("graduate admission test")));
            return isIdMatch || isCatMatch || isTitleMatch;
          });

          processData(filtered);
          setPagination((prev) => ({
            ...prev,
            total: filtered.length,
            last_page: Math.ceil(filtered.length / prev.per_page) || 1,
          }));
        })
        .catch(() => setFallbackError(true))
        .finally(() => setIsFallbackLoading(false));
    };

    if (swrError && !allPublicExams && !isFallbackLoading) {
      triggerFallback();
      return;
    }

    if (res) {
      const rawData =
        Array.isArray((res as any).exams) && (res as any).exams.length > 0
          ? (res as any).exams
          : Array.isArray(res.data)
            ? res.data
            : [];

      if (rawData.length > 0) {
        // Keep the richer server-fetched first page when the browser's initial
        // request returns a smaller default page. Later pages still use SWR.
        const keepServerPage =
          page === 1 && (initialExams?.length ?? 0) > 0 && rawData.length < (initialExams?.length ?? 0);
        if (!keepServerPage) processData(rawData);
        if ((res as any).pagination && !keepServerPage) {
          const pag = (res as any).pagination;
          setPagination({
            current_page: Number(pag.current_page || 1),
            last_page: Number(pag.last_page || 1),
            total: Number(pag.total || 0),
            per_page: Number(pag.per_page || 12),
          });
        }
      } else if (
        !loading &&
        !validating &&
        !allPublicExams &&
        !isFallbackLoading &&
        exams.length === 0
      ) {
        triggerFallback();
      }
    }
  }, [res, slug, loading, validating, swrError, isDeptCategory, user?.department_id, page, initialExams, initialTotal, initialLastPage, exams.length]);

  // ── Derived ───────────────────────────────────────────────────────

  const getFilteredExams = () => {
    let filtered = exams;
    if (slug && (slug as string).includes("grade-12")) {
      const isNaturalPage = (slug as string).includes("natural");
      const isSocialPage = (slug as string).includes("social");
      filtered = filtered.filter((exam: ExamCardData) => {
        const examCategory = (exam.category || "").toLowerCase();
        const isNaturalExam = examCategory.includes("natural");
        const isSocialExam = examCategory.includes("social");
        if (isNaturalPage && isSocialExam && !isNaturalExam) return false;
        if (isSocialPage && isNaturalExam && !isSocialExam) return false;
        return true;
      });
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((exam: ExamCardData) => {
        return (
          (exam.name || "").toLowerCase().includes(q) ||
          (exam.topic || "").toLowerCase().includes(q) ||
          (exam.departmentName || "").toLowerCase().includes(q)
        );
      });
    }
    return filtered;
  };

  const getDepartmentGroups = (): DepartmentGroup[] => {
    const filtered = getFilteredExams();
    const groups = new Map<string, DepartmentGroup>();
    const ungrouped: ExamCardData[] = [];
    filtered.forEach((exam) => {
      const deptName = exam.departmentName?.trim();
      if (deptName) {
        if (!groups.has(deptName)) {
          groups.set(deptName, {
            id: String(exam.departmentId || deptName),
            name: deptName,
            exams: [],
          });
        }
        groups.get(deptName)!.exams.push(exam);
      } else {
        ungrouped.push(exam);
      }
    });
    const sorted = Array.from(groups.values()).sort((a, b) =>
      a.name.localeCompare(b.name),
    );
    if (ungrouped.length > 0) {
      sorted.push({ id: "general", name: "General Exams", exams: ungrouped });
    }
    return sorted;
  };

  const filteredExams = getFilteredExams();
  const totalExamQuestions = useMemo(
    () => exams.reduce((s, e) => s + (e.totalQuestions || 0), 0),
    [exams],
  );

  // ── Loading state ─────────────────────────────────────────────────

  // The hero (heading and intro) renders straight away, also in the server
  // HTML; only the exam list waits for data. Swapping the whole page for a
  // skeleton hid the heading from crawlers and shifted the layout.
  const isInitialLoading = (loading || isFallbackLoading) && !res && exams.length === 0;

  const gradient = gradientFor(String(slug));
  const slugLabel = categoryLabel(String(slug));

  // ── Render ────────────────────────────────────────────────────────

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1">
        {/* ── Hero Header ──────────────────────────────────────────── */}
        <div ref={heroRef} className={`relative overflow-hidden bg-gradient-to-br ${gradient}`}>
          {/* Decorative blurs */}
          <div className="absolute inset-0 overflow-hidden pointer-events-none">
            <div className="absolute -top-24 -right-24 w-64 h-64 bg-white/10 rounded-full blur-3xl" />
            <div className="absolute -bottom-16 -left-16 w-48 h-48 bg-white/5 rounded-full blur-2xl" />
            <div className="absolute top-1/3 right-1/3 w-40 h-40 bg-white/5 rounded-full blur-2xl" />
          </div>

          <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14">
            {/* Breadcrumb */}
            <Link
              href="/exams"
              className="inline-flex items-center gap-2 text-white/70 hover:text-white text-sm font-medium mb-8 transition-colors group"
            >
              <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Categories
            </Link>

            {/* Category info: the GAT route supplies its H1 in server HTML. */}
            {!hideHeading && (
              <div className="flex items-center gap-5 mb-8">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-white/20 backdrop-blur-sm rounded-2xl flex items-center justify-center shadow-lg ring-1 ring-white/30">
                  <GraduationCap className="w-8 h-8 sm:w-10 sm:h-10 text-white" />
                </div>
                <div>
                  <h1
                    className={`text-3xl sm:text-4xl font-extrabold text-white leading-tight${title ? "" : " capitalize"}`}
                  >
                    {title ?? slugLabel}
                  </h1>
                  <p className="text-white/70 text-sm sm:text-base mt-1">
                    {intro ??
                      (isDeptCategory
                        ? "Select a department below to view its exams."
                        : `Practice and excel in your ${slugLabel} assessments.`)}
                  </p>
                </div>
              </div>
            )}

            {/* Quick Stats */}
            <div className="flex flex-wrap gap-3">
              {!isDeptCategory && exams.length > 0 && (
                <>
                  <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 ring-1 ring-white/20">
                    <GraduationCap className="w-4 h-4 text-white/80" />
                    <span className="text-white text-sm font-semibold">
                      {pagination.total}
                    </span>
                    <span className="text-white/70 text-sm">
                      Exam{pagination.total !== 1 ? "s" : ""}
                    </span>
                  </div>
                  {totalExamQuestions > 0 && (
                    <div className="flex items-center gap-2.5 bg-white/15 backdrop-blur-sm rounded-xl px-4 py-2.5 ring-1 ring-white/20">
                      <HelpCircle className="w-4 h-4 text-white/80" />
                      <span className="text-white text-sm font-semibold">
                        {totalExamQuestions.toLocaleString()}
                      </span>
                      <span className="text-white/70 text-sm">Questions</span>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Quiz Engine CTA */}
            {isQuiz && (
              <div className="mt-8 p-4 bg-white/15 backdrop-blur-sm rounded-xl ring-1 ring-white/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <div className="p-2.5 bg-white/20 rounded-lg">
                    <FileText className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="font-bold text-white">
                      Interactive Quiz Engine
                    </h2>
                    <p className="text-sm text-white/70">
                      Access our new time-bound, interactive quiz engine.
                    </p>
                  </div>
                </div>
                <Link
                  href="/student/exam"
                  className="px-5 py-2.5 bg-white text-primary rounded-xl font-bold hover:bg-white/90 transition text-sm shrink-0"
                >
                  Launch Quiz Engine
                </Link>
              </div>
            )}
          </div>
        </div>

        {/* ── Content Area ─────────────────────────────────────────── */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {sponsor}
          {isInitialLoading ? (
            <CategoryContentSkeleton />
          ) : (
          <>
          {/* Search + View Controls */}
          {(isDeptCategory || exams.length > 0) && (
            <div className="mb-8 flex w-full flex-wrap items-center gap-3">
              <div className="relative w-full min-w-0 sm:flex-1 sm:max-w-xl">
                <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-gray-400" />
                <input
                  type="text"
                  role="searchbox"
                  aria-label={isDeptCategory ? "Search departments" : "Search exams"}
                  value={isDeptCategory ? deptSearchInput : searchQuery}
                  onChange={(e) =>
                    isDeptCategory
                      ? setDeptSearchInput(e.target.value)
                      : setSearchQuery(e.target.value)
                  }
                  placeholder={
                    isDeptCategory
                      ? "Search departments..."
                      : "Search exams by name, topic, or department..."
                  }
                  className="w-full min-w-0 appearance-none rounded-xl border border-gray-200 bg-white py-3.5 pl-12 pr-10 text-sm text-gray-900 shadow-sm transition-all placeholder-gray-400 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {(isDeptCategory ? deptSearchInput : searchQuery) && (
                  <button
                    onClick={() =>
                      isDeptCategory
                        ? setDeptSearchInput("")
                        : setSearchQuery("")
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              {!isDeptCategory && (
                <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-2.5 transition-all duration-200 ${
                      viewMode === "grid"
                        ? "bg-primary text-white"
                        : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                    }`}
                    title="Grid view"
                  >
                    <Grid3X3 className="w-4 h-4" />
                  </button>
                  <div className="w-px h-6 bg-gray-200" />
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-2.5 transition-all duration-200 ${
                      viewMode === "list"
                        ? "bg-primary text-white"
                        : "text-gray-400 hover:text-gray-600 hover:bg-gray-50"
                    }`}
                    title="List view"
                  >
                    <List className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ── Department Mode ─────────────────────────────────────── */}
          {isDeptCategory ? (
            (() => {
              const derived = getDepartmentGroups();
              const usingDerived =
                !categoryId ||
                deptFetchFailed ||
                (apiDepartments.length === 0 &&
                  derived.length > 0 &&
                  deptPage === 1 &&
                  !deptSearchQuery);
              const shown: DepartmentRow[] = usingDerived
                ? derived
                    .map((g) => ({
                      id: String(g.id),
                      name: g.name,
                      examCount: g.exams.length,
                    }))
                    .filter(
                      (d) =>
                        !deptSearchQuery ||
                        d.name
                          .toLowerCase()
                          .includes(deptSearchQuery.toLowerCase()),
                    )
                : apiDepartments;
              const total = usingDerived ? shown.length : deptPagination.total;
              const lastPage = usingDerived ? 1 : deptPagination.last_page;
              const searching = !!deptSearchQuery;

              if (loadFailed) {
                return <ErrorState onRetry={handleRetry} />;
              }

              if (deptLoading && shown.length === 0) {
                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                    {[1, 2, 3, 4, 5, 6].map((i) => (
                      <div
                        key={i}
                        className="bg-white rounded-2xl p-6 border border-gray-100 animate-pulse"
                      >
                        <div className="w-14 h-14 bg-gray-200 rounded-2xl mb-4" />
                        <div className="h-5 w-3/4 bg-gray-200 rounded mb-2" />
                        <div className="h-4 w-1/2 bg-gray-100 rounded mb-4" />
                        <div className="h-8 w-full bg-gray-100 rounded-lg" />
                      </div>
                    ))}
                  </div>
                );
              }

              if (shown.length === 0) {
                return (
                  <EmptyState
                    icon={<Building2 className="w-10 h-10 text-gray-300" />}
                    title={
                      searching
                        ? "No Departments Found"
                        : "No Departments Available"
                    }
                    description={
                      searching
                        ? "No departments match your search. Try different keywords."
                        : "There are currently no departments in this category."
                    }
                    action={
                      searching ? (
                        <button
                          onClick={() => setDeptSearchInput("")}
                          className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all text-sm"
                        >
                          <X className="w-4 h-4" />
                          Clear Search
                        </button>
                      ) : undefined
                    }
                  />
                );
              }

              return (
                <>
                  <div className="flex items-center gap-2 mb-6">
                    <Building2 className="w-5 h-5 text-gray-500" />
                    <span className="text-gray-700 font-medium">
                      Departments
                    </span>
                    <span className="text-sm text-gray-400">
                      ({total} found)
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {shown.map((dept, i) => (
                      <div
                        key={dept.id}
                        className="dept-card-stagger"
                        style={{
                          animation: "dept-card-enter 0.4s ease both",
                          animationDelay: `${Math.min(i * 50, 400)}ms`,
                        }}
                      >
                        <Link
                          href={gatDepartmentHref(dept) ?? `/exams/department/${dept.id}`}
                          className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all duration-300 border border-gray-100 hover:border-primary/30 relative overflow-hidden block"
                        >
                          <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                          <div className="relative z-10">
                            <div className="w-14 h-14 bg-gradient-to-br from-primary/10 to-primary/20 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                              <Building2 className="w-7 h-7 text-primary" />
                            </div>
                            <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-primary transition-colors">
                              {dept.name}
                            </h3>
                            {dept.examCount != null && (
                              <p className="text-sm text-gray-500 mt-1">
                                {dept.examCount} exam
                                {dept.examCount !== 1 ? "s" : ""}
                              </p>
                            )}
                            <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                              <span className="text-primary text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                                Browse{" "}
                                <ArrowRight className="w-4 h-4" />
                              </span>
                            </div>
                          </div>
                        </Link>
                      </div>
                    ))}
                  </div>

                  <Pagination
                    page={deptPage}
                    lastPage={lastPage}
                    total={total}
                    onPageChange={setDeptPage}
                    label="total departments"
                  />
                </>
              );
            })()
          ) : (
            /* ── Exam Mode ──────────────────────────────────────────── */
            <>
              {loadFailed ? (
                <ErrorState onRetry={handleRetry} />
              ) : filteredExams.length > 0 ? (
                <>
                  <style>{`
                    @keyframes dept-card-enter {
                      from { opacity: 0; transform: translateY(16px) scale(0.98); }
                      to   { opacity: 1; transform: translateY(0) scale(1); }
                    }
                    @media (prefers-reduced-motion: reduce) {
                      .dept-card-stagger { animation: none !important; }
                    }
                  `}</style>
                  <h2 className="mb-5 text-xl font-bold text-gray-900">Available practice exams</h2>
                  {viewMode === "grid" ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                      {filteredExams.map((exam, i) => (
                        <div
                          key={exam.id}
                          className="dept-card-stagger"
                          style={{
                            animation: "dept-card-enter 0.4s ease both",
                            animationDelay: `${Math.min(i * 50, 400)}ms`,
                          }}
                        >
                          <ExamCard
                            exam={exam}
                            onLockedClick={
                              isQuizLocked
                                ? openQuizPremium
                                : exam.isPremium && !user?.is_premium
                                  ? () => router.push("/student/premium")
                                  : undefined
                            }
                          />
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div className="flex flex-col gap-3">
                      {filteredExams.map((exam, i) => (
                        <div
                          key={exam.id}
                          className="dept-card-stagger"
                          style={{
                            animation: "dept-card-enter 0.4s ease both",
                            animationDelay: `${Math.min(i * 40, 320)}ms`,
                          }}
                        >
                          <ExamCard
                            exam={exam}
                            onLockedClick={
                              isQuizLocked
                                ? openQuizPremium
                                : exam.isPremium && !user?.is_premium
                                  ? () => router.push("/student/premium")
                                  : undefined
                            }
                          />
                        </div>
                      ))}
                    </div>
                  )}

                  <div className="mt-8 text-center">
                    <p className="text-sm text-gray-400">
                      Showing{" "}
                      <span className="font-semibold text-gray-600">
                        {filteredExams.length}
                      </span>{" "}
                      of{" "}
                      <span className="font-semibold text-gray-600">
                        {pagination.total}
                      </span>{" "}
                      exams
                    </p>
                  </div>
                </>
              ) : (
                <EmptyState
                  icon={<Search className="w-10 h-10 text-gray-300" />}
                  title={
                    searchQuery ? "No Exams Found" : "No Exams Available"
                  }
                  description={
                    searchQuery
                      ? "No exams match your search. Try different keywords or clear your search."
                      : "There are currently no exams in this category."
                  }
                  action={
                    searchQuery ? (
                      <button
                        onClick={() => setSearchQuery("")}
                        className="inline-flex items-center gap-2 px-5 py-2.5 bg-primary text-white rounded-xl font-semibold hover:bg-primary-dark transition-all text-sm"
                      >
                        <X className="w-4 h-4" />
                        Clear Search
                      </button>
                    ) : undefined
                  }
                />
              )}

              <Pagination
                page={page}
                lastPage={pagination.last_page}
                total={pagination.total}
                onPageChange={setPage}
                label="total exams"
              />
            </>
          )}
          </>
          )}
        </div>
      </div>

      <BackToTop targetRef={heroRef} />
      {showQuizPremium && (
        <QuizPremiumModal
          onClose={closeQuizPremium}
          isLoggedIn={isLoggedIn}
        />
      )}
    </div>
  );
};

export default CategoryExamsPage;
