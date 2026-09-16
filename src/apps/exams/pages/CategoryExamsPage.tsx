"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Search, Building2, ArrowRight, GraduationCap, Grid3X3, List, X, AlertTriangle } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import QuizPremiumModal from '@shared/components/QuizPremiumModal';
import Loader from '@shared/components/Loader';
import { resolveMissingExamCounts, applyResolvedCounts } from '@shared/lib/resolveExamCounts';
import { ListSkeleton } from '@shared/components/Skeleton';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import { useExamsByCategory } from '@shared/hooks/useOptimizedApi';
import { useAuth } from '@shared/contexts/AuthContext';
import { examCategoryGradient } from '@shared/lib/examCategories';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';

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
  examPassword?: string;
  departmentName?: string;
  departmentId?: string | number;
  /** Ethiopian-calendar year label for the card badge. */
  academicYear?: string | null;
}

interface DepartmentGroup {
  id: string;
  name: string;
  exams: ExamCardData[];
}

/** A department row as rendered on category pages (API list or exam-derived). */
interface DepartmentRow {
  id: string;
  name: string;
  /** Known exam count, or null when the backend didn't provide one. */
  examCount?: number | null;
}

interface CategoryExamsPageProps {
  slug?: string;
}

// Gradients resolve through the shared metadata module — one source for all
// category colors, covering new backend categories via the default fallback.
const gradientFor = (categorySlug: string): string =>
  examCategoryGradient(String(categorySlug).toLowerCase());

/** Windowed page numbers for the pager: at most `max` buttons, sliding around the current page. */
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

