"use client";

import React, { useEffect, useState, useMemo } from 'react';
import { useParams } from 'next/navigation';
import { ArrowLeft, Search, Crown, Lock, Building2, ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import Loader from '@shared/components/Loader';
import { ListSkeleton } from '@shared/components/Skeleton';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import { useExamsByCategory } from '@shared/hooks/useOptimizedApi';
import { useAuth } from '@shared/contexts/AuthContext';

interface ExamCard {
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
  exams: ExamCard[];
}

interface CategoryExamsPageProps {
  slug?: string;
}

const CategoryExamsPage: React.FC<CategoryExamsPageProps> = ({ slug: slugProp }) => {
  const params = useParams<any>();
  const slug = slugProp || params?.slug || params?.category;
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  
  const { res, loading, error: swrError, validating } = useExamsByCategory(slug as string, page);
  const [exams, setExams] = useState<ExamCard[]>([]);
  const [allPublicExams, setAllPublicExams] = useState<any[] | null>(null);
  const [isFallbackLoading, setIsFallbackLoading] = useState(false);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 12 });
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedDepartments, setExpandedDepartments] = useState<Set<string>>(new Set());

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
          } as ExamCard;
        })
        .filter((exam: ExamCard | null): exam is ExamCard => exam !== null);
      
      setExams(mappedExams);

      // Auto-expand all departments initially
      const deptNames = new Set<string>();
      mappedExams.forEach((exam: ExamCard) => {
        if (exam.departmentName) deptNames.add(exam.departmentName);
      });
      setExpandedDepartments(deptNames);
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

  const error = (swrError && allPublicExams === null && !isFallbackLoading && exams.length === 0) 
    ? null
    : null;

  const getFilteredExams = () => {
    let filtered = exams;
    
    if (slug && (slug as string).includes('grade-12')) {
      const isNaturalPage = (slug as string).includes('natural');
      const isSocialPage = (slug as string).includes('social');
      
      filtered = filtered.filter((exam: ExamCard) => {
        const examCategory = (exam.category || '').toLowerCase();
        const isNaturalExam = examCategory.includes('natural');
        const isSocialExam = examCategory.includes('social');
        
        if (isNaturalPage && isSocialExam && !isNaturalExam) return false;
        if (isSocialPage && isNaturalExam && !isSocialExam) return false;
        return true;
      });
    }
    
    if (searchQuery) {
      filtered = filtered.filter((exam: ExamCard) => {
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
    
    // Collect ungrouped exams (those without a department)
    const ungrouped: ExamCard[] = [];
    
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
    
    // Add ungrouped as "General" section at the end if there are any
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
            href={user ? "/student/premium" : "/register"}
            className="inline-flex items-center gap-2 px-8 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition"
          >
            <Crown className="w-5 h-5" />
            {user ? 'Upgrade to Premium' : 'Create Free Account'}
          </Link>
          <div className="flex items-center justify-center gap-6 text-sm text-slate-500">
            <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Quiz Mode</span>
            <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Gaming Mode</span>
            <span className="flex items-center gap-1"><Lock className="w-4 h-4" /> Leaderboard</span>
          </div>
        </div>
      </div>
    );
  }

  if ((loading || isFallbackLoading) && !res && exams.length === 0) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="h-8 w-48 bg-slate-100 rounded animate-pulse mb-8" />
        <div className="h-12 w-full bg-slate-100 rounded-xl animate-pulse mb-12" />
        <ListSkeleton count={6} />
      </div>
    );
  }

  const toggleDepartment = (name: string) => {
    setExpandedDepartments(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link 
        href="/exams" 
        className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-8 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Categories
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 capitalize">
            {slug?.replace(/-/g, ' ')} Exams
          </h1>
          <p className="text-gray-600 mt-2">
            {isExitExam
              ? 'Browse exit exams organized by department. Select a department to view its exams.'
              : `Practice and excel in your ${slug?.replace(/-/g, ' ')} assessments.`
            }
            {pagination.total > 0 && (
              <span className="ml-2 text-sm font-medium text-primary">
                ({pagination.total} available)
              </span>
            )}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder={isExitExam ? "Search by exam name or department..." : "Search in this category..."}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
          />
        </div>
      </div>

      {isExitExam ? (
        <>
          {getDepartmentGroups().length > 0 ? (
            <div className="space-y-6">
              {getDepartmentGroups().map((dept) => (
                <div key={dept.id} className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
                  <button
                    onClick={() => toggleDepartment(dept.name)}
                    className="w-full flex items-center justify-between p-5 hover:bg-gray-50 transition"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                        <Building2 className="w-5 h-5 text-primary" />
                      </div>
                      <div className="text-left">
                        <h2 className="text-lg font-bold text-gray-900">{dept.name}</h2>
                        <span className="text-sm text-gray-500">{dept.exams.length} exam{dept.exams.length !== 1 ? 's' : ''}</span>
                      </div>
                    </div>
                    {expandedDepartments.has(dept.name) ? (
                      <ChevronDown className="w-5 h-5 text-gray-400" />
                    ) : (
                      <ChevronRight className="w-5 h-5 text-gray-400" />
                    )}
                  </button>
                  
                  {expandedDepartments.has(dept.name) && (
                    <div className="border-t border-gray-100 p-5">
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {dept.exams.map((exam) => (
                          <ExamCard key={exam.id} exam={exam} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ))}
            </div>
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
  );
};

export default CategoryExamsPage;
