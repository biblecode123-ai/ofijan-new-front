"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Search, ArrowLeft, ArrowRight, FileText, GraduationCap, Briefcase, Building2, PenTool, Globe, X, Clock, BookOpen as StudyIcon, FileCheck as TestIcon, Gamepad2 as GameIcon } from 'lucide-react';
import Image from 'next/image';
import { mockExams } from '../../../app/data/mockData';
import StatsSection from '../components/StatsSection';
import { useAuth } from '@shared/contexts/AuthContext';

// Direct API fetch function for public endpoints
const fetchAPI = async (endpoint: string, options: RequestInit = {}) => {
  const BASE_URL = 'https://ofijan.barakaagroplc.com/api';
  const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    'Accept': 'application/json',
    ...(token && { 'Authorization': `Bearer ${token}` }),
    ...(options.headers || {})
  };

  try {
    const res = await fetch(`${BASE_URL}${endpoint}`, { ...options, headers });
    const data = await res.json();
    return { data, success: res.ok };
  } catch (err) {
    console.error(`API Error - ${endpoint}:`, err);
    return { data: null, success: false };
  }
};

interface Category {
  id?: string | number;
  name: string;
  description?: string;
  icon?: React.ReactNode;
  exam_count?: number;
  total_questions?: number;
  avg_duration?: number;
}


// Fallback categories with specified icons matching exam data
const FALLBACK_CATEGORIES: Category[] = [
  {
    name: 'Grade 6 Exams',
    description: 'Comprehensive exams for Grade 6 students covering Mathematics, English, and Science',
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 100,
    avg_duration: 48
  },
  {
    name: 'Grade 8 Exams',
    description: 'Advanced exams for Grade 8 students including English, Math, Physics, and Chemistry',
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 135,
    avg_duration: 70
  },
  {
    name: 'Grade 12 Exams',
    description: 'Final year exams for Grade 12 students covering Mathematics, Physics, Biology, and English Literature',
    icon: <GraduationCap className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 170,
    avg_duration: 97
  },
  {
    name: 'COC Exams',
    description: 'Certificate of Competency exams for professional certification at multiple levels',
    icon: <Building2 className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 130,
    avg_duration: 81
  },
  {
    name: 'Exit Exams',
    description: 'National exit exams including EUEE preparation for Mathematics, Natural Sciences, and Social Sciences',
    icon: <PenTool className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 200,
    avg_duration: 121
  },
  {
    name: 'Job Exams',
    description: 'Employment and job placement exams for Banking, Civil Service, IT, and Medical careers',
    icon: <Briefcase className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 170,
    avg_duration: 97
  },
  {
    name: 'GAT Exams',
    description: 'General Aptitude Test exams covering Quantitative, Verbal, and Analytical Reasoning',
    icon: <Globe className="w-10 h-10" />,
    exam_count: 4,
    total_questions: 155,
    avg_duration: 90
  },
];

interface Exam {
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
}

interface Testimonial {
  id: number;
  studentName: string;
  studentId: string;
  title: string;
  testimony: string;
  rating?: number;
  grade?: string;
  avatar?: string;
  status: 'pending' | 'published' | 'rejected';
  isPublished: boolean;
  createdAt: string;
  publishedAt?: string;
}

