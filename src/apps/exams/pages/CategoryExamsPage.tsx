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
}

interface DepartmentGroup {
  id: string;
  name: string;
  exams: ExamCardData[];
}

interface CategoryExamsPageProps {
  slug?: string;
}

const CATEGORY_COLORS: Record<string, string> = {
  'exit exam': 'from-red-500 to-orange-500',
  'exit-exam': 'from-red-500 to-orange-500',
  'grade 6': 'from-green-500 to-emerald-500',
  'grade-6': 'from-green-500 to-emerald-500',
  'grade 8': 'from-blue-500 to-cyan-500',
  'grade-8': 'from-blue-500 to-cyan-500',
  'grade 12': 'from-purple-500 to-violet-500',
  'grade-12': 'from-purple-500 to-violet-500',
  'coc': 'from-amber-500 to-yellow-500',
  'gat': 'from-indigo-500 to-blue-500',
  'freshman-exam': 'from-teal-500 to-cyan-500',
  'job-exam': 'from-rose-500 to-pink-500',
};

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

  useTrafficTracker('exam', slug as string);

  const isExitExam = useMemo(() => {
    const s = String(slug).toLowerCase();
    return s.includes('exit-exam') || s.includes('exit exam') || s === 'exit' || s === 'exitexam';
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
            departmentId: (departmentData?.id as string | number | undefined) || (examRecord.department_id as string | number | undefined) || undefined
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

  const gradient = CATEGORY_COLORS[String(slug).toLowerCase()] || 'from-primary to-purple-600';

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
              {isExitExam
                ? 'Select a department below to view its exit exams.'
                : `Practice and excel in your ${slug?.replace(/-/g, ' ')} assessments.`
              }
            </p>
            {!isExitExam && exams.length > 0 && (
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
      {!isExitExam && exams.length > 0 && (
        <div className="flex items-center gap-3 mb-8">
          <div className="relative flex-1 max-w-xl">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exams by name, topic, or department..."
              className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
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
        </div>
      )}

      {isExitExam ? (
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
          ) : getDepartmentGroups().length > 0 ? (
            <>
              <div className="flex items-center gap-2 mb-6">
                <Building2 className="w-5 h-5 text-gray-500" />
                <span className="text-gray-700 font-medium">Departments</span>
                <span className="text-sm text-gray-400">({getDepartmentGroups().length} found)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                {getDepartmentGroups().map((dept) => (
                  <Link
                    key={String(dept.id)}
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
                      <p className="text-sm text-gray-500 mt-1">{dept.exams.length} exam{dept.exams.length !== 1 ? 's' : ''}</p>
                      <div className="flex items-center justify-end pt-4 border-t border-gray-100">
                        <span className="text-primary text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                          Browse <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </>
          ) : (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
              <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-xl text-gray-500">
                {searchQuery ? 'No departments found matching your search.' : 'No departments found in this category.'}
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

      {!isExitExam && pagination.last_page > 1 && (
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
              {Array.from({ length: Math.min(5, pagination.last_page) }, (_, i) => {
                let pageNum;
                if (pagination.last_page <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= pagination.last_page - 2) {
                  pageNum = pagination.last_page - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                
                return (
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
                );
              })}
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
