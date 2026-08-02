"use client";

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { GraduationCap, Building2, PenTool, Award, ChevronRight, ChevronLeft } from 'lucide-react';

import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import SearchBar from '@shared/components/SearchBar';
import { useTrafficTracker } from '@shared/hooks/useTraffic';

const iconMap: Record<string, any> = {
  'grade-6': <GraduationCap className="w-8 h-8" />,
  'grade-8': <GraduationCap className="w-8 h-8" />,
  'grade-12-natural': <GraduationCap className="w-8 h-8" />,
  'grade-12-social': <GraduationCap className="w-8 h-8" />,
  'coc': <Building2 className="w-8 h-8" />,
  'exit-exam': <PenTool className="w-8 h-8" />,
  'exit-exams': <PenTool className="w-8 h-8" />,
  'gat': <Award className="w-8 h-8" />,
  'job-exam': <Award className="w-8 h-8" />,
  'job-exams': <Award className="w-8 h-8" />,
  'default': <Award className="w-8 h-8" />
};

const getCategorySlug = (name: string) => {
  return name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
};

// Fallback mock categories when API is unavailable
const mockCategories = [
  { id: 2, name: 'Grade 8', slug: 'grade-8', description: 'Excel in your Grade 8 exam with targeted practice and study materials.' },
  { id: 31, name: 'Grade 12 Natural', slug: 'grade-12-natural', description: 'Comprehensive preparation for Grade 12 Natural Sciences exit exams.' },
  { id: 32, name: 'Grade 12 Social', slug: 'grade-12-social', description: 'Comprehensive preparation for Grade 12 Social Sciences exit exams.' },
  { id: 4, name: 'COC', slug: 'coc', description: 'Center of Competency exams for technical and vocational education.' },
  { id: 5, name: 'Exit Exam', slug: 'exit-exam', description: 'University exit exams and graduation assessments.' }
];

// Map for splitting Grade 12 into subcategories
const GRADE12_MAP = {
  'Grade 12': [
    { id: 301, name: 'Grade 12 Natural', type: 'Natural', description: 'Comprehensive preparation for Grade 12 Natural Sciences exit exams.' },
    { id: 302, name: 'Grade 12 Social', type: 'Social', description: 'Comprehensive preparation for Grade 12 Social Sciences exit exams.' }
  ]
};

interface Category {
  id?: number;
  name?: string;
  slug?: string;
  description?: string;
  type?: string;
  exam_count?: number;
  attempt_count?: number;
  total_questions?: number;
}

interface Department {
  id: string | number;
  name: string;
  exams_count: number;
  college?: { name?: string };
}