export default function Home() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [allExams, setAllExams] = useState<Exam[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [filteredExams, setFilteredExams] = useState<Exam[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [testimonialsLoading, setTestimonialsLoading] = useState(false);
  const [examError, setExamError] = useState<string | null>(null);
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [showModeModal, setShowModeModal] = useState(false);

  useEffect(() => {
    async function fetchData() {
      try {
        setLoading(true);
        
        // Fetch categories from API
        try {
          const catRes = await fetchAPI('/exam-categories');
          if (catRes.data && catRes.data.length > 0) {
            // Merge API categories with icons and enhanced data
            const mergedCategories = catRes.data.map((cat: {
              id?: string | number;
              name?: string;
              description?: string;
              exam_count?: number;
              total_questions?: number;
              avg_duration?: number;
              category_name?: string;
            }) => ({
              id: cat.id,
              name: cat.name || cat.category_name || 'Unknown Category',
              description: cat.description || `Explore ${cat.name || cat.category_name} exams and assessments`,
              exam_count: cat.exam_count || 0,
              total_questions: cat.total_questions || 0,
              avg_duration: cat.avg_duration || 0,
              icon: getCategoryIcon(cat.name || cat.category_name || 'Unknown')
            }));
            setCategories(mergedCategories);
          } else {
            setCategories([]);
          }
        } catch (error) {
          console.error('Error fetching categories:', error);
          setCategories([]);
        }
        
        // Fetch all exams using documented endpoints
        try {
          let examsData = [];
          try {
            // Try public exams endpoint first (as documented)
            const publicExamsRes = await fetchAPI('/exams/public');
            if (publicExamsRes.data && publicExamsRes.data.length > 0) {
              examsData = publicExamsRes.data;
            } else {
              // Fallback to general exams endpoint
              const examsRes = await fetchAPI('/exams');
              if (examsRes.data && examsRes.data.length > 0) {
                examsData = examsRes.data;
              }
            }
          } catch {
            // Final fallback to general exams endpoint
            const examsRes = await fetchAPI('/exams');
            if (examsRes.data && examsRes.data.length > 0) {
              examsData = examsRes.data;
            }
          }
          
          if (examsData.length > 0) {
            // Map the API response to our Exam interface with proper workflow states
            const mappedExams = examsData.map((exam: {
              id?: string | number;
              name?: string;
              exam_title?: string;
              title?: string;
              category?: string;
              category_name?: string;
              topic?: string;
              exam_type?: string;
              totalQuestions?: number;
              question_count?: number;
              duration?: number;
              total_time?: number;
              hasGamingMode?: boolean;
              has_gaming_mode?: boolean;
              isPremium?: boolean;
              is_premium?: boolean;
            }) => ({
              id: String(exam.id),
              name: exam.name || exam.exam_title || exam.title || `Exam #${exam.id}`,
              category: exam.category || exam.category_name || exam.exam_type || 'Uncategorized',
              topic: exam.topic || exam.exam_type || 'General',
              totalQuestions: exam.totalQuestions || exam.question_count || 10,
              duration: exam.duration || exam.total_time || 60,
              hasGamingMode: exam.hasGamingMode !== false && exam.has_gaming_mode !== false,
              isPremium: exam.isPremium === true || exam.is_premium === true,
            }));
            setAllExams(mappedExams);
            setFilteredExams(mappedExams);
          } else {
            // Use mock data as fallback
            setAllExams(mockExams);
            setFilteredExams(mockExams);
          }
        } catch (error) {
          console.error('Error fetching exams:', error);
          // Use mock data as fallback
          setAllExams(mockExams);
          setFilteredExams(mockExams);
        }
        
        // Fetch testimonials
        setTestimonialsLoading(true);
        try {
          const testimonialsRes = await fetchAPI('/testimonials/published');
          
          if (testimonialsRes && testimonialsRes.data && testimonialsRes.data.length > 0) {
            // Map API response to our Testimonial interface
            const mappedTestimonials = testimonialsRes.data.slice(0, 3).map((item: {
              id?: number;
              studentName?: string;
              student_name?: string;
              name?: string;
              studentId?: string;
              student_id?: string;
              title?: string;
              testimony?: string;
              testimonial?: string;
              content?: string;
              message?: string;
              rating?: number;
              grade?: string;
              student_grade?: string;
              avatar?: string;
              photo?: string;
              image?: string;
              status?: string;
              isPublished?: boolean;
              createdAt?: string;
              created_at?: string;
              created?: string;
              publishedAt?: string;
              published_at?: string;
            }) => ({
              id: item.id,
              studentName: item.studentName || item.student_name || item.name || 'Anonymous Student',
              studentId: item.studentId || item.student_id || '',
              title: item.title || 'Happy Student',
              testimony: item.testimony || item.testimonial || item.content || item.message || 'Great experience!',
              rating: item.rating || 5,
              grade: item.grade || item.student_grade || 'Student',
              avatar: item.avatar || item.photo || item.image,
              status: item.status || 'published',
              isPublished: item.isPublished !== false,
              createdAt: item.createdAt || item.created_at || item.created || new Date().toISOString(),
              publishedAt: item.publishedAt || item.published_at
            }));
            setTestimonials(mappedTestimonials);
          } else {
            // Set fallback testimonials if API returns empty
            setTestimonials([
              {
                id: 1,
                studentName: 'Abebe Kebede',
                studentId: 'STU001',
                title: 'Grade 12 Student',
                testimony: 'Ofijan helped me improve my math scores from 65% to 92%! The gaming mode made studying fun and the explanations were so clear.',
                rating: 5,
                grade: 'Grade 12',
                status: 'published' as const,
                isPublished: true,
                createdAt: new Date().toISOString()
              },
              {
                id: 2,
                studentName: 'Sara Tesfaye',
                studentId: 'STU002',
                title: 'Grade 8 Student',
                testimony: 'The daily quizzes kept me consistent and the progress tracking helped me see my improvement week by week. Best study app ever!',
                rating: 5,
                grade: 'Grade 8',
                status: 'published' as const,
                isPublished: true,
                createdAt: new Date().toISOString()
              },
              {
                id: 3,
                studentName: 'Mekdes Bekele',
                studentId: 'STU003',
                title: 'Grade 6 Student',
                testimony: 'I was nervous about exams but Ofijan made it so easy. The practice questions were exactly like the real exam!',
                rating: 5,
                grade: 'Grade 6',
                status: 'published' as const,
                isPublished: true,
                createdAt: new Date().toISOString()
              }
            ]);
          }
        } catch (error) {
          console.error('Error fetching testimonials:', error);
          // Set fallback testimonials if all API attempts fail
          setTestimonials([
            {
              id: 1,
              studentName: 'Abebe Kebede',
              studentId: 'STU001',
              title: 'Grade 12 Student',
              testimony: 'Ofijan helped me improve my math scores from 65% to 92%! The gaming mode made studying fun and the explanations were so clear.',
              rating: 5,
              grade: 'Grade 12',
              status: 'published' as const,
              isPublished: true,
              createdAt: new Date().toISOString()
            },
            {
              id: 2,
              studentName: 'Sara Tesfaye',
              studentId: 'STU002',
              title: 'Grade 8 Student',
              testimony: 'The daily quizzes kept me consistent and the progress tracking helped me see my improvement week by week. Best study app ever!',
              rating: 5,
              grade: 'Grade 8',
              status: 'published' as const,
              isPublished: true,
              createdAt: new Date().toISOString()
            },
            {
              id: 3,
              studentName: 'Mekdes Bekele',
              studentId: 'STU003',
              title: 'Grade 6 Student',
              testimony: 'I was nervous about exams but Ofijan made it so easy. The practice questions were exactly like the real exam!',
              rating: 5,
              grade: 'Grade 6',
              status: 'published' as const,
              isPublished: true,
              createdAt: new Date().toISOString()
            }
          ]);
        } finally {
          setTestimonialsLoading(false);
        }
      } catch(e) {
        console.error("Error fetching landing data", e);
        // Fallback to predefined categories on error
        setCategories(FALLBACK_CATEGORIES);
      } finally {
        setLoading(false);
      }
    }
    fetchData();
  }, []);

  // Helper function to get icon for category
  function getCategoryIcon(categoryName: string) {
    const lowerName = categoryName.toLowerCase();
    if (lowerName.includes('grade 6')) return <GraduationCap className="w-10 h-10" />;
    if (lowerName.includes('grade 8')) return <GraduationCap className="w-10 h-10" />;
    if (lowerName.includes('grade 12')) return <GraduationCap className="w-10 h-10" />;
    if (lowerName.includes('coc')) return <Building2 className="w-10 h-10" />;
    if (lowerName.includes('exit')) return <PenTool className="w-10 h-10" />;
    if (lowerName.includes('job')) return <Briefcase className="w-10 h-10" />;
    if (lowerName.includes('gat')) return <Globe className="w-10 h-10" />;
    return <BookOpen className="w-10 h-10" />;
  }

  // Category Card Component
  const CategoryCard = ({ category }: { category: Category }) => (
    <div
      onClick={() => handleCategoryClick(category.name)}
      className="group bg-white rounded-2xl p-8 shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-200 hover:border-[#594fb6] hover:scale-105 duration-300"
    >
      <div className="w-12 h-12 sm:w-14 sm:h-14 lg:w-16 lg:h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-xl sm:rounded-2xl flex items-center justify-center mb-4 sm:mb-6 group-hover:scale-110 transition-transform">
        {category.icon && (
          <div className="w-6 h-6 sm:w-7 sm:h-7 lg:w-8 lg:h-8 text-[#594fb6] flex items-center justify-center">
            {React.isValidElement(category.icon) ? category.icon : null}
          </div>
        )}
      </div>
      
      <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-gray-900 mb-2 sm:mb-3 group-hover:text-[#594fb6] transition-colors">
        {category.name}
      </h3>
      
      <p className="text-gray-600 text-sm sm:text-base mb-4 sm:mb-6 leading-relaxed line-clamp-3">
        {category.description}
      </p>
      
      <div className="flex items-center justify-between">
        <span className="text-xs sm:text-sm text-gray-500">
          {category.avg_duration ? `Avg: ${category.avg_duration} min` : 'Various durations'}
        </span>
        <div className="flex items-center gap-1 text-primary group-hover:translate-x-2 transition-transform">
          <span className="text-xs sm:text-sm font-medium">Explore</span>
          <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 rotate-180" />
        </div>
      </div>
    </div>
  );

  useEffect(() => {
    if (selectedCategory) {
      const filtered = allExams.filter(exam => 
        exam.category.toLowerCase() === selectedCategory.toLowerCase()
      );
      
      // Apply search filter if exists
      const finalFiltered = searchTerm 
        ? filtered.filter(exam => 
            exam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            exam.topic.toLowerCase().includes(searchTerm.toLowerCase())
          )
        : filtered;
      
      setFilteredExams(finalFiltered);
    } else {
      const finalFiltered = searchTerm 
        ? allExams.filter(exam => 
            exam.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
            exam.topic.toLowerCase().includes(searchTerm.toLowerCase()) ||
            exam.category.toLowerCase().includes(searchTerm.toLowerCase())
          )
        : allExams;
      
      setFilteredExams(finalFiltered);
    }
  }, [selectedCategory, searchTerm, allExams]);

  const handleCategoryClick = (categoryName: string) => {
    const slug = categoryName.toLowerCase().replace(/\s+/g, '-').replace(/exams?$/, '').replace(/-$/, '');
    
    // Special cases for slugs
    let path = `/${slug}`;
    if (slug === 'grade-6') path = '/grade-6';
    if (slug === 'grade-8') path = '/grade-8';
    if (slug === 'grade-12') path = '/grade-12';
    if (slug === 'coc') path = '/coc';
    if (slug === 'exit') path = '/exit-exams';
    if (slug === 'job') path = '/job-exams';
    if (slug === 'gat') path = '/gat';
    
    window.location.href = path;
  };

  const handleBackToCategories = () => {
    setSelectedCategory(null);
    setSearchTerm('');
    setExamError(null);
    // Reset to all exams
    setFilteredExams(allExams);
  };

  const handleExamClick = (exam: Exam) => {
    setSelectedExam(exam);
    setShowModeModal(true);
  };

  const handleModeSelect = (mode: 'study' | 'test' | 'game') => {
    if (selectedExam) {
      // Navigate to exam page with selected mode
      window.location.href = `/exam/${selectedExam.id}?mode=${mode}`;
    }
  };

  const isUserPremium = () => {
    // Check if user is premium (you can implement this based on your auth system)
    const user = typeof window !== 'undefined' ? localStorage.getItem('user') : null;
    if (user) {
      const userData = JSON.parse(user);
      return userData.is_premium || false;
    }
    return false;
  };


  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-[#594fb6] to-[#4a409d]">
        <div className="text-white text-center">
          <div className="w-16 h-16 border-4 border-white/30 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-lg">Loading amazing content...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        {loading ? (
          <div className="flex items-center justify-center min-h-[60vh] sm:min-h-[70vh]">
            <div className="text-center px-4">
              <div className="w-12 h-12 sm:w-16 sm:h-16 border-4 border-[#594fb6]/30 border-t-[#594fb6] rounded-full animate-spin mx-auto mb-4 sm:mb-6"></div>
              <p className="text-gray-600 text-base sm:text-lg md:text-xl">Loading exam categories...</p>
            </div>
          </div>
        ) : !selectedCategory ? (
          // Categories View
          <div>
            <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
              <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold text-gray-900 mb-4 sm:mb-6">
                Choose Your Exam Category
              </h1>
              <p className="text-sm sm:text-base md:text-lg lg:text-xl text-gray-600 max-w-2xl sm:max-w-3xl lg:max-w-4xl mx-auto leading-relaxed px-4">
                Select a category to explore available exams and start your preparation journey with confidence
              </p>
            </div>

            <StatsSection />

            <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 md:gap-8 lg:gap-10 mb-12 sm:mb-16 md:mb-20">
              {categories.map((category) => (
                <CategoryCard key={category.id || category.name} category={category} />
              ))}
            </div>

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-20">
              <Link href="/exams" className="bg-gradient-to-br from-blue-600 to-blue-700 p-8 rounded-3xl text-white hover:shadow-xl transition-all group overflow-hidden relative">
                <div className="relative z-10">
                  <StudyIcon className="w-12 h-12 mb-4 opacity-80 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">Practice Now</h3>
                  <p className="text-blue-100 mb-4">Access thousands of questions across all categories.</p>
                  <span className="inline-flex items-center gap-2 font-semibold">Start Learning <ArrowRight className="w-4 h-4" /></span>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-125 transition-transform duration-500">
                  <StudyIcon className="w-32 h-32" />
                </div>
              </Link>
              <Link href="/scholarships" className="bg-gradient-to-br from-green-600 to-green-700 p-8 rounded-3xl text-white hover:shadow-xl transition-all group overflow-hidden relative">
                <div className="relative z-10">
                  <GraduationCap className="w-12 h-12 mb-4 opacity-80 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">Scholarships</h3>
                  <p className="text-green-100 mb-4">Find the latest opportunities for your higher education.</p>
                  <span className="inline-flex items-center gap-2 font-semibold">Explore Now <ArrowRight className="w-4 h-4" /></span>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-125 transition-transform duration-500">
                  <GraduationCap className="w-32 h-32" />
                </div>
              </Link>
              <Link href="/blog" className="bg-gradient-to-br from-purple-600 to-purple-700 p-8 rounded-3xl text-white hover:shadow-xl transition-all group overflow-hidden relative">
                <div className="relative z-10">
                  <FileText className="w-12 h-12 mb-4 opacity-80 group-hover:scale-110 transition-transform" />
                  <h3 className="text-2xl font-bold mb-2">Study Blog</h3>
                  <p className="text-purple-100 mb-4">Read expert tips and success stories from top students.</p>
                  <span className="inline-flex items-center gap-2 font-semibold">Read Articles <ArrowRight className="w-4 h-4" /></span>
                </div>
                <div className="absolute -right-4 -bottom-4 opacity-10 group-hover:scale-125 transition-transform duration-500">
                  <FileText className="w-32 h-32" />
                </div>
              </Link>
            </div>

            {/* Featured Exams */}
            <div className="mb-20">
              <div className="flex items-center justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Featured Exams</h2>
                  <p className="text-gray-600 mt-1">Most attempted and recommended for your level</p>
                </div>
                <Link href="/exams" className="text-[#594fb6] font-bold hover:underline">View All Exams</Link>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                {allExams.slice(0, 4).map((exam) => (
                  <div
                    key={exam.id}
                    onClick={() => handleExamClick(exam)}
                    className="bg-white rounded-2xl p-6 shadow-sm hover:shadow-md transition-all cursor-pointer border border-gray-100 hover:border-[#594fb6] group"
                  >
                    <div className="w-12 h-12 bg-[#594fb6]/5 rounded-xl flex items-center justify-center mb-4 text-[#594fb6] group-hover:bg-[#594fb6] group-hover:text-white transition-colors">
                      <TestIcon className="w-6 h-6" />
                    </div>
                    <h3 className="text-lg font-bold text-gray-900 mb-2 line-clamp-1">{exam.name}</h3>
                    <div className="flex items-center gap-2 text-sm text-gray-500 mb-4">
                      <span>{exam.category}</span>
                      <span>•</span>
                      <span>{exam.totalQuestions} Questions</span>
                    </div>
                    <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                      <span className="text-[#594fb6] font-bold text-sm">Practice Now</span>
                      <ArrowRight className="w-4 h-4 text-[#594fb6] group-hover:translate-x-1 transition-transform" />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Scholarships Preview */}
            <div className="mb-20">
              <div className="flex items-center justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Latest Scholarships</h2>
                  <p className="text-gray-600 mt-1">Don&apos;t miss out on these opportunities</p>
                </div>
                <Link href="/scholarships" className="text-[#594fb6] font-bold hover:underline">View All Scholarships</Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-2xl overflow-hidden border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="h-48 bg-gray-100 relative overflow-hidden">
                       <div className="absolute inset-0 bg-gradient-to-t from-black/60 to-transparent z-10"></div>
                       <div className="absolute bottom-4 left-4 z-20 text-white">
                         <span className="text-xs font-bold bg-[#594fb6] px-2 py-1 rounded mb-2 inline-block">International</span>
                         <h4 className="font-bold">Global Excellence Scholarship {i}</h4>
                       </div>
                    </div>
                    <div className="p-6">
                      <p className="text-gray-600 text-sm mb-4 line-clamp-2">Full tuition coverage for undergraduate students in participating universities worldwide.</p>
                      <div className="flex items-center justify-between text-xs text-gray-500">
                        <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Deadline: July 2026</span>
                        <Link href="/scholarships" className="text-[#594fb6] font-bold">Apply Now</Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Blog Preview */}
            <div className="mb-20">
              <div className="flex items-center justify-between mb-10">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900">Study Tips & News</h2>
                  <p className="text-gray-600 mt-1">Insights to help you succeed in your exams</p>
                </div>
                <Link href="/blog" className="text-[#594fb6] font-bold hover:underline">Read Our Blog</Link>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                 <div className="flex gap-6 items-center p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-100 rounded-xl flex-shrink-0"></div>
                    <div>
                      <h4 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">How to Master Time Management During Exams</h4>
                      <p className="text-gray-500 text-sm line-clamp-2 mb-4">Discover the top 5 strategies used by successful students to handle tight exam schedules.</p>
                      <Link href="/blog" className="text-[#594fb6] text-sm font-bold flex items-center gap-2">Read More <ArrowRight className="w-4 h-4" /></Link>
                    </div>
                 </div>
                 <div className="flex gap-6 items-center p-6 bg-white rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-all group">
                    <div className="w-24 h-24 sm:w-32 sm:h-32 bg-gray-100 rounded-xl flex-shrink-0"></div>
                    <div>
                      <h4 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">Understanding New 2026 Exit Exam Pattern</h4>
                      <p className="text-gray-500 text-sm line-clamp-2 mb-4">Everything you need to know about the upcoming changes to the national exit examination system.</p>
                      <Link href="/blog" className="text-[#594fb6] text-sm font-bold flex items-center gap-2">Read More <ArrowRight className="w-4 h-4" /></Link>
                    </div>
                 </div>
              </div>
            </div>

            {/* Student Testimonials */}
            <div className="bg-gradient-to-r from-[#594fb6]/10 to-[#594fb6]/5 rounded-3xl p-8 border border-[#594fb6]/20">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-bold text-gray-900 mb-4">
                  What Our Students Say
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto">
                  Join thousands of students who have improved their grades and confidence with our platform
                </p>
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 sm:gap-6">
                {testimonialsLoading ? (
                  // Loading skeleton
                  [1,2,3].map((i) => (
                    <div key={i} className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
                      <div className="animate-pulse">
                        <div className="flex items-center mb-4">
                          <div className="w-10 h-10 sm:w-12 sm:h-12 bg-gray-200 rounded-full mr-3"></div>
                          <div className="flex-1">
                            <div className="h-3 sm:h-4 bg-gray-200 rounded mb-2"></div>
                            <div className="h-2 sm:h-3 bg-gray-200 rounded w-16 sm:w-20"></div>
                          </div>
                        </div>
                        <div className="h-2 sm:h-3 bg-gray-200 rounded mb-3 w-20 sm:w-24"></div>
                        <div className="space-y-1 sm:space-y-2">
                          <div className="h-2 sm:h-3 bg-gray-200 rounded"></div>
                          <div className="h-2 sm:h-3 bg-gray-200 rounded w-3/4 sm:w-4/5"></div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  testimonials.map((testimonial) => (
                    <div key={testimonial.id} className="bg-white rounded-xl p-4 sm:p-6 shadow-sm">
                      <div className="flex items-center mb-3 sm:mb-4">
                        {testimonial.avatar ? (
                          <Image 
                            src={testimonial.avatar} 
                            alt={testimonial.studentName}
                            width={48}
                            height={48}
                            className="w-10 h-10 sm:w-12 sm:h-12 rounded-full mr-2 sm:mr-3 object-cover"
                          />
                        ) : (
                          <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center text-white font-bold text-sm sm:text-lg mr-2 sm:mr-3 ${
                            testimonial.studentName.startsWith('A') ? 'bg-gradient-to-br from-blue-500 to-blue-600' :
                            testimonial.studentName.startsWith('S') ? 'bg-gradient-to-br from-green-500 to-green-600' :
                            'bg-gradient-to-br from-purple-500 to-purple-600'
                          }`}>
                            {testimonial.studentName.charAt(0)}
                          </div>
                        )}
                        <div className="min-w-0 flex-1">
                          <h4 className="font-semibold text-gray-900 text-sm sm:text-base truncate">{testimonial.studentName}</h4>
                          <p className="text-xs sm:text-sm text-gray-500 truncate">{testimonial.grade || testimonial.title}</p>
                        </div>
                      </div>
                      <div className="flex mb-2 sm:mb-3">
                        {[1,2,3,4,5].map((star) => (
                          <span 
                            key={star} 
                            className={`text-sm sm:text-lg ${
                              star <= (testimonial.rating || 5) ? 'text-yellow-400' : 'text-gray-300'
                            }`}
                          >
                            ★
                          </span>
                        ))}
                      </div>
                      <p className="text-gray-600 italic text-sm sm:text-base leading-relaxed">
                        &ldquo;{testimonial.testimony}&rdquo;
                      </p>
                    </div>
                  ))
                )}
              </div>
              
              <div className="text-center mt-8">
                <div className="inline-flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <span className="text-yellow-400">★★★★★</span>
                    <span>4.9/5 Rating</span>
                  </span>
                  <span>•</span>
                  <span>10,000+ Students</span>
                  <span>•</span>
                  <span>95% Success Rate</span>
                </div>
              </div>
            </div>
          </div>
        ) : (
          // Exams View
          <div>
            <div className="mb-8">
              <button
                onClick={handleBackToCategories}
                className="flex items-center gap-2 text-gray-600 hover:text-primary mb-6 transition-colors"
              >
                <ArrowLeft className="w-5 h-5" />
                Back to Categories
              </button>
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-3xl font-bold text-gray-900 mb-2">
                    {selectedCategory} Exams
                  </h2>
                  <p className="text-gray-600 text-lg">
                    {filteredExams.length} exam{filteredExams.length !== 1 ? 's' : ''} available
                  </p>
                </div>
                <div className="flex items-center gap-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                    <input
                      type="text"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      placeholder="Search exams..."
                      className="pl-10 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent w-64"
                    />
                  </div>
                </div>
              </div>
            </div>

            {examError && (
              <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 flex items-center gap-2">
                <span className="text-red-500">⚠</span>
                {examError}
              </div>
            )}

            {loading ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                {[1,2,3,4,5,6].map((i) => (
                  <div key={i} className="bg-white rounded-xl p-6 shadow-lg animate-pulse">
                    <div className="space-y-4">
                      <div className="h-6 bg-gray-200 rounded w-3/4"></div>
                      <div className="h-4 bg-gray-200 rounded w-1/2"></div>
                      <div className="h-4 bg-gray-200 rounded w-full"></div>
                      <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                      <div className="flex justify-between">
                        <div className="h-8 bg-gray-200 rounded w-20"></div>
                        <div className="h-8 bg-gray-200 rounded w-24"></div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : filteredExams.length === 0 ? (
              <div className="text-center py-16">
                <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-6">
                  <FileText className="w-10 h-10 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-3">
                  No exams found
                </h3>
                <p className="text-gray-600 text-lg">
                  {searchTerm ? 'Try adjusting your search terms' : 'No exams available in this category yet'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6 md:gap-8">
                {filteredExams.map((exam) => (
                  <div
                    key={exam.id}
                    onClick={() => handleExamClick(exam)}
                    className="bg-white rounded-xl p-4 sm:p-6 shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-200 hover:border-primary hover:scale-[1.02] sm:hover:scale-105 duration-300"
                  >
                    <div className="flex items-start justify-between mb-3 sm:mb-4">
                      <div className="flex-1 min-w-0">
                        <h3 className="text-lg sm:text-xl font-bold text-gray-900 mb-1 sm:mb-2 group-hover:text-primary transition-colors line-clamp-2">
                          {exam.name}
                        </h3>
                        <p className="text-gray-600 text-xs sm:text-sm mb-2 sm:mb-3 line-clamp-2">
                          {exam.topic}
                        </p>
                        <div className="flex flex-wrap items-center gap-1 sm:gap-2 mb-2 sm:mb-4">
                          <span className="px-2 sm:px-3 py-1 bg-primary/10 text-primary rounded-full text-xs font-medium">
                            {exam.category}
                          </span>
                          {exam.isPremium && (
                            <span className="px-2 sm:px-3 py-1 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white rounded-full text-xs font-medium">
                              Premium
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="text-right flex-shrink-0 ml-2 sm:ml-4">
                        <div className="text-xl sm:text-2xl font-bold text-primary mb-1">
                          {exam.totalQuestions}
                        </div>
                        <div className="text-xs text-gray-500">Questions</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between mb-3 sm:mb-4">
                      <div className="flex flex-wrap items-center gap-2 sm:gap-4 text-xs sm:text-sm text-gray-500">
                        <div className="flex items-center gap-1">
                          <BookOpen className="w-3 h-3 sm:w-4 sm:h-4" />
                          <span>{exam.duration} min</span>
                        </div>
                        {exam.hasGamingMode && (
                          <div className="flex items-center gap-1">
                            <GameIcon className="w-3 h-3 sm:w-4 sm:h-4" />
                            <span className="hidden sm:inline">Game Mode</span>
                            <span className="sm:hidden">Game</span>
                          </div>
                        )}
                      </div>
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <span className="text-xs sm:text-sm text-gray-400">
                        <span className="hidden sm:inline">Click to start exam</span>
                        <span className="sm:hidden">Tap to start</span>
                      </span>
                      <div className="flex items-center gap-1 text-primary group-hover:translate-x-2 transition-transform">
                        <span className="text-xs sm:text-sm font-medium">Start</span>
                        <ArrowLeft className="w-3 h-3 sm:w-4 sm:h-4 rotate-180" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Exam Mode Selection Modal */}
      {showModeModal && selectedExam && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-3 sm:p-4">
          <div className="bg-white rounded-2xl p-4 sm:p-6 lg:p-8 max-w-4xl w-full max-h-[85vh] sm:max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-4 sm:mb-6">
              <div className="min-w-0 flex-1">
                <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-1 sm:mb-2">
                  Select Exam Mode
                </h2>
                <p className="text-sm sm:text-base text-gray-600 truncate">
                  {selectedExam.name} - {selectedExam.topic}
                </p>
              </div>
              <button
                onClick={() => setShowModeModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-4 sm:mb-6">
              {/* Study Mode */}
              <button
                onClick={() => handleModeSelect('study')}
                className="group p-4 sm:p-6 border-2 border-gray-200 rounded-xl hover:border-primary hover:bg-primary/5 transition-all text-left"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-blue-100 rounded-lg flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-blue-200 transition-colors">
                  <StudyIcon className="w-5 h-5 sm:w-6 sm:h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1 sm:mb-2 text-sm sm:text-base">Study Mode</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Learn at your own pace with detailed explanations and instant feedback.
                </p>
              </button>

              {/* Test Mode */}
              <button
                onClick={() => handleModeSelect('test')}
                className="group p-4 sm:p-6 border-2 border-gray-200 rounded-xl hover:border-primary hover:bg-primary/5 transition-all text-left"
              >
                <div className="w-10 h-10 sm:w-12 sm:h-12 bg-green-100 rounded-lg flex items-center justify-center mb-3 sm:mb-4 group-hover:bg-green-200 transition-colors">
                  <TestIcon className="w-5 h-5 sm:w-6 sm:h-6 text-green-600" />
                </div>
                <h3 className="font-semibold text-gray-900 mb-1 sm:mb-2 text-sm sm:text-base">Test Mode</h3>
                <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                  Take the exam under timed conditions with real exam experience.
                </p>
              </button>

              {/* Game Mode */}
              {selectedExam.hasGamingMode && (
                <button
                  onClick={() => handleModeSelect('game')}
                  className={`group p-4 sm:p-6 border-2 rounded-xl hover:border-primary hover:bg-primary/5 transition-all text-left ${
                    isUserPremium() 
                      ? 'border-gray-200' 
                      : 'border-gray-200 opacity-50 cursor-not-allowed'
                  }`}
                  disabled={!isUserPremium()}
                >
                  <div className={`w-10 h-10 sm:w-12 sm:h-12 rounded-lg flex items-center justify-center mb-3 sm:mb-4 transition-colors ${
                    isUserPremium()
                      ? 'bg-purple-100 group-hover:bg-purple-200'
                      : 'bg-gray-100'
                  }`}>
                    <GameIcon className={`w-5 h-5 sm:w-6 sm:h-6 ${
                      isUserPremium() ? 'text-purple-600' : 'text-gray-400'
                    }`} />
                  </div>
                  <h3 className="font-semibold text-gray-900 mb-1 sm:mb-2 text-sm sm:text-base">Game Mode</h3>
                  <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">
                    Gamified learning experience with points and achievements.
                  </p>
                  {!isUserPremium() && (
                    <p className="text-xs text-amber-600 font-medium mt-1 sm:mt-2">
                      Premium Only
                    </p>
                  )}
                </button>
              )}
            </div>

            <div className="bg-gray-50 rounded-xl p-3 sm:p-4">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 sm:gap-4 text-xs sm:text-sm">
                <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-4">
                  <span className="text-gray-600">
                    <strong>{selectedExam.totalQuestions}</strong> questions
                  </span>
                  <span className="text-gray-600">
                    <strong>{selectedExam.duration}</strong> minutes
                  </span>
                </div>
                {isUserPremium() ? (
                  <span className="px-2 py-1 bg-gradient-to-r from-yellow-400 to-yellow-500 text-white rounded-full text-xs font-medium">
                    Premium User
                  </span>
                ) : (
                  <Link 
                    href="/register" 
                    className="text-primary hover:text-primary-dark font-medium transition-colors text-xs sm:text-sm"
                  >
                    Upgrade to Premium →
                  </Link>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Footer CTA */}
      {!selectedCategory && (
        <footer className="mt-20 bg-gradient-to-r from-primary to-primary-dark text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h3 className="text-3xl font-bold mb-4">Ready to Start Learning?</h3>
            <p className="text-xl text-white/80 mb-8 max-w-2xl mx-auto">
              Join thousands of students who are already improving their grades with our interactive platform
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/register"
                className="px-8 py-4 bg-white text-primary rounded-lg font-semibold hover:bg-gray-100 transition-colors"
              >
                Sign Up Free
              </Link>
              <Link
                href="/login"
                className="px-8 py-4 bg-white/20 backdrop-blur-sm hover:bg-white/30 border border-white/30 text-white rounded-lg font-semibold transition-colors"
              >
                Log In
              </Link>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}

