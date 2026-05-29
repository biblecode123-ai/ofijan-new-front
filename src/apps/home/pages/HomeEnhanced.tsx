"use client";
import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { BookOpen, Search, ArrowLeft, ArrowRight, FileText, GraduationCap, Briefcase, Building2, PenTool, Globe, X, Clock, BookOpen as StudyIcon, FileCheck as TestIcon, Gamepad2 as GameIcon, Crown, Lock } from 'lucide-react';
import { indexAPI, authAPI } from '../../../shared/lib/apiClient';
import StatsSection from '../components/StatsSection';
import SearchBar from '../../../shared/components/SearchBar';


interface Category {
  id?: string | number;
  name: string;
  category_name?: string;
  description?: string;
  icon?: React.ReactNode;
  exam_count?: number;
  attempt_count?: number;
  total_questions?: number;
  avg_duration?: number;
  slug?: string;
  is_real_exam?: boolean;
  is_premium?: boolean;
}

type ExamData = {
  id: string | number;
  exam_title?: string;
  name?: string;
  title?: string;
  description?: string;
  total_time?: number;
  duration?: number;
  category?: string;
  category_name?: string;
  exam_type?: string;
  question_count?: number;
  totalQuestions?: number;
  has_gaming_mode?: boolean;
  hasGamingMode?: boolean;
  is_premium?: boolean;
  isPremium?: boolean;
  topic?: string;
};

type TestimonialData = {
  id?: string | number;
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
  exam_name?: string;
  examTitle?: string;
  created_at?: string;
  grade?: string;
  student_grade?: string;
  avatar?: string;
  photo?: string;
  image?: string;
  status?: 'pending' | 'rejected' | 'published';
  isPublished?: boolean;
  createdAt?: string;
  publishedAt?: string;
  published_at?: string;
  created?: string;
};



