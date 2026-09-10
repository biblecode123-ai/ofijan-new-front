"use client";

import React, { useEffect, useState, useMemo, useCallback } from 'react';
import Link from 'next/link';
import { GraduationCap, Building2, Award, ChevronRight, ChevronLeft, Grid3X3, List, Search, X } from 'lucide-react';

import { apiClient } from '@shared/lib/apiClient';
import { departmentsStore } from '@shared/hooks/useDepartments';
import Loader from '@shared/components/Loader';
import { useTrafficTracker } from '@shared/hooks/useTraffic';
import { useExamCategories, type ExamCategoryItem } from '@shared/hooks/useExamCategories';
import { EXAM_CATEGORY_LIST, EXAM_CATEGORY_ICONS, EXAM_CATEGORY_NAMES, examCategoryHref, examCategorySlugForName } from '@shared/lib/examCategories';

interface Department {
  id: string | number;
  name: string;
  exams_count: number;
  /** Id of the exam category this department belongs to (normalized in the shared store). */
  exam_category_id?: number | string | null;
  college?: { name?: string };
}

/** Shared category item plus component-local extras (Grade 12 split). */
type CategoryView = ExamCategoryItem & {
  type?: string;
};

const CATEGORY_FALLBACK_ICON = Award;

/** Icon for a category: shared metadata by slug (runtime ids may differ from
 * the bundled id map), then by id, then a default. */
const resolveCategoryIcon = (cat: CategoryView) => {
  const slug = (cat.slug || '').toLowerCase();
  const known = EXAM_CATEGORY_LIST.find((c) => c.slug === slug);
  if (known) return EXAM_CATEGORY_ICONS[known.id];
  return EXAM_CATEGORY_ICONS[Math.floor(cat.id)] || CATEGORY_FALLBACK_ICON;
};

