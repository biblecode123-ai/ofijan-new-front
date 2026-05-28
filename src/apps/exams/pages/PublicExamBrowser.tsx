"use client";

import { useState, useEffect, useCallback, useMemo } from 'react';
import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';
import { Search, BookOpen, Clock, FileText, Lock, LogIn, UserPlus, Building2, ChevronDown } from 'lucide-react';
import { apiClient, academicAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import AdBanner from '@/shared/components/AdBanner';

const GUEST_EXAM_LIMIT = 5;

export default function PublicExamBrowser() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { user } = useAuth();
  const isStudent = pathname.startsWith("/student");
  const basePath = isStudent ? "/student/exam" : "/exams";
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('All');
  const [showDepartmentDropdown, setShowDepartmentDropdown] = useState(false);
  const [activeTab, setActiveTab] = useState<'categories' | 'departments'>('categories');
  
  const [selectedCategory, setSelectedCategory] = useState(searchParams?.get('category') || 'All');

  // Update selected category when query parameter changes
  useEffect(() => {
    const qCat = searchParams.get('category');
    if (qCat) {
      setSelectedCategory(qCat);
    }
  }, [searchParams]);

  // Real API state
  const [exams, setExams] = useState<any[]>([]);
  const [apiCategories, setApiCategories] = useState<{name: string, count: number}[]>([{name: 'All', count: 0}]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [userProfile, setUserProfile] = useState<any>(null);

  const normalizeCategory = (value: unknown) =>
    String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');

  const extractPreferences = (profile: any): string[] => {
    if (!profile || typeof profile !== 'object') return [];
    const raw = profile.preferences || profile.preferredCategories || profile.preferred_categories || profile.exam_preferences;
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split(',').map((p) => p.trim()).filter(Boolean);
    }
    return [];
  };

  const categoryMatchesPreference = (category: string, preference: string) => {
    const cat = normalizeCategory(category);
    const pref = normalizeCategory(preference);
    if (!cat || !pref) return false;
    if (cat === pref || cat.includes(pref) || pref.includes(cat)) return true;
    if (pref === 'coc') return cat.includes('coc');
    if (pref === 'exitexam') return cat.includes('exit');
    if (pref === 'modelexam') return cat.includes('model');
    if (pref === 'mockexam') return cat.includes('mock');
    if (pref === 'generalknowledge') return cat.includes('general');
    return false;
  };

  const fetchData = useCallback(async (categoryName: string = 'All') => {
    try {
      setIsLoading(true);
      let examsData: any[] = [];
      let categoriesData: any[] = [];
      let departmentsData: any[] = [];
      
      try {
        const categoryParam = categoryName === 'All' ? null : categoryName;
        console.log('Fetching exams with category:', categoryParam);
        
        // Try using examAPI instead of index API
        let examsRes;
        if (categoryParam) {
          examsRes = await apiClient.exam.getByCategory(categoryParam, 1);
        } else {
          examsRes = await apiClient.exam.listPublic(1);
        }
        console.log('Exams response:', examsRes);
        examsData = examsRes.data || [];
        console.log('Exams data:', examsData);
      } catch (e) {
        console.error('Failed to fetch exams:', e);
      }
      
      try {
        const categoriesRes = await apiClient.index.getCategories();
        categoriesData = categoriesRes.data || [];
      } catch (e) {
        console.warn('Failed to fetch categories:', e);
      }

      try {
        const deptRes = await apiClient.index.getDepartments();
        departmentsData = deptRes.data || [];
      } catch (e) {
        console.warn('Failed to fetch departments:', e);
      }
      
      setExams(examsData);
      setDepartments(departmentsData);

      if (categoriesData.length > 0) {
        const isPremium = !!(user?.is_premium);
        const catObjs = categoriesData
          .filter((c: any) => {
            const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
            if (slug.includes('quiz')) return isPremium;
            return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
          })
          .map((c: any) => ({
            name: c.name,
            count: Number(c.exam_count || c.exams_count || 0)
          }))
          .filter((c: any) => Boolean(c.name));
          
        const totalCount = catObjs.reduce((sum, c) => sum + c.count, 0);
        setApiCategories([{ name: 'All', count: totalCount }, ...catObjs]);
      }

      if (isStudent) {
        try {
          const profileRes = await apiClient.student.getProfile();
          if (profileRes.data) setUserProfile(profileRes.data);
        } catch (e) {
          console.warn('Failed to fetch profile:', e);
        }
      }
    } catch (error) {
      console.error('Error in fetchData:', error);
    } finally {
      setIsLoading(false);
    }
  }, [isStudent, user?.is_premium]);

  useEffect(() => {
    fetchData(selectedCategory);
  }, [selectedCategory, fetchData]);

  useEffect(() => {
    const handleProfileUpdated = () => {
      fetchData(selectedCategory);
    };

    const handleWindowFocus = () => {
      fetchData(selectedCategory);
    };

    window.addEventListener('profile-updated', handleProfileUpdated);
    window.addEventListener('focus', handleWindowFocus);

    return () => {
      window.removeEventListener('profile-updated', handleProfileUpdated);
      window.removeEventListener('focus', handleWindowFocus);
    };
  }, [fetchData, selectedCategory]);

  const profilePreferences = extractPreferences(userProfile);
  const localPreferences = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('preferredCategories') || '[]')
    : [];
  const userPreferences = profilePreferences.length > 0 ? profilePreferences : localPreferences;

  const extractDepartmentPreferences = (profile: any): string[] => {
    if (!profile || typeof profile !== 'object') return [];
    const raw = profile.department_preferences || profile.preferred_departments || profile.preferredDepartments;
    if (Array.isArray(raw)) return raw.filter(Boolean);
    if (typeof raw === 'string' && raw.trim()) {
      return raw.split(',').map((p: string) => p.trim()).filter(Boolean);
    }
    return [];
  };

  const profileDeptPrefs = extractDepartmentPreferences(userProfile);
  const localDeptPrefs = typeof window !== 'undefined'
    ? JSON.parse(localStorage.getItem('preferredDepartments') || '[]')
    : [];
  const userDeptPreferences = profileDeptPrefs.length > 0 ? profileDeptPrefs : localDeptPrefs;

  const categories = isStudent && userPreferences.length > 0
    ? [{ name: 'All', count: apiCategories[0]?.count || 0 }, ...apiCategories.filter((c) => c.name !== 'All' && userPreferences.some((pref: string) => categoryMatchesPreference(c.name, pref)))]
    : apiCategories;

  const filteredDepartments = isStudent && userDeptPreferences.length > 0
    ? departments.filter((d: any) =>
        userDeptPreferences.some((pref: string) => {
          const deptName = String(d.name || d.title || '').toLowerCase();
          const prefLower = pref.toLowerCase();
          return deptName.includes(prefLower) || prefLower.includes(deptName);
        })
      )
    : departments;

  const departmentOptions = useMemo(() => {
    const opts = filteredDepartments.map((d: any) => ({
      name: d.name || d.title || '',
      count: Number(d.exams_count || d.exam_count || 0)
    })).filter((d) => Boolean(d.name));
    
    const totalCount = opts.reduce((sum, d) => sum + d.count, 0);
    return [{ name: 'All', count: totalCount }, ...opts];
  }, [filteredDepartments]);

  useEffect(() => {
    if (!categories.some(c => c.name === selectedCategory)) {
      setSelectedCategory('All');
    }
  }, [categories, selectedCategory]);

  useEffect(() => {
    if (!departmentOptions.some(d => d.name === selectedDepartment)) {
      setSelectedDepartment('All');
    }
  }, [departmentOptions, selectedDepartment]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('[data-dept-dropdown]')) {
        setShowDepartmentDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const safeExams = Array.isArray(exams) ? exams : [];

  const filteredExams = safeExams.filter((exam) => {
    const isPreferredCategory = isStudent && userPreferences.length > 0
      ? userPreferences.some((pref: string) => categoryMatchesPreference(exam.category, pref))
      : true;

    const q = searchQuery.toLowerCase();
    const matchesSearch = String(exam.name || '').toLowerCase().includes(q) ||
                         String(exam.topic || '').toLowerCase().includes(q) ||
                         false;

    const matchesCategory = selectedCategory === 'All' || exam.category === selectedCategory;

    const examDept = String(exam.department_name || exam.department || '');
    const matchesDepartment = selectedDepartment === 'All' ||
      examDept.toLowerCase() === selectedDepartment.toLowerCase() ||
      examDept.toLowerCase().includes(selectedDepartment.toLowerCase());

    return isPreferredCategory && matchesSearch && matchesCategory && matchesDepartment;
  });

  const hasMoreExams = !isStudent && safeExams.length > GUEST_EXAM_LIMIT;
  const displayExams = !isStudent ? filteredExams.slice(0, GUEST_EXAM_LIMIT) : filteredExams;

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Top Banner Ad */}
        <AdBanner position="top" className="mb-8" />

        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-black mb-3">Browse Exams</h1>
          <p className="text-lg text-gray-600">
            Explore our comprehensive exam library.
          </p>
        </div>

        {/* Search Bar */}
        <div className="mb-8 max-w-2xl mx-auto">
          <div className="relative">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
            <input
              type="text"
              placeholder="Search exams..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
               className="w-full pl-12 pr-4 py-4 border border-gray-300 rounded-xl focus:outline-none focus:ring-primary text-lg"
            />
          </div>
        </div>

        {/* Tabs for Category/Department */}
        <div className="flex items-center justify-center gap-4 mb-8">
          <button
            onClick={() => setActiveTab('categories')}
            className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${
              activeTab === 'categories'
                ? 'bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/30'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]'
            }`}
          >
            <BookOpen className="w-5 h-5 inline-block mr-2 -mt-0.5" />
            Categories
          </button>
          <button
            onClick={() => setActiveTab('departments')}
            className={`px-8 py-3 rounded-2xl font-bold text-lg transition-all ${
              activeTab === 'departments'
                ? 'bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/30'
                : 'bg-white text-gray-600 border border-gray-200 hover:border-[#594fb6] hover:text-[#594fb6]'
            }`}
          >
            <Building2 className="w-5 h-5 inline-block mr-2 -mt-0.5" />
            Departments
          </button>
        </div>

        {/* Content based on Active Tab */}
        {activeTab === 'categories' && (
          <div className="mb-8">
            <div className="flex flex-wrap gap-2 justify-center">
              {categories.map((category) => (
                <button
                  key={category.name}
                  onClick={() => {
                    setSelectedCategory(category.name);
                    setSelectedDepartment('All');
                  }}
                  className={`px-4 py-2 rounded-lg font-medium transition ${
                    selectedCategory === category.name
                      ? 'bg-primary text-white'
                      : 'bg-card-bg text-gray-700 border border-gray-300 hover:border-primary'
                  }`}
                >
                  {category.name} <span className="opacity-70 text-sm ml-1">({category.count})</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'departments' && departmentOptions.length > 0 && (
          <div className="mb-8 flex justify-center flex-wrap gap-2">
            {departmentOptions.map((dept) => (
              <button
                key={dept.name}
                onClick={() => {
                  setSelectedDepartment(dept.name);
                  setSelectedCategory('All');
                }}
                className={`px-4 py-2 rounded-lg font-medium transition ${
                  selectedDepartment === dept.name
                    ? 'bg-primary text-white'
                    : 'bg-card-bg text-gray-700 border border-gray-300 hover:border-primary'
                }`}
              >
                {dept.name === 'All' ? 'All Departments' : dept.name} <span className="opacity-70 text-sm ml-1">({dept.count})</span>
              </button>
            ))}
          </div>
        )}

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
          {/* Exam List */}
          <div className="lg:col-span-3">
            <div className="mb-4 flex items-center justify-between">
              <p className="text-gray-600">
                Showing <span className="font-semibold text-black">{displayExams.length}</span>
                {hasMoreExams && <span> of <span className="font-semibold text-black">{filteredExams.length}</span></span>} exams
              </p>
            </div>

            {isLoading ? (
              <div className="flex flex-col items-center justify-center py-20">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4"></div>
                <p className="text-xl text-gray-500 font-medium">Loading exams...</p>
              </div>
            ) : displayExams.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {displayExams.map((exam) => (
                  <div key={exam.id} className="bg-card-bg rounded-xl border border-gray-200 overflow-hidden hover:shadow-lg transition">
                    {/* Exam Header */}
                    <div className="p-6">
                      <div className="flex items-start justify-between mb-3">
                        <span className="px-3 py-1 bg-blue-100 text-primary text-xs font-semibold rounded-full">
                          {exam.category}
                        </span>
                        {exam.isPremium && (
                          <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-semibold rounded-full flex items-center gap-1">
                            <Lock className="w-3 h-3" />
                            Premium
                          </span>
                        )}
                      </div> 

                      <h3 className="text-xl font-bold text-black mb-2">{exam.name}</h3>
                      <p className="text-sm text-gray-600 mb-4 line-clamp-2">{exam.topic}</p>

                      {/* Exam Stats */}
                      <div className="flex items-center gap-4 text-sm text-gray-600 mb-4">
                        <div className="flex items-center gap-1">
                          <FileText className="w-4 h-4" />
                          <span>{exam.totalQuestions} questions</span>
                        </div> 
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          <span>{exam.duration} min</span>
                        </div> 
                      </div> 

                      {/* Action Buttons */}
                      <div className="flex gap-2">
                        <Link
                          href={`${basePath}/${exam.id}`}
                          className="flex-1 py-2 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold text-center transition"
                        >
                          Try For Free
                        </Link>
                        <Link
                          href={`${basePath}/${exam.id}`}
                          className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:border-primary hover:text-primary transition flex items-center justify-center"
                          title="View Details"
                        >
                          Details
                        </Link>
                      </div>
                    </div>

                    {!isStudent && (
                      <div className="px-6 pb-4">
                        <div className="bg-[#f4f3ff] border border-[#d8d5fb] rounded-lg p-3">
                          <p className="text-xs text-[#302773]">
                            Take exam for free, <Link href="/login" className="font-semibold hover:underline">Login</Link> or{' '}
                            <Link href="/register" className="font-semibold hover:underline">Sign up</Link> to save progress
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-card-bg rounded-xl border border-gray-200 p-12 text-center">
                <BookOpen className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-black mb-2">No exams found</h3>
                <p className="text-gray-600">Try adjusting your search or filter criteria</p>
              </div>
            )}

            {/* Guest limit notice */}
            {hasMoreExams && (
              <div className="mt-8 bg-gradient-to-br from-indigo-50 to-primary/10 rounded-xl p-8 text-center border border-primary/20">
                <Lock className="w-12 h-12 text-primary mx-auto mb-4" />
                <h3 className="text-2xl font-bold text-slate-900 mb-2">Access More Exams</h3>
                <p className="text-slate-600 mb-6 max-w-md mx-auto">
                  Create a free account to access all {filteredExams.length} exams and track your progress.
                </p>
                <div className="flex items-center justify-center gap-4">
                  <Link
                    href="/register"
                    className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition inline-flex items-center gap-2"
                  >
                    <UserPlus className="w-5 h-5" />
                    Sign Up Free
                  </Link>
                  <Link
                    href="/login"
                    className="px-6 py-3 bg-white text-primary border border-primary rounded-xl font-bold hover:bg-primary/5 transition inline-flex items-center gap-2"
                  >
                    <LogIn className="w-5 h-5" />
                    Login
                  </Link>
                </div>
              </div>
            )}


            {/* Call to Action */}
            {!isStudent && (
              <div className="mt-8 bg-linear-to-br from-blue-600 to-primary rounded-xl p-8 text-white text-center">
                <h2 className="text-2xl font-bold mb-3">Ready to Start Learning?</h2>
                <p className="text-blue-100 mb-6">
                  Join thousands of students preparing for exams with Ofijan
                </p>
                <Link
                  href="/register"
                  className="inline-block px-8 py-3 bg-card-bg text-primary rounded-lg font-bold hover:bg-primary/10 transition"
                >
                  Create Free Account
                </Link>
              </div>
            )}
          </div>

          {/* Right Sidebar - Ads & Info */}
          <div className="space-y-6">


            {/* Platform Features */}
            <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
              <h3 className="font-bold text-black mb-4">Why Choose Ofijan?</h3>
              <ul className="space-y-3 text-sm text-gray-700">
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Comprehensive exam preparation</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Multiple exam modes (Study, Test, Gaming)</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Track your progress</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Compete on leaderboards</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="text-primary">✓</span>
                  <span>Instant results & feedback</span>
                </li>
              </ul>
            </div>



            {/* Quick Stats */}
            <div className="bg-linear-to-br from-blue-50 to-primary/10 rounded-xl p-6 border border-primary/20">
              <h3 className="font-bold text-black mb-4">Platform Stats</h3>
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Total Exams</span>
                  <span className="text-xl font-bold text-primary">{exams.length}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-700">Categories</span>
                  <span className="text-xl font-bold text-primary">{Math.max(0, categories.length - 1)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}


