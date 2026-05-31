"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Search, Crown, Lock, Building2, ArrowRight, GraduationCap, BookOpen, Award, Target, Briefcase, ChevronLeft, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import Loader from '@shared/components/Loader';
import { ListSkeleton } from '@shared/components/Skeleton';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import { useExamsByCategory } from '@shared/hooks/useOptimizedApi';
import { useAuth } from '@shared/contexts/AuthContext';
import Navbar from '@shared/components/Navbar';
import Footer from '@shared/components/Footer';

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
};

const CategoryExamsPage: React.FC<CategoryExamsPageProps> = ({ slug: slugProp }) => {
  const params = useParams<any>();
  const slug = slugProp || params?.slug || params?.category;
  const { user, isLoggedIn } = useAuth();
  const [page, setPage] = useState(1);
  
  const { res, loading, error: swrError, validating } = useExamsByCategory(slug as string, page);
  const [exams, setExams] = useState<ExamCardData[]>([]);
  const [allPublicExams, setAllPublicExams] = useState<any[] | null>(null);
  const [isFallbackLoading, setIsFallbackLoading] = useState(false);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 12 });
  const [searchQuery, setSearchQuery] = useState('');
  const [allCategories, setAllCategories] = useState<any[]>([]);
  const [catPage, setCatPage] = useState(1);
  const CATS_PER_PAGE = 6;

  useTrafficTracker('exam', slug as string);

  const isExitExam = useMemo(() => {
    const s = String(slug).toLowerCase();
    return s.includes('exit-exam') || s.includes('exit exam') || s === 'exit' || s === 'exitexam';
  }, [slug]);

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
            ) || 10,
            duration: Math.max(1, Number(examRecord.duration || examRecord.total_time || 0)),
            hasGamingMode: Boolean(examRecord.hasGamingMode ?? true),
            isPremium: Boolean(examRecord.isPremium || examRecord.is_premium || false),
            preferences: Array.isArray(examRecord.preferences) ? examRecord.preferences : [],
            examPassword: String(examRecord.examPassword || examRecord.password || ''),
            departmentName: String(
              departmentData?.name || 
              examRecord.department_name || 
              ''
            ),
            departmentId: departmentData?.id || examRecord.department_id || ''
          } as ExamCardData;
        })
        .filter((exam: ExamCardData | null): exam is ExamCardData => exam !== null);
      
      setExams(mappedExams);
    };

    const triggerFallback = () => {
      if (allPublicExams || isFallbackLoading) return;
      console.log(`Triggering fallback fetch for category "${slug}"...`);
      setIsFallbackLoading(true);
      apiClient.index.getPublicExams(1, null)
        .then(allRes => {
          const allData = Array.isArray(allRes.data) ? allRes.data : [];
          setAllPublicExams(allData);
          
          const normalizedSlug = String(slug).toLowerCase().replace(/-/g, ' ').trim();
          const filtered = allData.filter((exam: any) => {
            const examCat = String(exam.category?.name || exam.category?.category_name || exam.category || exam.category_name || '').toLowerCase();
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
        .catch(err => console.error('Fallback fetch failed:', err))
        .finally(() => setIsFallbackLoading(false));
    };

    if (swrError && !allPublicExams && !isFallbackLoading) {
      triggerFallback();
      return;
    }

    if (res) {
      const rawData = Array.isArray(res.data) ? res.data : [];
      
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

  // Fetch all categories with stats
  useEffect(() => {
    apiClient.index.getCategories().then(catRes => {
      const data = catRes.data || [];
      setAllCategories(data);
    }).catch(() => {});
  }, []);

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

  const isQuiz = String(slug).toLowerCase().includes('quiz');
  if (isQuiz && (!user || !user.is_premium)) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <div className="flex-1 pt-16">
          <div className="max-w-2xl mx-auto px-4 py-20 text-center">
            <div className="w-20 h-20 bg-gradient-to-br from-yellow-400 to-yellow-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Crown className="w-10 h-10 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-slate-900 mb-3">Premium Content</h1>
            <p className="text-slate-600 mb-8 max-w-md mx-auto">
              Quiz exams are available exclusively for premium members. Upgrade to access quiz mode and challenge yourself.
            </p>
            <div className="space-y-4">
              <Link
                href={isLoggedIn ? "/student/premium" : "/register"}
                className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition"
              >
                <Crown className="w-5 h-5" />
                {isLoggedIn ? 'Upgrade to Premium' : 'Create Free Account'}
              </Link>
              <div className="flex items-center justify-center gap-6 text-sm text-slate-500">
                <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Quiz Mode</span>
                <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Gaming Mode</span>
                <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Leaderboard</span>
              </div>
            </div>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  if ((loading || isFallbackLoading) && !res && exams.length === 0) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <div className="flex-1 pt-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <div className="h-8 w-48 bg-slate-100 rounded animate-pulse mb-8" />
            <div className="h-12 w-full bg-slate-100 rounded-xl animate-pulse mb-12" />
            <ListSkeleton count={6} />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const gradient = CATEGORY_COLORS[String(slug).toLowerCase()] || 'from-primary to-purple-600';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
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
          </div>
        </div>
      </div>

      {/* All Categories with Stats */}
      {allCategories.length > 0 && (
        <div className="mb-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent mb-2">
              Exam Categories
            </h2>
            <p className="text-gray-600 text-lg">
              {allCategories.reduce((s: number, c: any) => s + Number(c.exam_count || c.exams_count || 0), 0)} exams with{' '}
              {allCategories.reduce((s: number, c: any) => s + Number(c.total_questions || c.questions_count || 0), 0).toLocaleString()} questions across{' '}
              {allCategories.length} categories
            </p>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {(() => {
              const filtered = allCategories.filter((cat: any) => {
                const s = String(cat.slug || cat.name || '').toLowerCase();
                return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(s);
              });
              const totalCatPages = Math.ceil(filtered.length / CATS_PER_PAGE);
              const paginated = filtered.slice((catPage - 1) * CATS_PER_PAGE, catPage * CATS_PER_PAGE);
              return (
                <>
                  {paginated.map((cat: any) => {
                const slug = String(cat.slug || cat.name || '').toLowerCase().replace(/\s+/g, '-');
                const iconMap: Record<string, any> = {
                  'exit-exam': <GraduationCap className="w-6 h-6" />,
                  'grade-6': <BookOpen className="w-6 h-6" />,
                  'grade-8': <BookOpen className="w-6 h-6" />,
                  'grade-12': <Award className="w-6 h-6" />,
                  'grade-12-natural': <Award className="w-6 h-6" />,
                  'grade-12-social': <Award className="w-6 h-6" />,
                  'coc': <Building2 className="w-6 h-6" />,
                  'gat': <Target className="w-6 h-6" />,
                  'job-exam': <Briefcase className="w-6 h-6" />,
                };
                const Icon = iconMap[slug] || BookOpen;
                return (
                  <Link
                    key={cat.id || cat.name}
                    href={`/exams/${slug}`}
                    className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-primary group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="w-14 h-14 bg-gradient-to-br from-primary/10 to-primary/20 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform text-primary shadow-sm">
                        {Icon}
                      </div>
                      <div className="min-w-0 flex-1">
                        <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary capitalize">{cat.name}</h3>
                        <p className="text-sm text-gray-500 mt-1 line-clamp-2">{cat.description || `${cat.name} category`}</p>
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-100">
                      <div className="text-center bg-gray-50 rounded-xl py-3">
                        <div className="text-xl font-bold text-primary">{cat.exam_count || cat.exams_count || 0}</div>
                        <div className="text-xs text-gray-500 font-medium">Exams</div>
                      </div>
                      <div className="text-center bg-gray-50 rounded-xl py-3">
                        <div className="text-xl font-bold text-primary">{cat.total_questions || cat.questions_count || 0}</div>
                        <div className="text-xs text-gray-500 font-medium">Questions</div>
                      </div>
                    </div>
                  </Link>
                );
              })}
                  {totalCatPages > 1 && (
                    <div className="col-span-full flex items-center justify-center gap-2 mt-4">
                      <button
                        onClick={() => setCatPage(p => Math.max(1, p - 1))}
                        disabled={catPage === 1}
                        className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      >
                        <ChevronLeft className="w-3.5 h-3.5" />
                      </button>
                      {Array.from({ length: totalCatPages }, (_, i) => i + 1).map(p => (
                        <button
                          key={p}
                          onClick={() => setCatPage(p)}
                          className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                            p === catPage
                              ? 'bg-primary text-white shadow-lg shadow-primary/25'
                              : 'border border-gray-200 text-gray-600 hover:bg-gray-100'
                          }`}
                        >
                          {p}
                        </button>
                      ))}
                      <button
                        onClick={() => setCatPage(p => Math.min(totalCatPages, p + 1))}
                        disabled={catPage === totalCatPages}
                        className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                      >
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </>
              );
            })()}
          </div>
        </div>
      )}

      {isExitExam ? (
        <>
          {getDepartmentGroups().length > 0 ? (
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
          {getFilteredExams().length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {getFilteredExams().map((exam) => (
                  <ExamCard key={exam.id} exam={exam} />
                ))}
              </div>
              
              <div className="mt-8 text-center text-gray-600">
                Showing {getFilteredExams().length} of {pagination.total} exams
              </div>
            </>
          ) : (
            <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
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
      <Footer />
    </div>
  );
};

export default CategoryExamsPage;