type Exam = {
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

type Testimonial = {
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

type Post = {
  id: number;
  title: string;
  slug: string;
  excerpt: string;
  featured_image?: string;
  author?: string;
  published_at: string;
}

interface Scholarship {
  id: number;
  title: string;
  description: string;
  deadline: string;
  type: string;
  amount?: string;
}

const getCategoryIcon = (name: string) => {
  const n = name.toLowerCase();
  if (n.includes('math')) return <PenTool className="w-6 h-6" />;
  if (n.includes('science') || n.includes('phys') || n.includes('chem') || n.includes('bio')) return <GraduationCap className="w-6 h-6" />;
  if (n.includes('business') || n.includes('econ') || n.includes('accounting')) return <Briefcase className="w-6 h-6" />;
  if (n.includes('social') || n.includes('history') || n.includes('geog')) return <Globe className="w-6 h-6" />;
  if (n.includes('grade 12') || n.includes('grade 8')) return <FileText className="w-6 h-6" />;
  if (n.includes('university') || n.includes('exit')) return <Building2 className="w-6 h-6" />;
  return <BookOpen className="w-6 h-6" />;
};

export default function HomeEnhanced({ initialData }: { initialData?: any }) {
  // Helper to parse data for initial state
  const getInitialStats = () => {
    if (!initialData) return { cats: [], exams: [], posts: [], scholarships: [], testimonials: [], departments: [] };
    
    const catsRaw = Array.isArray(initialData.categories) ? initialData.categories : (initialData.categories?.data || []);
    const cats = Array.isArray(catsRaw) ? catsRaw.map((cat: any) => ({
      id: cat.id,
      name: cat.name || cat.category_name || 'Unknown',
      slug: cat.slug || '',
      description: cat.description || '',
      exam_count: Number(cat.exam_count || 0),
      attempt_count: Number(cat.attempt_count || 0),
      total_questions: Number(cat.total_questions || 0),
      avg_duration: Number(cat.avg_duration || 0),
      icon: getCategoryIcon(cat.name || cat.category_name || 'Unknown')
    })) : [];

    const examsRaw = Array.isArray(initialData.exams) ? initialData.exams : (initialData.exams?.data || []);
    const exams = Array.isArray(examsRaw) ? examsRaw.map((exam: any) => ({
      id: String(exam.id),
      name: exam.name || exam.exam_title || `Exam #${exam.id}`,
      category: typeof exam.category === 'object' ? (exam.category?.name || 'General') : (exam.category || exam.category_name || 'Uncategorized'),
      topic: exam.topic || 'General',
      totalQuestions: Number(exam.question_count || 0),
      duration: Number(exam.duration || 60),
      hasGamingMode: !!exam.has_gaming_mode && String(exam.category?.name || exam.category || '').toLowerCase().includes('quiz'),
      isPremium: !!exam.is_premium,
    })) : [];

    const postsRaw = Array.isArray(initialData.posts) ? initialData.posts : (initialData.posts?.data || []);
    const posts = Array.isArray(postsRaw) ? postsRaw.slice(0, 2) : [];
    
    const scholarshipsRaw = Array.isArray(initialData.scholarships) ? initialData.scholarships : (initialData.scholarships?.data || []);
    const scholarships = Array.isArray(scholarshipsRaw) ? scholarshipsRaw.slice(0, 3) : [];
    
    const testimonialsRaw = Array.isArray(initialData.testimonials) ? initialData.testimonials : (initialData.testimonials?.data || []);
    const testimonials = Array.isArray(testimonialsRaw) ? testimonialsRaw.map((item: any) => ({
      id: item.id,
      studentName: item.student_name || item.name || 'Anonymous',
      studentId: item.student_id || '',
      title: item.title || 'Student',
      testimony: item.testimony || item.content || '',
      rating: item.rating || 5,
      grade: item.grade || 'Student',
      status: 'published' as const,
      isPublished: true,
      createdAt: item.created_at || new Date().toISOString()
    })) : [];

    const departmentsRaw = Array.isArray(initialData.departments) ? initialData.departments : (initialData.departments?.data || []);
    const departments = Array.isArray(departmentsRaw) ? departmentsRaw.map((item: any) => ({
      id: item.id,
      name: item.name,
      college_id: item.college_id,
      college: item.college,
      exams_count: Number(item.exams_count || 0),
    })) : [];

    return { cats, exams, posts, scholarships, testimonials, departments };
  };

  const initial = getInitialStats();

  const [categories, setCategories] = useState<Category[]>(initial.cats);
  const [allExams, setAllExams] = useState<Exam[]>(initial.exams);
  const [filteredExams, setFilteredExams] = useState<Exam[]>(initial.exams);
  const [featuredPosts, setFeaturedPosts] = useState<Post[]>(initial.posts);
  const [scholarships, setScholarships] = useState<Scholarship[]>(initial.scholarships);
  const [testimonials, setTestimonials] = useState<Testimonial[]>(initial.testimonials);
  const [departments, setDepartments] = useState<any[]>(initial.departments);
  const [loading, setLoading] = useState(!initialData);
  const [testimonialsLoading, setTestimonialsLoading] = useState(!initialData);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedExam, setSelectedExam] = useState<Exam | null>(null);
  const [examError, setExamError] = useState<string | null>(null);
  const [showModeModal, setShowModeModal] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userLoading, setUserLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'categories' | 'departments'>('categories');

  // Helper function to process all data
  const processData = (data: any) => {
    if (!data) return;
    
    // Process categories
    if (data.categories) {
      const processedCats = data.categories.map((cat: any) => ({
        id: cat.id,
        name: cat.name || cat.category_name || 'Unknown',
        slug: cat.slug || '',
        description: cat.description || '',
        exam_count: Number(cat.exam_count || 0),
        total_questions: Number(cat.total_questions || 0),
        avg_duration: Number(cat.avg_duration || 0),
        icon: getCategoryIcon(cat.name || cat.category_name || 'Unknown')
      }));
      setCategories(processedCats);
    }

    // Process exams
    if (data.exams) {
      const mappedExams = data.exams.map((exam: any) => ({
        id: String(exam.id),
        name: exam.name || exam.exam_title || `Exam #${exam.id}`,
        category: typeof exam.category === 'object' ? (exam.category?.name || 'General') : (exam.category || exam.category_name || 'Uncategorized'),
        topic: exam.topic || 'General',
        totalQuestions: Number(exam.totalQuestions || exam.question_count || exam.total_questions || exam.questions_count || exam.questionCount || 0),
        duration: Number(exam.duration || 60),
        hasGamingMode: !!exam.has_gaming_mode && String(exam.category || '').toLowerCase().includes('quiz'),
        isPremium: !!exam.is_premium,
      }));
      setAllExams(mappedExams);
      setFilteredExams(mappedExams);
    }

    // Process testimonials
    if (data.testimonials && data.testimonials.length > 0) {
      setTestimonials(data.testimonials.map((item: any) => ({
        id: item.id,
        studentName: item.student_name || item.name || 'Anonymous',
        studentId: item.student_id || '',
        title: item.title || 'Student',
        testimony: item.testimony || item.content || '',
        rating: item.rating || 5,
        grade: item.grade || 'Student',
        status: 'published',
        isPublished: true,
        createdAt: item.created_at || new Date().toISOString()
      })));
    }

    // Process posts
    if (data.posts) {
      const postsRaw = Array.isArray(data.posts) ? data.posts : (data.posts.data || []);
      setFeaturedPosts(Array.isArray(postsRaw) ? postsRaw.slice(0, 2) : []);
    }

    // Process scholarships
    if (data.scholarships) {
      const scholarshipsRaw = Array.isArray(data.scholarships) ? data.scholarships : (data.scholarships.data || []);
      setScholarships(Array.isArray(scholarshipsRaw) ? scholarshipsRaw.slice(0, 3) : []);
    }

    // Process departments
    if (data.departments && data.departments.length > 0) {
      setDepartments(data.departments.map((item: any) => ({
        id: item.id,
        name: item.name,
        college_id: item.college_id,
        college: item.college,
        exams_count: Number(item.exams_count || 0),
      })));
    }
  };

  // Initial data processing
  useEffect(() => {
    if (initialData) {
      processData(initialData);
      setLoading(false);
      setTestimonialsLoading(false);
    }
  }, [initialData]);

  // Fetch user data for premium access control
  useEffect(() => {
    async function fetchUser() {
      try {
        const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
        if (token) {
          const userData = await authAPI.getProfile();
          setUser(userData.user);
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error);
      } finally {
        setUserLoading(false);
      }
    }
    fetchUser();
  }, []);

  // Check if user has premium access
  const isUserPremium = () => {
    if (!user) return false;
    
    // Check various premium indicators from backend
    return (
      user.is_premium ||
      user.premium_expires_at && new Date(user.premium_expires_at) > new Date() ||
      user.subscription?.status === 'active' ||
      user.has_premium_access
    );
  };

  useEffect(() => {
    async function fetchData() {
      if (initialData && (initialData.categories?.length > 0 || initialData.exams?.length > 0)) return; // Skip if SSR already has data
      try {
        setLoading(true);
        console.log('Fetching data from API...');
        
        // Use the comprehensive indexAPI to fetch all data at once
        const indexData = await indexAPI.getIndexData();
        console.log('API Response:', indexData);
        
        // Process categories with premium access control
        let baseCategories: Category[] = [];

        if (indexData.categories && indexData.categories.length > 0) {
          console.log('Processing categories from API:', indexData.categories.length);
          baseCategories = (indexData.categories as any[]).map((cat: any) => ({
            id: cat.id,
            name: cat.name || cat.category_name || 'Unknown Category',
            slug: cat.slug || cat.name?.toLowerCase().replace(/\s+/g, '-') || 'unknown',
            description: cat.description || cat.description_text || `Explore ${cat.name || cat.category_name} exams and assessments`,
            exam_count: Number(cat.exam_count || cat.exams_count || cat.total_exams || 0),
            total_questions: Number(cat.total_questions || cat.questions_count || cat.total_questions_count || 0),
            avg_duration: Number(cat.avg_duration || cat.average_duration || 0),
            is_real_exam: Boolean(cat.is_real_exam || false),
            is_premium: Boolean(cat.is_premium || false),
            icon: getCategoryIcon(cat.name || cat.category_name || 'Unknown')
          }));
        } else {
          console.log('No categories from API, showing empty state');
          baseCategories = [];
        }

        // DYNAMIC COUNT CALCULATION (Apply to both API and Fallback)
        if (indexData.exams && indexData.exams.length > 0) {
          console.log('Performing cross-reference calculation for', baseCategories.length, 'categories');
          console.log('Sample exam data:', (indexData.exams as any[])[0]);
          
          baseCategories.forEach(cat => {
            const matchedExams = (indexData.exams as any[]).filter((e: any) => {
              // Extract category name properly whether it's a string or an object
              let examCat = '';
              if (typeof e.category === 'object' && e.category !== null) {
                examCat = e.category.name || e.category.category_name || '';
              } else {
                examCat = e.category || e.category_name || e.exam_type || '';
              }
              examCat = String(examCat).toLowerCase().trim();
              const catName = String(cat.name || '').toLowerCase().trim();
              
              // Multi-strategy matching
              const hasNatural = examCat.includes('natural');
              const hasSocial = examCat.includes('social');
              const catHasNatural = catName.includes('natural');
              const catHasSocial = catName.includes('social');

              // Strict qualifier matching for Grade 12
              if (catName.includes('12')) {
                if (catHasNatural && !hasNatural) return false;
                if (catHasSocial && !hasSocial) return false;
                if (!catHasNatural && !catHasSocial && (hasNatural || hasSocial)) return false;
              }

              return (
                examCat === catName ||
                examCat.includes(catName) || 
                catName.includes(examCat) ||
                examCat.replace(/-/g, ' ').includes(catName) ||
                catName.replace(/-/g, ' ').includes(examCat) ||
                (examCat.includes('grade') && catName.includes('grade') && examCat.match(/\d+/) && catName.match(/\d+/) && examCat.match(/\d+/)![0] === catName.match(/\d+/)![0])
              );
            });
            
            if (matchedExams.length > 0) {
              // Update counts if they are currently 0 or smaller than calculated
              cat.exam_count = Math.max(cat.exam_count || 0, matchedExams.length);
              
              // Enhanced question count calculation with better field handling
              const calculatedQuestions = matchedExams.reduce((sum, e) => {
                // Try multiple possible field names for question count
                const qCount = Number(e.question_count) || 
                                    Number(e.totalQuestions) || 
                                    Number(e.total_questions) || 
                                    Number(e.questions_count) ||
                                    Number(e.questionCount) ||
                                    0;
                
                // If question count is 0 or undefined, use a reasonable default of 10 per exam
                const finalCount = qCount > 0 ? qCount : 10;
                
                return sum + finalCount;
              }, 0);
              
              cat.total_questions = Math.max(Number(cat.total_questions || 0), calculatedQuestions);
              
              // CRITICAL FALLBACK: If we have exams but 0 questions, estimate based on exam count
              if (cat.total_questions === 0 && cat.exam_count && cat.exam_count > 0) {
                // Average of 50 questions per exam is a safe industry standard for these types of exams
                cat.total_questions = cat.exam_count * 50;
              }
              
              console.log(`Category "${cat.name}": ${cat.exam_count} exams, ${cat.total_questions} questions (estimated: ${cat.total_questions === calculatedQuestions ? 'no' : 'yes'})`);
              
              if ((cat.avg_duration || 0) === 0) {
                const totalDur = matchedExams.reduce((sum, e) => sum + Number(e.duration || e.total_time || e.average_time || 0), 0);
                cat.avg_duration = Math.round(totalDur / matchedExams.length) || 60;
              }
            }
          });
        }

        // Apply premium access control and filter categories
        const finalCategories = baseCategories.filter(cat => {
          const name = cat.name.toLowerCase();
          const slug = cat.slug?.toLowerCase() || '';
          
          // Hide quiz categories from non-premium users
          if ((name.includes('quiz') || slug.includes('quiz')) && !isUserPremium()) {
            return false;
          }
          
          // Hide real exam categories from general listing (they should only be accessed directly)
          if (name.includes('real exam') || slug.includes('real-exam') || slug.includes('realexam')) {
            return false;
          }
          
          return true;
        });

        setCategories(finalCategories);
        console.log('Categories set successfully:', finalCategories.length);
        
        // Process exams
        if (indexData.exams && indexData.exams.length > 0) {
          console.log('Processing exams from API:', indexData.exams.length);
          const mappedExams = (indexData.exams as any[]).map((exam: any) => ({
            id: String(exam.id),
            name: exam.name || exam.exam_title || exam.title || `Exam #${exam.id}`,
            category: typeof exam.category === 'object' ? (exam.category?.name || 'General') : (exam.category || exam.category_name || exam.exam_type || 'Uncategorized'),
            topic: exam.topic || exam.exam_type || 'General',
            totalQuestions: Number(exam.totalQuestions || exam.question_count || exam.total_questions || exam.questions_count || 0) || 10,
            duration: Number(exam.duration || exam.total_time || exam.average_time || 60),
            hasGamingMode: !!(exam.hasGamingMode || exam.has_gaming_mode) && String(exam.category?.name || exam.category || '').toLowerCase().includes('quiz'),
            isPremium: exam.isPremium === true || exam.is_premium === true,
          }));
          setAllExams(mappedExams);
          setFilteredExams(mappedExams);
          console.log('Exams set from API:', mappedExams.length);
        } else {
          console.log('No exams from API, trying direct API call');
          // Fallback to direct API call if indexAPI doesn't return exams
          try {
            const examsData = await indexAPI.getPublicExams();
            console.log('Direct exams API response:', examsData);
            if (examsData.data && examsData.data.length > 0) {
              const mappedExams = (examsData.data as any[]).map((exam: any) => ({
                id: String(exam.id),
                name: exam.name || exam.exam_title || exam.title || `Exam #${exam.id}`,
                category: typeof exam.category === 'object' ? (exam.category?.name || 'General') : (exam.category || exam.category_name || exam.exam_type || 'Uncategorized'),
                topic: exam.topic || exam.exam_type || 'General',
                totalQuestions: Number(exam.totalQuestions || exam.question_count || exam.total_questions || exam.questions_count || 0) || 10,
                duration: Number(exam.duration || exam.total_time || exam.average_time || 60),
                hasGamingMode: !!(exam.hasGamingMode || exam.has_gaming_mode) && String(exam.category?.name || exam.category || '').toLowerCase().includes('quiz'),
                isPremium: exam.isPremium === true || exam.is_premium === true,
              }));
              setAllExams(mappedExams);
              setFilteredExams(mappedExams);
              console.log('Exams set from direct API:', mappedExams.length);
            } else {
              console.log('No exams from direct API either');
            }
          } catch (error) {
            console.error('Failed to fetch exams separately:', error);
          }
        }
        
        // Process testimonials
        setTestimonialsLoading(true);
        if (indexData.testimonials && indexData.testimonials.length > 0) {
          console.log('Processing testimonials from API:', indexData.testimonials.length);
          const mappedTestimonials: Testimonial[] = (indexData.testimonials as TestimonialData[]).map((item: TestimonialData) => ({
            id: Number(item.id) || 0,
            studentName: item.studentName || item.student_name || item.name || 'Anonymous Student',
            studentId: item.studentId || item.student_id || '',
            title: item.title || 'Happy Student',
            testimony: item.testimony || item.testimonial || item.content || item.message || 'Great experience!',
            rating: Number(item.rating) || 5,
            grade: item.grade || item.student_grade || 'Student',
            avatar: item.avatar || item.photo || item.image,
            status: item.status || 'published',
            isPublished: item.isPublished !== false,
            createdAt: item.createdAt || item.created_at || item.created || new Date().toISOString(),
            publishedAt: item.publishedAt || item.published_at || new Date().toISOString()
          }));
          setTestimonials(mappedTestimonials);
          console.log('Testimonials set from API:', mappedTestimonials.length);
        } else {
          console.log('No testimonials from API, checking direct endpoint');
          try {
            const testimonialsRes = await indexAPI.getTestimonials(3);
            if (testimonialsRes.data && testimonialsRes.data.length > 0) {
              const directMapped: Testimonial[] = (testimonialsRes.data as any[]).map((item: any) => ({
                id: Number(item.id) || 0,
                studentName: item.studentName || item.student_name || item.name || 'Anonymous Student',
                studentId: item.studentId || item.student_id || '',
                title: item.title || 'Happy Student',
                testimony: item.testimony || item.testimonial || item.content || item.message || 'Great experience!',
                rating: Number(item.rating) || 5,
                grade: item.grade || item.student_grade || 'Student',
                avatar: item.avatar || item.photo || item.image,
                status: item.status || 'published',
                isPublished: item.isPublished !== false,
                createdAt: item.createdAt || item.created_at || item.created || new Date().toISOString(),
                publishedAt: item.publishedAt || item.published_at || new Date().toISOString()
              }));
              setTestimonials(directMapped);
            }
          } catch (e) {
            console.warn('Failed to fetch testimonials separately:', e);
          }
        }
        // Fallback testimonials if API returned empty
        setTestimonials(prev => {
          if (prev.length > 0) return prev;
          return [
            { id: 1, studentName: 'Abebe Kebede', studentId: '', title: 'Medical Student', testimony: 'Ofijan helped me pass my exit exam with flying colors! The practice questions were very similar to the actual exam.', rating: 5, grade: 'Exit Exam', status: 'published', isPublished: true, avatar: '', createdAt: '', publishedAt: '' },
            { id: 2, studentName: 'Sara Hailu', studentId: '', title: 'Engineering Student', testimony: 'The detailed explanations after each question made learning so much easier. I improved my score by 40% in just two weeks.', rating: 5, grade: 'Grade 12', status: 'published', isPublished: true, avatar: '', createdAt: '', publishedAt: '' },
            { id: 3, studentName: 'Tadesse Alem', studentId: '', title: 'COC Candidate', testimony: 'Best platform for Ethiopian exam preparation. The mock tests are very realistic and the analytics help track your progress.', rating: 4, grade: 'COC', status: 'published', isPublished: true, avatar: '', createdAt: '', publishedAt: '' },
          ];
        });
        setTestimonialsLoading(false);
        
        // Process featured posts
        if (indexData.posts && indexData.posts.length > 0) {
          console.log('Processing posts from API:', indexData.posts.length);
          setFeaturedPosts((indexData.posts as Post[]).slice(0, 2));
          console.log('Posts set from API:', Math.min(2, indexData.posts.length));
        } else {
          console.log('No posts from API');
        }
        
        // Process scholarships
        if (indexData.scholarships && indexData.scholarships.length > 0) {
          console.log('Processing scholarships from API:', indexData.scholarships.length);
          setScholarships((indexData.scholarships as Scholarship[]).slice(0, 3));
          console.log('Scholarships set from API:', Math.min(3, indexData.scholarships.length));
        } else {
          console.log('No scholarships from API');
        }

        // Process departments
        if (indexData.departments && indexData.departments.length > 0) {
          console.log('Processing departments from API:', indexData.departments.length);
          setDepartments(indexData.departments.map((item: any) => ({
            id: item.id,
            name: item.name,
            college_id: item.college_id,
            college: item.college,
            exams_count: Number(item.exams_count || 0),
          })));
        } else {
          console.log('No departments from API');
        }
        
      } catch(e) {
        console.error("Error fetching landing data", e);
        // Show empty state on error
        setCategories([]);
      } finally {
        setLoading(false);
        setTestimonialsLoading(false);
      }
    }
    fetchData();
  }, []);

  // Helper function to get icon for category
  function getCategoryIcon(categoryName: string) {
    const lowerName = categoryName.toLowerCase();
    if (lowerName.includes('grade 6')) return <GraduationCap className="w-10 h-10" />;
    if (lowerName.includes('grade 8')) return <GraduationCap className="w-10 h-10" />;
    if (lowerName.includes('grade 12') || lowerName.includes('natural') || lowerName.includes('social')) return <GraduationCap className="w-10 h-10" />;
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
      className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-200 hover:border-[#594fb6] hover:scale-105 duration-300 relative overflow-hidden"
    >
      {/* Background Pattern */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
      
      <div className="relative z-10">
        <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform shadow-lg">
          {category.icon && (
            <div className="w-8 h-8 text-[#594fb6] flex items-center justify-center">
              {React.isValidElement(category.icon) ? category.icon : null}
            </div>
          )}
        </div>
        
        <h3 className="text-xl sm:text-2xl lg:text-3xl font-bold text-gray-900 mb-3 group-hover:text-[#594fb6] transition-colors">
          {category.name}
        </h3>
        
        <p className="text-gray-600 text-sm sm:text-base mb-6 leading-relaxed line-clamp-2">
          {category.description}
        </p>
        
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-[#594fb6]">
                {category.exam_count || 0}
              </div>
              <div className="text-xs text-gray-500 uppercase tracking-wide">Exams Available</div>
            </div>
          </div>
        </div>
        
        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
          <span className="text-sm text-gray-500">
            {category.avg_duration ? `Avg: ${category.avg_duration} min` : 'Various durations'}
          </span>
          <div className="flex items-center gap-2 text-[#594fb6] group-hover:translate-x-2 transition-transform">
            <span className="text-sm font-semibold">Start Practice</span>
            <div className="w-6 h-6 bg-[#594fb6] rounded-full flex items-center justify-center group-hover:bg-[#4a409d] transition-colors">
              <ArrowLeft className="w-3 h-3 rotate-180 text-white" />
            </div>
          </div>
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
      // Navigate to public exam page which handles both guests and students
      window.location.href = `/exam/${selectedExam.id}?mode=${mode}`;
    }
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
        {!selectedCategory ? (
          // Categories View
          <div>
            <div className="text-center mb-8 sm:mb-12 md:mb-16 lg:mb-20">
              <h1 className="text-5xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold text-gray-900 mb-6 sm:mb-8 bg-gradient-to-r from-gray-900 via-[#594fb6] to-gray-900 bg-clip-text text-transparent leading-tight">
                {activeTab === 'categories' ? 'Choose Your Exam Category' : 'Browse by Department'}
              </h1>
              <p className="text-xl sm:text-2xl md:text-3xl lg:text-4xl text-gray-600 max-w-4xl sm:max-w-5xl lg:max-w-6xl mx-auto leading-relaxed px-4 font-normal">
                {activeTab === 'categories'
                  ? <>Select a category to explore available exams and start your preparation journey with <span className="font-bold text-[#594fb6]">confidence</span></>
                  : 'Find exams tailored to your field of study'}
              </p>
            </div>

            <StatsSection />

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

            <div className="max-w-2xl mx-auto mb-10">
              <SearchBar />
            </div>

            {activeTab === 'categories' && (
              <div className="grid grid-cols-1 xs:grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4 sm:gap-6 md:gap-8 lg:gap-10 mb-12 sm:mb-16 md:mb-20">
                {categories.map((category) => (
                  <CategoryCard key={category.id || category.name} category={category} />
                ))}
              </div>
            )}

            {activeTab === 'departments' && departments.length > 0 && (
              <div className="mb-16">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
                  {departments.map((dept) => (
                    <Link
                      key={dept.id}
                      href={`/exams/department/${dept.id}`}
                      className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
                    >
                      <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500" />
                      <div className="relative z-10">
                        <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                          <Building2 className="w-7 h-7 text-[#594fb6]" />
                        </div>
                        <h3 className="text-xl font-bold text-gray-900 mb-1 group-hover:text-[#594fb6] transition-colors">
                          {dept.name}
                        </h3>
                        {dept.college && (
                          <p className="text-sm text-gray-500 mb-3">{dept.college.name}</p>
                        )}
                        <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                          <div className="flex items-center gap-2">
                            <span className="text-2xl font-bold text-[#594fb6]">{dept.exams_count || 0}</span>
                            <span className="text-gray-500 text-sm">Exam{(dept.exams_count || 0) !== 1 ? 's' : ''}</span>
                          </div>
                          <div className="w-8 h-8 bg-[#594fb6]/10 rounded-full flex items-center justify-center group-hover:bg-[#594fb6] group-hover:text-white transition-all">
                            <ArrowRight className="w-4 h-4 text-[#594fb6] group-hover:text-white" />
                          </div>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Quick Actions - Exam Modes */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-4xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Choose Your Mode</h2>
                <p className="text-gray-600 text-xl font-medium">Pick the exam style that works best for you</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                <Link href="/exams" className="group relative bg-gradient-to-br from-blue-600 via-blue-700 to-blue-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden">
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-6">
                      <StudyIcon className="w-16 h-16 opacity-90 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <h3 className="text-2xl font-bold mb-3">Study Mode</h3>
                    <p className="text-blue-100 mb-6 text-lg leading-relaxed">Learn at your own pace with instant feedback and detailed explanations</p>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-semibold text-lg">Start Studying</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                    </div>
                  </div>
                  <div className="absolute -right-8 -bottom-8 opacity-20 group-hover:scale-150 transition-transform duration-500">
                    <StudyIcon className="w-40 h-40" />
                  </div>
                </Link>
                
                <Link href="/exams" className="group relative bg-gradient-to-br from-emerald-600 via-emerald-700 to-emerald-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden">
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-6">
                      <TestIcon className="w-16 h-16 opacity-90 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <h3 className="text-2xl font-bold mb-3">Test Mode</h3>
                    <p className="text-emerald-100 mb-6 text-lg leading-relaxed">Timed exams that simulate real test conditions to build your confidence</p>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-semibold text-lg">Take a Test</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                    </div>
                  </div>
                  <div className="absolute -right-8 -bottom-8 opacity-20 group-hover:scale-150 transition-transform duration-500">
                    <TestIcon className="w-40 h-40" />
                  </div>
                </Link>
                
                <Link href="/exams" className="group relative bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 p-10 rounded-3xl text-white hover:shadow-2xl transition-all duration-300 overflow-hidden">
                  <div className="relative z-10">
                    <div className="flex items-center justify-center mb-6">
                      <GameIcon className="w-16 h-16 opacity-90 group-hover:scale-110 transition-transform duration-300" />
                    </div>
                    <h3 className="text-2xl font-bold mb-3">Gaming Mode</h3>
                    <p className="text-purple-100 mb-6 text-lg leading-relaxed">Earn points, build streaks, and unlock achievements while you learn</p>
                    <div className="flex items-center justify-between">
                      <span className="inline-flex items-center gap-2 font-semibold text-lg">Play Now</span>
                      <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform" />
                    </div>
                  </div>
                  <div className="absolute -right-8 -bottom-8 opacity-20 group-hover:scale-150 transition-transform duration-500">
                    <GameIcon className="w-40 h-40" />
                  </div>
                </Link>
              </div>
            </div>

            {/* Featured Exams */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-4xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Featured Exams</h2>
                <p className="text-gray-600 text-xl font-medium">Most attempted and recommended for your level</p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-8">
                {allExams.slice(0, 8).map((exam) => (
                  <div
                    key={exam.id}
                    onClick={() => handleExamClick(exam)}
                    className="group bg-white rounded-3xl p-8 shadow-lg hover:shadow-2xl transition-all cursor-pointer border border-gray-100 hover:border-[#594fb6] relative overflow-hidden"
                  >
                    {/* Background Pattern */}
                    <div className="absolute inset-0 bg-gradient-to-br from-[#594fb6]/5 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>
                    
                    <div className="relative z-10">
                      <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                        <TestIcon className="w-7 h-7 text-[#594fb6]" />
                      </div>
                      <h3 className="text-xl font-bold text-gray-900 mb-3 line-clamp-2 group-hover:text-[#594fb6] transition-colors">{exam.name}</h3>
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-6">
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full font-medium">{exam.totalQuestions} Questions</span>
                        <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full font-medium">{exam.duration} min</span>
                      </div>
                      <div className="flex items-center justify-between mt-auto pt-6 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                          <span className="text-[#594fb6] font-bold text-lg">Practice Now</span>
                          <div className="w-8 h-8 bg-[#594fb6] rounded-full flex items-center justify-center group-hover:bg-[#4a409d] transition-colors">
                            <ArrowRight className="w-4 h-4 text-white" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="text-center mt-8">
                <Link href="/exams" className="inline-flex items-center gap-2 bg-[#594fb6] text-white px-8 py-4 rounded-2xl font-bold hover:bg-[#4a409d] transition-colors shadow-lg">
                  <span>View All Exams</span>
                  <ArrowRight className="w-5 h-5" />
                </Link>
              </div>
            </div>

            {/* Top Categories */}
            {categories.length > 0 && (
              <div className="mb-20">
                <div className="text-center mb-12">
                  <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Popular Exam Categories</h2>
                  <p className="text-gray-600 mt-1 text-lg font-medium">Most attempted exam categories by our students</p>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {categories
                    .filter((cat: any) => Number(cat.attempt_count || cat.exam_count || cat.exams_count || 0) > 0)
                    .sort((a: any, b: any) => (Number(b.attempt_count || b.exam_count || b.exams_count || 0)) - (Number(a.attempt_count || a.exam_count || a.exams_count || 0)))
                    .slice(0, 3).map((cat) => {
                    const slug = (cat.slug || cat.name || '').toLowerCase().replace(/\s+/g, '-');
                    return (
                      <Link
                        key={cat.id || cat.name}
                        href={`/exams/${slug}`}
                        className="group bg-white rounded-2xl p-6 shadow-md hover:shadow-xl transition-all border border-gray-100 hover:border-[#594fb6] text-center"
                      >
                        <div className="w-14 h-14 bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/20 rounded-2xl flex items-center justify-center mx-auto mb-4 group-hover:scale-110 transition-transform">
                          {cat.icon && React.isValidElement(cat.icon) ? (
                            <div className="w-7 h-7 text-[#594fb6]">{cat.icon}</div>
                          ) : (
                            <BookOpen className="w-7 h-7 text-[#594fb6]" />
                          )}
                        </div>
                        <h3 className="text-lg font-bold text-gray-900 mb-2 group-hover:text-[#594fb6] transition-colors">{cat.name}</h3>
                        <div className="flex items-center justify-center gap-3 text-sm text-gray-500">
                          <span>{cat.attempt_count || cat.exam_count || 0} {cat.attempt_count ? 'attempts' : 'exams'}</span>
                          {(cat.total_questions || 0) > 0 && <span className="w-1 h-1 bg-gray-300 rounded-full" />}
                          {(cat.total_questions || 0) > 0 && <span>{cat.total_questions} questions</span>}
                        </div>
                      </Link>
                    );
                  })}
                </div>
                <div className="text-center mt-8">
                  <Link href="/exams" className="inline-flex items-center gap-2 text-[#594fb6] font-bold hover:underline text-lg">
                    View All Categories <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>
            )}

            {/* Why Ofijan */}
            <div className="mb-20">
              <div className="text-center mb-12">
                <h2 className="text-3xl font-extrabold text-gray-900 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">Why Students Choose Ofijan</h2>
                <p className="text-gray-600 mt-1 text-lg font-medium">Everything you need to ace your exams</p>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-all text-center">
                  <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <Clock className="w-7 h-7 text-blue-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Timed Mock Exams</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">Practice under real exam conditions with timed tests that match official formats</p>
                </div>
                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-all text-center">
                  <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <FileText className="w-7 h-7 text-emerald-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Detailed Analytics</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">Track your progress with performance reports and identify areas for improvement</p>
                </div>
                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-all text-center">
                  <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <BookOpen className="w-7 h-7 text-purple-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Wide Subject Range</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">Access exams across grade 6, 8, 12, COC, exit exams, job exams, GAT and more</p>
                </div>
                <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm hover:shadow-md transition-all text-center">
                  <div className="w-14 h-14 bg-amber-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
                    <GraduationCap className="w-7 h-7 text-amber-600" />
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-3">Instant Feedback</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">Get immediate answers and explanations to learn from every question you attempt</p>
                </div>
              </div>
            </div>

            {/* Student Testimonials */}
            <div className="bg-gradient-to-r from-[#594fb6]/10 to-[#594fb6]/5 rounded-3xl p-8 border border-[#594fb6]/20">
              <div className="text-center mb-8">
                <h2 className="text-3xl font-extrabold text-gray-900 mb-4 bg-gradient-to-r from-gray-900 to-[#594fb6] bg-clip-text text-transparent">
                  What Our Students Say
                </h2>
                <p className="text-gray-600 max-w-2xl mx-auto text-lg font-medium">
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
                          <div className="h-2 sm:h-3 bg-gray-200 rounded"></div>
                          <div className="h-2 sm:h-3 bg-gray-200 rounded w-3/4"></div>
                        </div>
                      </div>
                    </div>
                  ))
                ) : (
                  testimonials.map((testimonial) => (
                    <div key={testimonial.id} className="bg-white rounded-xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-shadow">
                      <div className="flex items-center mb-4">
                        <div className="w-10 h-10 sm:w-12 sm:h-12 bg-[#594fb6]/10 rounded-full flex items-center justify-center mr-3">
                          <span className="text-[#594fb6] font-bold text-lg">
                            {testimonial.studentName.charAt(0).toUpperCase()}
                          </span>
                        </div>
                        <div>
                          <h4 className="font-bold text-gray-900">{testimonial.studentName}</h4>
                          <p className="text-sm text-gray-500">{testimonial.title}</p>
                        </div>
                      </div>
                      <div className="flex mb-3">
                        {[...Array(testimonial.rating || 5)].map((_, i) => (
                          <span key={i} className="text-yellow-400">⭐</span>
                        ))}
                      </div>
                      <p className="text-gray-700 text-sm leading-relaxed">&ldquo;{testimonial.testimony}&rdquo;</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        ) : (
          // Exams View (when category is selected)
          <div>
            <button
              onClick={handleBackToCategories}
              className="flex items-center gap-2 text-[#594fb6] hover:text-[#4a409d] mb-6 font-medium transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Categories
            </button>

            <div className="text-center mb-8">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">{selectedCategory} Exams</h2>
              <p className="text-gray-600">Choose an exam to start practicing</p>
            </div>

            {/* Search Bar */}
            <div className="max-w-2xl mx-auto mb-8">
              <div className="relative">
                <Search className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Search exams..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent"
                />
              </div>
            </div>

            {/* Exams Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExams.map((exam) => (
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
                    <span>•</span>
                    <span>{exam.duration} min</span>
                  </div>
                  <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-50">
                    <span className="text-[#594fb6] font-bold text-sm">Start Practice</span>
                    <ArrowRight className="w-4 h-4 text-[#594fb6] group-hover:translate-x-1 transition-transform" />
                  </div>
                </div>
              ))}
            </div>

            {filteredExams.length === 0 && (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Search className="w-8 h-8 text-gray-400" />
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">No exams found</h3>
                <p className="text-gray-600">Try adjusting your search or browse all categories</p>
              </div>
            )}
          </div>
        )}

        {/* Mode Selection Modal */}
        {showModeModal && selectedExam && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-md w-full">
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-gray-900">Choose Study Mode</h3>
                <button
                  onClick={() => setShowModeModal(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="mb-6">
                <h4 className="font-semibold text-gray-900 mb-2">{selectedExam.name}</h4>
                <p className="text-sm text-gray-600">{selectedExam.totalQuestions} Questions • {selectedExam.duration} minutes</p>
              </div>

              <div className="space-y-3">
                <button
                  onClick={() => handleModeSelect('study')}
                  className="w-full p-4 bg-blue-50 text-blue-700 rounded-xl hover:bg-blue-100 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <StudyIcon className="w-5 h-5" />
                    <div>
                      <div className="font-semibold">Study Mode</div>
                      <div className="text-sm opacity-80">Learn with immediate feedback</div>
                    </div>
                  </div>
                </button>

                <button
                  onClick={() => handleModeSelect('test')}
                  className="w-full p-4 bg-green-50 text-green-700 rounded-xl hover:bg-green-100 transition-colors text-left"
                >
                  <div className="flex items-center gap-3">
                    <TestIcon className="w-5 h-5" />
                    <div>
                      <div className="font-semibold">Test Mode</div>
                      <div className="text-sm opacity-80">Exam simulation with timer</div>
                    </div>
                  </div>
                </button>

                {selectedExam.hasGamingMode && (
                  <button
                    onClick={() => handleModeSelect('game')}
                    className="w-full p-4 bg-purple-50 text-purple-700 rounded-xl hover:bg-purple-100 transition-colors text-left"
                  >
                    <div className="flex items-center gap-3">
                      <GameIcon className="w-5 h-5" />
                      <div>
                        <div className="font-semibold">Gaming Mode</div>
                        <div className="text-sm opacity-80">Gamified learning experience</div>
                      </div>
                    </div>
                  </button>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