const ExamsCategoriesPage: React.FC = () => {
  const { categories: sharedCategories, isLoading: categoriesLoading } = useExamCategories();
  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [deptPage, setDeptPage] = useState(1);
  const [catPage, setCatPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<'categories' | 'departments'>('categories');
  const CATS_PER_PAGE = 6;
  const DEPTS_PER_PAGE = 12;

  useTrafficTracker('exam');

  // Grade 12 arrives as a single backend category but renders as Natural/Social
  // cards (the page's previous GRADE12_MAP behavior). Split views get distinct
  // fractional keys so React never sees a duplicate key.
  const categories: CategoryView[] = useMemo(() => {
    const out: CategoryView[] = [];
    for (const c of sharedCategories) {
      const slug = (c.slug || '').toLowerCase();
      if (slug === 'grade-12-natural' || slug === 'grade-12-social') {
        out.push(c);
      } else if (/^grade[-\s]?12$/i.test(c.name)) {
        out.push({ ...c, id: c.id + 0.1, name: 'Grade 12 Natural', type: 'Natural' });
        out.push({ ...c, id: c.id + 0.2, name: 'Grade 12 Social', type: 'Social' });
      } else {
        out.push(c);
      }
    }
    return out;
  }, [sharedCategories]);

  const filteredCategories = useMemo(() => {
    if (!searchQuery.trim()) return categories;
    const q = searchQuery.toLowerCase();
    return categories.filter(cat =>
      (cat.name || '').toLowerCase().includes(q) ||
      (cat.description || '').toLowerCase().includes(q)
    );
  }, [categories, searchQuery]);

  const filteredDepartments = useMemo(() => {
    if (!searchQuery.trim()) return departments;
    const q = searchQuery.toLowerCase();
    // College is no longer displayed on department cards, so it no longer
    // matches search either — the department's exam category does.
    return departments.filter(dept =>
      (dept.name || '').toLowerCase().includes(q) ||
      (EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)] || '').toLowerCase().includes(q)
    );
  }, [departments, searchQuery]);

  const totalExams = useMemo(() =>
    categories.reduce((s: number, c) => s + Number(c.exam_count ?? 0), 0),
    [categories]
  );

  const totalQuestions = useMemo(() =>
    categories.reduce((s: number, c) => s + Number(c.question_count ?? 0), 0),
    [categories]
  );

  const clearSearch = useCallback(() => setSearchQuery(''), []);

  useEffect(() => {
    const unsubscribe = departmentsStore.subscribe((state) => {
      if (state.data.length > 0) setDepartments(state.data as unknown as Department[]);
    });
    const fetchData = async () => {
      try {
        // Shared runtime store: module-cached (dedup across surfaces),
        // TTL/focus-revalidated. Departments are optional on this page.
        const list = await departmentsStore.load();
        if (list.length > 0) setDepartments(list as unknown as Department[]);
      } catch {
        // departments optional
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    return unsubscribe;
  }, []);

  const getCategorySlugWithSplit = (cat: CategoryView) => {
    if (cat.slug) return cat.slug.toLowerCase();
    if (cat.name?.includes('Grade 12')) {
      const typePart = cat.type || (cat.name.includes('Natural') ? 'natural' : cat.name.includes('Social') ? 'social' : '');
      return `grade-12-${typePart}`.toLowerCase();
    }
    // Known category names resolve through the shared metadata module first;
    // only genuinely unknown names fall back to heuristic slugification.
    return examCategorySlugForName(cat.name ?? '') ??
      cat.name.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
  };

  if (loading || categoriesLoading) return <Loader />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="text-center mb-8">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-ink mb-3">Departments &amp; Exam Categories</h1>
        <p className="text-lg text-ink-soft">Browse by department or explore all exam categories</p>
      </div>

      {/* Stats Bar */}
      <div className="flex flex-wrap items-center justify-center gap-3 mb-8">
        <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
          <Award className="w-4 h-4 text-primary" />
          <span className="text-sm font-bold text-ink">{totalExams}</span>
          <span className="text-sm text-ink-soft">Exams</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
          <GraduationCap className="w-4 h-4 text-primary" />
          <span className="text-sm font-bold text-ink">{totalQuestions.toLocaleString()}</span>
          <span className="text-sm text-ink-soft">Questions</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
          <Building2 className="w-4 h-4 text-primary" />
          <span className="text-sm font-bold text-ink">{categories.length}</span>
          <span className="text-sm text-ink-soft">Categories</span>
        </div>
        {departments.length > 0 && (
          <div className="flex items-center gap-2 px-4 py-2 bg-white rounded-lg border border-line">
            <Building2 className="w-4 h-4 text-primary" />
            <span className="text-sm font-bold text-ink">{departments.length}</span>
            <span className="text-sm text-ink-soft">Departments</span>
          </div>
        )}
      </div>

      {/* Search + Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-8">
        <div className="relative flex-1 max-w-xl">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-ink-soft" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => { setSearchQuery(e.target.value); setCatPage(1); setDeptPage(1); }}
            placeholder="Search categories or departments..."
            className="w-full pl-11 pr-10 py-3 bg-white border border-line rounded-lg text-ink placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-colors"
          />
          {searchQuery && (
            <button onClick={clearSearch} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-mist text-ink-soft hover:text-ink">
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center bg-white border border-line rounded-lg overflow-hidden">
            <button
              onClick={() => setActiveTab('categories')}
              className={`px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'categories' ? 'bg-primary text-white' : 'text-ink-soft hover:bg-mist'}`}
            >
              Categories
            </button>
            <button
              onClick={() => setActiveTab('departments')}
              className={`px-4 py-2.5 text-sm font-semibold transition-colors ${activeTab === 'departments' ? 'bg-primary text-white' : 'text-ink-soft hover:bg-mist'}`}
            >
              Departments
            </button>
          </div>
          <div className="flex items-center bg-white border border-line rounded-lg overflow-hidden">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-ink-soft hover:text-ink hover:bg-mist'}`}
              title="Grid view"
            >
              <Grid3X3 className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-ink-soft hover:text-ink hover:bg-mist'}`}
              title="List view"
            >
              <List className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Categories Section */}
      {activeTab === 'categories' && (
        <div className="mb-16">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-ink">
              Exam Categories
              {searchQuery && <span className="text-base font-normal text-ink-soft ml-2">({filteredCategories.length} results)</span>}
            </h2>
          </div>
        {(() => {
          const totalCatPages = Math.max(1, Math.ceil(filteredCategories.length / CATS_PER_PAGE));
          const safeCatPage = Math.min(catPage, totalCatPages);
          const paginatedCats = filteredCategories.slice((safeCatPage - 1) * CATS_PER_PAGE, safeCatPage * CATS_PER_PAGE);
          return (
            <>
              {paginatedCats.length === 0 ? (
                <div className="text-center py-16 bg-white rounded-xl border border-dashed border-line">
                  <Search className="w-12 h-12 text-ink-soft/50 mx-auto mb-3" />
                  <p className="text-lg text-ink-soft">No categories found matching &quot;{searchQuery}&quot;</p>
                  <button onClick={clearSearch} className="mt-3 text-primary hover:underline text-sm font-medium">Clear search</button>
                </div>
              ) : viewMode === 'grid' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                  {paginatedCats.map((cat) => {
                    const slug = getCategorySlugWithSplit(cat);
                    const Icon = resolveCategoryIcon(cat);
                    return (
                      <Link
                        key={cat.id}
                        href={examCategoryHref(slug)}
                        className="bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors group"
                      >
                        <div className="flex items-start gap-4">
                          <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 text-primary">
                            <Icon className="w-6 h-6" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <h3 className="font-semibold text-ink group-hover:text-primary">{cat.name}</h3>
                            <p className="text-sm text-ink-soft mt-1 line-clamp-2">
                              {cat.description || `Explore ${cat.name} exams and practice questions.`}
                            </p>
                            {/* Boolean(): a plain `&&` with 0/0 renders a literal "0" */}
                            {Boolean(cat.exam_count || cat.question_count) && (
                              <div className="flex items-center gap-2 mt-3">
                                {cat.exam_count ? (
                                  <span className="text-xs font-medium text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                                    {cat.exam_count} exam{Number(cat.exam_count) !== 1 ? 's' : ''}
                                  </span>
                                ) : null}
                                {cat.question_count ? (
                                  <span className="text-xs font-medium text-ink-soft bg-mist px-2 py-0.5 rounded-full">
                                    {cat.question_count} questions
                                  </span>
                                ) : null}
                              </div>
                            )}
                          </div>
                        </div>
                      </Link>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {paginatedCats.map((cat) => {
                    const slug = getCategorySlugWithSplit(cat);
                    const Icon = resolveCategoryIcon(cat);
                    return (
                      <Link
                        key={cat.id}
                        href={examCategoryHref(slug)}
                        className="bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors group flex items-center gap-4"
                      >
                        <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 text-primary">
                          <Icon className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-ink group-hover:text-primary">{cat.name}</h3>
                          <p className="text-sm text-ink-soft mt-0.5 line-clamp-1">
                            {cat.description || `Explore ${cat.name} exams.`}
                          </p>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          {cat.exam_count ? (
                            <span className="text-xs font-medium text-primary bg-primary/10 px-2.5 py-1 rounded-full whitespace-nowrap">
                              {cat.exam_count} exams
                            </span>
                          ) : null}
                          <ChevronRight className="w-5 h-5 text-ink-soft group-hover:text-primary group-hover:translate-x-0.5 transition-all" />
                        </div>
                      </Link>
                    );
                  })}
                </div>
              )}
              {totalCatPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-8">
                  <button
                    onClick={() => setCatPage(p => Math.max(1, p - 1))}
                    disabled={safeCatPage === 1}
                    className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  {Array.from({ length: totalCatPages }, (_, i) => i + 1).map(page => (
                    <button
                      key={page}
                      onClick={() => setCatPage(page)}
                      aria-current={page === safeCatPage ? 'page' : undefined}
                      className={`w-9 h-9 rounded-lg border text-sm font-semibold transition-colors ${
                        page === safeCatPage
                          ? 'bg-primary text-white border-primary'
                          : 'border-line bg-white text-ink-soft hover:border-primary hover:text-primary'
                      }`}
                    >
                      {page}
                    </button>
                  ))}
                  <button
                    onClick={() => setCatPage(p => Math.min(totalCatPages, p + 1))}
                    disabled={safeCatPage === totalCatPages}
                    className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </>
          );
        })()}
      </div>

      )}

      {/* Departments Section */}
      {activeTab === 'departments' && departments.length > 0 && (
        <div className="mb-16">
          <div className="flex items-center justify-between mb-6">
            <h2 className="font-display text-2xl font-bold text-ink">
              Departments
              {searchQuery && <span className="text-base font-normal text-ink-soft ml-2">({filteredDepartments.length} results)</span>}
            </h2>
          </div>
          {(() => {
            const totalDeptPages = Math.ceil(filteredDepartments.length / DEPTS_PER_PAGE);
            const safeDeptPage = Math.min(deptPage, totalDeptPages || 1);
            const paginatedDepts = filteredDepartments.slice((safeDeptPage - 1) * DEPTS_PER_PAGE, safeDeptPage * DEPTS_PER_PAGE);
            return (
              <>
                {paginatedDepts.length === 0 ? (
                  <div className="text-center py-16 bg-white rounded-xl border border-dashed border-line">
                    <Search className="w-12 h-12 text-ink-soft/50 mx-auto mb-3" />
                    <p className="text-lg text-ink-soft">No departments found matching &quot;{searchQuery}&quot;</p>
                    <button onClick={clearSearch} className="mt-3 text-primary hover:underline text-sm font-medium">Clear search</button>
                  </div>
                ) : viewMode === 'grid' ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {paginatedDepts.map((dept) => (
                      <Link
                        key={String(dept.id)}
                        href={`/exams/department/${dept.id}`}
                        className="bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors group"
                      >
                        <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center mb-4 text-primary">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <h3 className="font-semibold text-ink mb-0.5 group-hover:text-primary">{dept.name}</h3>
                        {/* Exam category the department belongs to (id → bundled name). */}
                        {EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)] && (
                          <p className="text-xs text-ink-soft mb-2">{EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)]}</p>
                        )}
                        <div className="flex items-center justify-end pt-3 border-t border-line">
                          <span className="text-primary text-sm font-semibold flex items-center gap-1 group-hover:gap-1.5 transition-all">
                            Browse <ChevronRight className="w-4 h-4" />
                          </span>
                        </div>
                      </Link>
                    ))}
                  </div>
                ) : (
                  <div className="flex flex-col gap-3">
                    {paginatedDepts.map((dept) => (
                      <Link
                        key={String(dept.id)}
                        href={`/exams/department/${dept.id}`}
                        className="bg-white rounded-xl p-5 border border-line hover:border-primary transition-colors group flex items-center gap-4"
                      >
                        <div className="w-11 h-11 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 text-primary">
                          <Building2 className="w-6 h-6" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-ink group-hover:text-primary">{dept.name}</h3>
                          {/* Exam category the department belongs to (id → bundled name). */}
                          {EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)] && (
                            <p className="text-xs text-ink-soft">{EXAM_CATEGORY_NAMES[Number(dept.exam_category_id)]}</p>
                          )}
                        </div>
                        <ChevronRight className="w-5 h-5 text-ink-soft group-hover:text-primary group-hover:translate-x-0.5 transition-all shrink-0" />
                      </Link>
                    ))}
                  </div>
                )}
                {totalDeptPages > 1 && (
                  <div className="flex items-center justify-center gap-2 mt-8">
                    <button
                      onClick={() => setDeptPage(p => Math.max(1, p - 1))}
                      disabled={safeDeptPage === 1}
                      className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    {Array.from({ length: totalDeptPages }, (_, i) => i + 1).map(page => (
                      <button
                        key={page}
                        onClick={() => setDeptPage(page)}
                        aria-current={page === safeDeptPage ? 'page' : undefined}
                        className={`w-9 h-9 rounded-lg border text-sm font-semibold transition-colors ${
                          page === safeDeptPage
                            ? 'bg-primary text-white border-primary'
                            : 'border-line bg-white text-ink-soft hover:border-primary hover:text-primary'
                        }`}
                      >
                        {page}
                      </button>
                    ))}
                    <button
                      onClick={() => setDeptPage(p => Math.min(totalDeptPages, p + 1))}
                      disabled={safeDeptPage === totalDeptPages}
                      className="w-9 h-9 rounded-lg border border-line bg-white flex items-center justify-center text-ink-soft hover:border-primary hover:text-primary disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
                    >
                      <ChevronRight className="w-4 h-4" />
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