const ExamsCategoriesPage: React.FC = () => {
  const [categories, setCategories] = useState<Category[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptPage, setDeptPage] = useState(1);
  const [catPage, setCatPage] = useState(1);
  const CATS_PER_PAGE = 6;
  const DEPTS_PER_PAGE = 12;
  
  useTrafficTracker('exam');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch departments
        try {
          const deptRes = await apiClient.index.getDepartments();
          setDepartments((deptRes.data || []) as Department[]);
        } catch {
          // departments optional
        }

        // Use index API for public category listing
        const res = await apiClient.index.getCategories();
        const data = (res.data as Category[]) || [];
        
        const processedCategories: Category[] = [];
        
        const ALLOWED_SLUGS = [
          'grade-6', 'grade-8', 'grade-12', 'grade-12-natural', 'grade-12-social', 
          'coc', 'exit-exam', 'exit-exams', 'gat', 'job-exam', 'job-exams'
        ];
        
        let grade12Processed = false;
        
        for (const cat of data) {
          const catName = (cat.name || '').toLowerCase();
          const slug = (cat.slug || getCategorySlug(cat.name || '')).toLowerCase();
          
          if (slug.includes('grade-12-natural') || slug.includes('grade-12-social')) {
            grade12Processed = true;
          }

          if (!ALLOWED_SLUGS.includes(slug)) {
            if (catName.includes('grade') && catName.includes('12') && !grade12Processed) {
              processedCategories.push(...(GRADE12_MAP['Grade 12'] || []));
              grade12Processed = true;
            }
            continue;
          }
          
          if (slug === 'grade-12') {
            if (!grade12Processed) {
              processedCategories.push(...(GRADE12_MAP['Grade 12'] || []));
              grade12Processed = true;
            }
            continue;
          }
          
          processedCategories.push(cat);
        }
        
        if (processedCategories.length === 0) {
          setCategories(mockCategories);
        } else {
          setCategories(processedCategories);
        }
      } catch (err) {
        console.warn('API unavailable, using mock categories');
        setCategories(mockCategories);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getCategorySlugWithSplit = (cat: Category) => {
    if (cat.slug) return cat.slug.toLowerCase();
    if (cat.name?.includes('Grade 12')) {
      const typePart = cat.type || (cat.name.includes('Natural') ? 'natural' : cat.name.includes('Social') ? 'social' : '');
      return `grade-12-${typePart}`.toLowerCase();
    }
    return getCategorySlug(cat.name || '');
  };

  if (loading) return <Loader />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Departments & Exam Categories</h1>
        <p className="text-xl text-gray-600">Browse by department or explore all exam categories</p>
      </div>

      <div className="max-w-2xl mx-auto mb-10">
        <SearchBar />
      </div>

      {/* Categories with Stats Section */}
      <div className="mb-16">
        <div className="text-center mb-10">
          <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-primary bg-clip-text text-transparent mb-2">
            Exam Categories
          </h2>
          <p className="text-gray-600 text-lg">
            {categories.reduce((s: number, c: any) => s + Number(c.exam_count || 0), 0)} exams with{' '}
            {categories.reduce((s: number, c: any) => s + Number(c.total_questions || 0), 0).toLocaleString()} questions across{' '}
            {categories.length} categories
          </p>
        </div>
        {(() => {
          const totalCatPages = Math.max(1, Math.ceil(categories.length / CATS_PER_PAGE));
          const safeCatPage = Math.min(catPage, totalCatPages);
          const paginatedCats = categories.slice((safeCatPage - 1) * CATS_PER_PAGE, safeCatPage * CATS_PER_PAGE);
          return (
            <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {paginatedCats.map((cat) => {
                  const slug = getCategorySlugWithSplit(cat);
                  const icon = iconMap[slug] || iconMap['default'];
                  
                  return (
                    <Link
                      key={cat.id || cat.name}
                      href={`/exams/${slug}`}
                      className="bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-primary group relative overflow-hidden"
                    >
                      <div className="absolute inset-0 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none" style={{ boxShadow: 'inset 0 0 20px rgba(89,79,182,0.15), 0 0 20px rgba(89,79,182,0.1)' }} />
                      <div className="absolute -inset-0.5 rounded-2xl opacity-0 group-hover:opacity-100 blur-sm transition-opacity bg-gradient-to-r from-primary/20 via-purple-400/20 to-primary/20 pointer-events-none" />
                      <div className="flex items-start gap-4 relative">
                        <div className="w-14 h-14 bg-gradient-to-br from-primary/10 to-primary/20 rounded-2xl flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform text-primary shadow-sm">
                          {icon}
                        </div>
                        <div className="min-w-0 flex-1">
                          <h3 className="text-lg font-bold text-gray-900 group-hover:text-primary">{cat.name}</h3>
                          <p className="text-sm text-gray-500 mt-1 line-clamp-2">
                            {cat.description || `Explore ${cat.name} exams and practice questions.`}
                          </p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
              {totalCatPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setCatPage(p => Math.max(1, p - 1))}
                    disabled={safeCatPage === 1}
                    className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                  </button>
                  {Array.from({ length: totalCatPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCatPage(page)}
                      className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                        page === safeCatPage
                          ? 'bg-primary text-white shadow-lg shadow-primary/25'
                          : 'border border-gray-200 text-gray-600 hover:bg-gray-100'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCatPage(p => Math.min(totalCatPages, p + 1))}
                    disabled={safeCatPage === totalCatPages}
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

      {/* Departments Section */}
      {departments.length > 0 && (
        <div className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 mb-6">Departments</h2>
          {(() => {
            const totalDeptPages = Math.ceil(departments.length / DEPTS_PER_PAGE);
            const paginatedDepts = departments.slice((deptPage - 1) * DEPTS_PER_PAGE, deptPage * DEPTS_PER_PAGE);
            return (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {paginatedDepts.map((dept) => (
                    <Link
                      key={String(dept.id)}
                      href={`/exams/department/${dept.id}`}
                      className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all border border-gray-100 hover:border-primary group"
                    >
                      <div className="w-14 h-14 bg-primary/5 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform text-primary">
                        <Building2 className="w-7 h-7" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1 group-hover:text-primary">{dept.name}</h3>
                      {dept.college?.name && <p className="text-sm text-gray-500 mb-3">{dept.college.name}</p>}
                      <div className="flex items-center justify-end pt-3 border-t border-gray-100">
                        <span className="text-primary text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                          Browse <ChevronRight className="w-4 h-4" />
                        </span>
                      </div>
                    </Link>
                  ))}
                </div>
                {totalDeptPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setDeptPage(p => Math.max(1, p - 1))}
                      disabled={deptPage === 1}
                      className="w-9 h-9 rounded-lg border border-gray-200 flex items-center justify-center text-gray-600 hover:bg-primary hover:text-white hover:border-primary disabled:opacity-40 disabled:cursor-not-allowed transition-all text-sm"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    {Array.from({ length: totalDeptPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setDeptPage(page)}
                        className={`w-9 h-9 rounded-lg font-bold text-sm transition-all ${
                          page === deptPage
                            ? 'bg-primary text-white shadow-lg shadow-primary/25'
                            : 'border border-gray-200 text-gray-600 hover:bg-gray-100'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setDeptPage(p => Math.min(totalDeptPages, p + 1))}
                      disabled={deptPage === totalDeptPages}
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
      )}
    </div>
  );
};

export default ExamsCategoriesPage;