const CategoryExamsPage: React.FC<CategoryExamsPageProps> = ({ slug: slugProp }) => {
  const params = useParams<any>();
  const slug = slugProp || params?.slug || params?.category;
  const { user, isLoggedIn } = useAuth();
  const [page, setPage] = useState(1);
  const [showQuizPremium, setShowQuizPremium] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const isQuiz = String(slug).toLowerCase().includes('quiz');
  const isQuizLocked = isQuiz && (!user || !user.is_premium);
  const { res, loading, error: swrError, validating, mutate } = useExamsByCategory(slug as string, page);
  const [exams, setExams] = useState<ExamCardData[]>([]);
  const [allPublicExams, setAllPublicExams] = useState<any[] | null>(null);
  const [isFallbackLoading, setIsFallbackLoading] = useState(false);
  /** True when the public-exams fallback itself failed — the only case where
   *  "no exams found" would be a lie (we couldn't actually confirm the category is empty). */
  const [fallbackError, setFallbackError] = useState(false);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 12 });
  const [searchQuery, setSearchQuery] = useState('');

  // ---- Exit-exam departments: dedicated API fetch with pagination --------
  const [categoryId, setCategoryId] = useState<number | string | null>(null);
  const [apiDepartments, setApiDepartments] = useState<DepartmentRow[]>([]);
  const [deptPagination, setDeptPagination] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 12 });
  const [deptPage, setDeptPage] = useState(1);
  const [deptLoading, setDeptLoading] = useState(false);
  const [deptFetchFailed, setDeptFetchFailed] = useState(false);
  const [deptSearchInput, setDeptSearchInput] = useState('');
  const [deptSearchQuery, setDeptSearchQuery] = useState('');

  useTrafficTracker('exam', slug as string);

  // Categories rendered as a department grid: Exit Exam (62 university
  // departments) and COC (43 occupation departments). GAT has a single
  // self-named department, which adds nothing - it stays on the exam list.
  const isDeptCategory = useMemo(() => {
    const s = String(slug).toLowerCase();
    return s.includes('exit-exam') || s.includes('exit exam') || s === 'exit' || s === 'exitexam' || s === 'coc';
  }, [slug]);

  const openQuizPremium = () => setShowQuizPremium(true);
  const closeQuizPremium = () => setShowQuizPremium(false);

  /** Every fetch path exhausted with no data — show a real error, not a fake empty state. */
  const loadFailed = !loading && !isFallbackLoading && !validating && exams.length === 0 && fallbackError;

  const handleRetry = () => {
    setFallbackError(false);
    // Revalidate the primary endpoint; if it errors again, the effect
    // re-triggers the public-exams fallback automatically.
    mutate();
  };

  // Resolve the backend exam-category id for this slug once. The
  // examCategoriesStore falls back to the bundled static list when the API is
  // unreachable, so this still resolves (e.g. Exit Exam -> id 5) offline.
  useEffect(() => {
    if (!isDeptCategory) return;
    let cancelled = false;
    const norm = (s: unknown) => String(s ?? '').toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
    examCategoriesStore.load().then((cats) => {
      if (cancelled) return;
      const target = norm(slug);
      const found = cats.find((c) => norm(c.name) === target || norm(c.slug) === target);
      setCategoryId(found ? found.id : null);
    });
    return () => {
      cancelled = true;
    };
  }, [isDeptCategory, slug]);

  // Debounce the department search box.
  useEffect(() => {
    const t = setTimeout(() => setDeptSearchQuery(deptSearchInput.trim()), 300);
    return () => clearTimeout(t);
  }, [deptSearchInput]);
  useEffect(() => {
    setDeptPage(1);
  }, [deptSearchQuery]);

  // Paginated, category-filtered department fetch via the /api/departments
  // proxy (server-side filtering + slicing, so the browser only receives one
  // page at a time).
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
      })
      .then((res) => {
        if (cancelled) return;
        let raw = Array.isArray(res.data) ? (res.data as any[]) : [];
        let pag = res.pagination;
        if (!pag) {
          // Proxy unreachable: the client fallback returns the FULL
          // unfiltered department list, so filter by category here and serve
          // everything as a single page.
          raw = raw.filter(
            (d) => String(d.exam_category_id ?? d.category_id ?? '') === String(categoryId),
          );
          pag = { total: raw.length, per_page: raw.length || 1, current_page: 1, last_page: 1 };
        }
        setApiDepartments(
          raw
            .map((d: any) => ({
              id: String(d.id ?? d.department_id ?? d.name ?? ''),
              name: String(d.name || d.department_name || ''),
              examCount:
                typeof d.exam_count === 'number'
                  ? d.exam_count
                  : Array.isArray(d.exams)
                    ? d.exams.length
                    : null,
            }))
            .filter((d) => d.name),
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

  useEffect(() => {
    const processData = (data: any[]) => {
      const mappedExams = data
        .filter((exam: any): exam is object => exam !== null && typeof exam === 'object')
        .map((exam: any, index: number) => {
          const examRecord = exam as unknown as Record<string, unknown>;
          const categoryData = examRecord.category as Record<string, unknown> | string;
          const departmentData = examRecord.department as Record<string, unknown> | undefined;

          return {
            id: String(examRecord.id || examRecord.exam_id || `exam-${index}`),
            name: String(examRecord.name || examRecord.exam_title || 'Untitled Exam'),
            category: String((categoryData as Record<string, unknown>)?.name || categoryData || slug),
            topic: String(examRecord.topic || (categoryData as Record<string, unknown>)?.name || slug),
            totalQuestions: Number(
              examRecord.questions_count ||
              examRecord.question_count ||
              examRecord.totalQuestions ||
              examRecord.total_questions ||
              0
            ),
            duration: Math.max(1, Number(examRecord.duration || examRecord.total_time || 0)),
            hasGamingMode: Boolean(examRecord.hasGamingMode ?? true),
            isPremium: Boolean(examRecord.isPremium || examRecord.is_premium || false),
            audience: String(examRecord.audience || ''),
            preferences: Array.isArray(examRecord.preferences) ? examRecord.preferences : [],
            examPassword: String(examRecord.examPassword || examRecord.password || ''),
            departmentName: String(
              departmentData?.name ||
              examRecord.department_name ||
              ''
            ),
            departmentId: (departmentData?.id as string | number | undefined) || (examRecord.department_id as string | number | undefined) || undefined,
            academicYear:
              examRecord.academic_year != null && String(examRecord.academic_year).trim() !== ''
                ? String(examRecord.academic_year).trim()
                : null,
          } as ExamCardData;
        })
        .filter((exam: ExamCardData | null): exam is ExamCardData => exam !== null);

      setExams(mappedExams);

      // Resolve true counts for exams whose metadata omitted them (null counts).
      resolveMissingExamCounts(mappedExams).then((counts) => {
        setExams((prev) => applyResolvedCounts(prev, counts));
      });
    };

    const triggerFallback = () => {
      if (allPublicExams || isFallbackLoading) return;
      setFallbackError(false);
      setIsFallbackLoading(true);
      apiClient.index.getPublicExams(1, null)
        .then(allRes => {
          const allData = Array.isArray(allRes.data) ? allRes.data : [];
          setAllPublicExams(allData);

          // Normalize both sides: slug "grade-12-natural" -> "grade 12 natural" and
          // API category name "Grade 12-natural" -> "grade 12 natural"
          const normalizedSlug = String(slug).toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
          const filtered = allData.filter((exam: any) => {
            const examCat = String(exam.category?.name || exam.category?.category_name || exam.category || exam.category_name || '')
              .toLowerCase().replace(/-/g, ' ').replace(/\s+/g, ' ').trim();
            const examName = String(exam.name || exam.exam_title || '').toLowerCase();

            const isCatMatch = examCat.includes(normalizedSlug) ||
                              normalizedSlug.includes(examCat) ||
                              (normalizedSlug === 'exit exam' && examCat === 'exit exams') ||
                              (normalizedSlug === 'exit exams' && examCat === 'exit exam');

            const isTitleMatch = examName.includes(normalizedSlug);

            return isCatMatch || isTitleMatch;
          });

          processData(filtered);
          setPagination(prev => ({
            ...prev,
            total: filtered.length,
            last_page: Math.ceil(filtered.length / prev.per_page) || 1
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
      // Prefer res.exams (includes question counts) over res.data (which often has null counts)
      const rawData = Array.isArray((res as any).exams) && (res as any).exams.length > 0
        ? (res as any).exams
        : (Array.isArray(res.data) ? res.data : []);

      if (rawData.length > 0) {
        processData(rawData);
        if ((res as any).pagination) {
          const pag = (res as any).pagination;
          setPagination({
            current_page: Number(pag.current_page || 1),
            last_page: Number(pag.last_page || 1),
            total: Number(pag.total || 0),
            per_page: Number(pag.per_page || 12)
          });
        }
      } else if (!loading && !validating && !allPublicExams && !isFallbackLoading) {
        triggerFallback();
      }
    }
  }, [res, slug, loading, validating, swrError]);

  const getFilteredExams = () => {
    let filtered = exams;

    if (slug && (slug as string).includes('grade-12')) {
      const isNaturalPage = (slug as string).includes('natural');
      const isSocialPage = (slug as string).includes('social');

      filtered = filtered.filter((exam: ExamCardData) => {
        const examCategory = (exam.category || '').toLowerCase();
        const isNaturalExam = examCategory.includes('natural');
        const isSocialExam = examCategory.includes('social');

        if (isNaturalPage && isSocialExam && !isNaturalExam) return false;
        if (isSocialPage && isNaturalExam && !isSocialExam) return false;
        return true;
      });
    }

    if (searchQuery) {
      filtered = filtered.filter((exam: ExamCardData) => {
        const examName = (exam.name || '').toLowerCase();
        const examTopic = (exam.topic || '').toLowerCase();
        const examDept = (exam.departmentName || '').toLowerCase();
        const searchLower = searchQuery.toLowerCase();
        return examName.includes(searchLower) || examTopic.includes(searchLower) || examDept.includes(searchLower);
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
            exams: []
          });
        }
        groups.get(deptName)!.exams.push(exam);
      } else {
        ungrouped.push(exam);
      }
    });

    const sorted = Array.from(groups.values()).sort((a, b) => a.name.localeCompare(b.name));

    if (ungrouped.length > 0) {
      sorted.push({
        id: 'general',
        name: 'General Exams',
        exams: ungrouped
      });
    }

    return sorted;
  };

  if ((loading || isFallbackLoading) && !res && exams.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <div className="flex-1 pt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="h-8 w-48 bg-slate-100 rounded animate-pulse mb-8" />
            <div className="h-12 w-full bg-slate-100 rounded-xl animate-pulse mb-12" />
            <ListSkeleton count={6} />
          </div>
        </div>
      </div>
    );
  }

  const gradient = gradientFor(String(slug));

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <div className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link
        href="/exams"
        className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-8 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Categories
      </Link>

      <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-10">
        <div className="flex items-start gap-5">
          <div className={`w-16 h-16 bg-gradient-to-br ${gradient} rounded-2xl flex items-center justify-center shadow-lg shrink-0`}>
            <GraduationCap className="w-8 h-8 text-white" />
          </div>
          <div className="flex-1">
            <h1 className="text-3xl font-bold text-gray-900 capitalize mb-2">
              {slug?.replace(/-/g, ' ')}
            </h1>
            <p className="text-gray-600">
              {isDeptCategory
                ? 'Select a department below to view its exams.'
                : `Practice and excel in your ${slug?.replace(/-/g, ' ')} assessments.`
              }
            </p>
            {!isDeptCategory && exams.length > 0 && (
              <div className="flex items-center gap-4 mt-3 text-sm text-gray-500">
                <span>{pagination.total} exam{pagination.total !== 1 ? 's' : ''} available</span>
              </div>
            )}
          </div>
        </div>

        {/* Link to Quiz Engine if it's the quiz category */}
        {isQuiz && (
            <div className="mt-6 p-4 bg-primary/10 rounded-xl border border-primary/20 flex items-center justify-between">
                <div className="flex items-center gap-3">
                    <div className="p-2 bg-primary rounded-lg text-white">
                        <List className="w-5 h-5" />
                    </div>
                    <div>
                        <h3 className="font-bold text-primary">Interactive Quiz Engine</h3>
                        <p className="text-sm text-primary/80">Access our new time-bound, interactive quiz engine.</p>
                    </div>
                </div>
                <Link
                    href="/student/exam"
                    className="px-5 py-2.5 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition text-sm"
                >
                    Launch Quiz Engine
                </Link>
            </div>
        )}
      </div>

      {/* Search + View Controls */}
      {(isDeptCategory || exams.length > 0) && (
        <div className="flex items-center gap-3 mb-8">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={isDeptCategory ? deptSearchInput : searchQuery}
              onChange={(e) => (isDeptCategory ? setDeptSearchInput(e.target.value) : setSearchQuery(e.target.value))}
              placeholder={isDeptCategory ? 'Search departments...' : 'Search exams by name, topic, or department...'}
              className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
            />
            {(isDeptCategory ? deptSearchInput : searchQuery) && (
              <button
                onClick={() => (isDeptCategory ? setDeptSearchInput('') : setSearchQuery(''))}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          {!isDeptCategory && (
            <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                title="Grid view"
              >
                <Grid3X3 className="w-4 h-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                title="List view"
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      )}

      {isDeptCategory ? (
        (() => {
          const derived = getDepartmentGroups();
          // Prefer the dedicated paginated departments API; fall back to
          // grouping the fetched exams when it is unavailable.
          const usingDerived =
            !categoryId ||
            deptFetchFailed ||
            (apiDepartments.length === 0 && derived.length > 0 && deptPage === 1 && !deptSearchQuery);
          const shown: DepartmentRow[] = usingDerived
            ? derived
                .map((g) => ({ id: String(g.id), name: g.name, examCount: g.exams.length }))
                .filter((d) => !deptSearchQuery || d.name.toLowerCase().includes(deptSearchQuery.toLowerCase()))
            : apiDepartments;
          const total = usingDerived ? shown.length : deptPagination.total;
          const lastPage = usingDerived ? 1 : deptPagination.last_page;
          const searching = !!deptSearchQuery;

          if (loadFailed) {
            return (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
                <p className="text-xl font-semibold text-gray-700">Couldn't load exams</p>
                <p className="text-gray-500 mt-2 max-w-md mx-auto">
                  Something went wrong while fetching exams for this category. Check your connection and try again.
                </p>
                <button
                  onClick={handleRetry}
                  className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition"
                >
                  Retry
                </button>
              </div>
            );
          }

          if (deptLoading && shown.length === 0) {
            return <ListSkeleton count={6} />;
          }

          if (shown.length === 0) {
            return (
              <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
                <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <p className="text-xl text-gray-500">
                  {searching ? 'No departments found matching your search.' : 'No departments found in this category.'}
                </p>
                {searching && (
                  <button
                    onClick={() => setDeptSearchInput('')}
                    className="mt-4 text-primary hover:underline"
                  >
                    Clear search
                  </button>
                )}
              </div>
            );
          }

          return (
            <>
              <div className="flex items-center gap-2 mb-6">
                <Building2 className="w-5 h-5 text-gray-500" />
                <span className="text-gray-700 font-medium">Departments</span>
                <span className="text-sm text-gray-400">({total} found)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {shown.map((dept) => (
                  <Link
                    key={dept.id}
                    href={`/exams/department/${dept.id}`}
                    className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-primary relative overflow-hidden"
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
                          {dept.examCount} exam{dept.examCount !== 1 ? 's' : ''}
                        </p>
                      )}
                      <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                        <span className="text-primary text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                          Browse <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>

              {!usingDerived && lastPage > 1 && (
                <div className="flex flex-col items-center gap-4 mt-12">
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => setDeptPage((p) => Math.max(1, p - 1))}
                      disabled={deptPage === 1}
                      className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
                    >
                      Previous
                    </button>

                    <div className="flex items-center gap-1">
                      {getPageWindow(deptPage, lastPage).map((pageNum) => (
                        <button
                          key={pageNum}
                          onClick={() => setDeptPage(pageNum)}
                          className={`w-10 h-10 rounded-lg transition ${
                            deptPage === pageNum
                              ? 'bg-primary text-white'
                              : 'border border-gray-200 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      ))}
                    </div>

                    <button
                      onClick={() => setDeptPage((p) => Math.min(lastPage, p + 1))}
                      disabled={deptPage === lastPage}
                      className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
                    >
                      Next
                    </button>
                  </div>

                  <div className="text-sm text-gray-600">
                    Page {deptPage} of {lastPage} • {total} total departments
                  </div>
                </div>
              )}
            </>
          );
        })()
      ) : (
        <>
          {loadFailed ? (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
              <AlertTriangle className="w-12 h-12 text-amber-500 mx-auto mb-3" />
              <p className="text-xl font-semibold text-gray-700">Couldn't load exams</p>
              <p className="text-gray-500 mt-2 max-w-md mx-auto">
                Something went wrong while fetching exams for this category. Check your connection and try again.
              </p>
              <button
                onClick={handleRetry}
                className="mt-6 inline-flex items-center gap-2 px-6 py-2.5 bg-primary text-white rounded-lg hover:bg-primary/90 transition"
              >
                Retry
              </button>
            </div>
          ) : getFilteredExams().length > 0 ? (
            <>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {getFilteredExams().map((exam) => (
                    <ExamCard key={exam.id} exam={exam} onLockedClick={isQuizLocked ? openQuizPremium : undefined} />
                  ))}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {getFilteredExams().map((exam) => (
                    <ExamCard key={exam.id} exam={exam} onLockedClick={isQuizLocked ? openQuizPremium : undefined} />
                  ))}
                </div>
              )}

              <div className="mt-8 text-center text-sm text-gray-500">
                Showing {getFilteredExams().length} of {pagination.total} exams
              </div>
            </>
          ) : (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
              <Search className="w-12 h-12 text-gray-300 mx-auto mb-3" />
              <p className="text-xl text-gray-500">
                {searchQuery ? 'No exams found matching your search.' : 'No exams found in this category.'}
              </p>
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="mt-4 text-primary hover:underline"
                >
                  Clear search
                </button>
              )}
            </div>
          )}
        </>
      )}

      {!isDeptCategory && pagination.last_page > 1 && (
        <div className="flex flex-col items-center gap-4 mt-12">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
            >
              Previous
            </button>

            <div className="flex items-center gap-1">
              {getPageWindow(page, pagination.last_page).map((pageNum) => (
                <button
                  key={pageNum}
                  onClick={() => setPage(pageNum)}
                  className={`w-10 h-10 rounded-lg transition ${
                    page === pageNum
                      ? 'bg-primary text-white'
                      : 'border border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              onClick={() => setPage(p => Math.min(pagination.last_page, p + 1))}
              disabled={page === pagination.last_page}
              className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
            >
              Next
            </button>
          </div>

          <div className="text-sm text-gray-600">
            Page {page} of {pagination.last_page} • {pagination.total} total exams
          </div>
        </div>
      )}

        </div>
      </div>

      {showQuizPremium && (
        <QuizPremiumModal onClose={closeQuizPremium} isLoggedIn={isLoggedIn} />
      )}
    </div>
  );
};

export default CategoryExamsPage;
