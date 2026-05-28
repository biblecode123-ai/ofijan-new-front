"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { 
  BookOpen, 
  Gamepad2, 
  Trophy, 
  Clock, 
  TrendingUp, 
  Star, 
  MessageSquare, 
  Heart, 
  ChevronRight,
  Target,
  Zap,
  Award,
  Calendar,
  LayoutGrid,
  Crown,
  Lock,
  Briefcase,
  GraduationCap,
  FlaskConical,
  Facebook,
  Youtube,
  Music,
  User as UserIcon,
  FileText,
  Download
} from 'lucide-react';

// Dynamic imports for heavy libraries (currently disabled for debugging)
// const AreaChart = dynamic(() => import('recharts').then(mod => mod.AreaChart), { ssr: false }) as any;
// const Area = dynamic(() => import('recharts').then(mod => mod.Area), { ssr: false }) as any;
// const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false }) as any;
// const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false }) as any;
// const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false }) as any;
// const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false }) as any;
// const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false }) as any;
// const BarChart = dynamic(() => import('recharts').then(mod => mod.BarChart), { ssr: false }) as any;
// const Bar = dynamic(() => import('recharts').then(mod => mod.Bar), { ssr: false }) as any;
// const Cell = dynamic(() => import('recharts').then(mod => mod.Cell), { ssr: false }) as any;
import StudentLayout from '@shared/components/StudentLayout';
import { apiClient } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';
import type { ExamAttempt, LeaderboardEntry, User, StudentPerformanceStats, TopicPerformance } from '@shared/lib/apiTypes';
import { 
  useDashboardStats, 
  usePerformance, 
  useTopics, 
  useQuestionAnalysis, 
  useActivity, 
  useDailyQuizzes, 
  useMaterials,
  useTopPlayers
} from '@shared/hooks/useOptimizedApi';
import { StatsSkeleton, ChartSkeleton, ListSkeleton } from '@shared/components/Skeleton';

// Extended interface for dashboard data
interface StudentDashboardData {
  stats: {
    availableExams?: number;
    gamingPoints?: number;
    points?: number;
    gamesPlayed?: number;
    totalExamsTaken?: number;
    studyProgress?: number;
    averageScore?: number;
    weeklyActivity?: number;
  };
  recent_attempts?: ExamAttempt[];
}

interface RecentExam {
  id: string | number;
  name: string;
  date: string;
  status: string;
  score: number;
}

const activityData = [
  { name: 'Mon', score: 65 },
  { name: 'Tue', score: 72 },
  { name: 'Wed', score: 68 },
  { name: 'Thu', score: 85 },
  { name: 'Fri', score: 78 },
  { name: 'Sat', score: 90 },
  { name: 'Sun', score: 82 },
];

export default function StudentDashboard() {
  const { user } = useAuth();

  // Use optimized hooks with SWR
  const { dashboardData, loading: dashboardLoading, error: dashboardError } = useDashboardStats();
  const { performance, loading: performanceLoading } = usePerformance();
  const { topics, loading: topicsLoading } = useTopics();
  const { analysis, loading: analysisLoading } = useQuestionAnalysis();
  const { summary, loading: summaryLoading } = useActivity();
  const { quizzes: dailyQuizzes = [], loading: quizzesLoading } = useDailyQuizzes();
  const { topPlayers = [], loading: leaderboardLoading } = useTopPlayers(3);

  // Fetch categories and exams from API
  const [categories, setCategories] = useState<{name: string, count: number}[]>([]);
  const [featuredExams, setFeaturedExams] = useState<any[]>([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [studyMaterials, setStudyMaterials] = useState<any[]>([]);
  const [materialsLoading, setMaterialsLoading] = useState(true);

  useEffect(() => {
    const fetchCategoriesAndExams = async () => {
      try {
        setCategoriesLoading(true);
        
        // Fetch categories
        try {
          const categoriesRes = await apiClient.index.getCategories();
          const categoriesData = categoriesRes.data || [];
          
          const catObjs = categoriesData
            .filter((c: any) => {
              const slug = (c.slug || c.name?.toLowerCase().replace(/\s+/g, '-')).toLowerCase();
              return !['real-exam', 'daily-quiz', 'weekly-quiz', 'monthly-quiz'].includes(slug);
            })
            .map((c: any) => ({
              name: c.name,
              count: Number(c.exam_count || c.exams_count || 0)
            }))
            .filter((c: any) => Boolean(c.name));
          
          setCategories(catObjs);
        } catch (e) {
          console.warn('Failed to fetch categories:', e);
        }

        // Fetch featured exams
        try {
          const examsRes = await apiClient.exam.listPublic(1);
          const examsData = examsRes.data || [];
          setFeaturedExams(examsData.slice(0, 8));
        } catch (e) {
          console.warn('Failed to fetch featured exams:', e);
        }

        // Fetch study materials
        try {
          const materialsRes = await apiClient.studyMaterials.list();
          const materialsData = materialsRes.data || [];
          setStudyMaterials(materialsData.slice(0, 6));
        } catch (e) {
          console.warn('Failed to fetch study materials:', e);
        }
      } catch (error) {
        console.error('Error fetching categories and exams:', error);
      } finally {
        setCategoriesLoading(false);
        setMaterialsLoading(false);
      }
    };

    fetchCategoriesAndExams();
  }, []);
  
  // Show error state if dashboard data fails to load
  if (dashboardError && !dashboardData) {
    return (
      <StudentLayout>
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Target className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 mb-2">Unable to Load Dashboard</h2>
            <p className="text-gray-500 mb-4">There was a problem loading your dashboard data.</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-2 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }
  
  // Transform logic memoized or derived
  const userProfile = dashboardData?.user || null;
  const recommendedExams = dashboardData?.recommended_exams || [];
  
  const stats: StudentDashboardData | null = dashboardData && dashboardData.stats ? {
    stats: {
      totalExamsTaken: dashboardData.stats?.total_exams_taken || 0,
      averageScore: dashboardData.stats?.average_score || 0,
      gamingPoints: dashboardData.stats?.current_rank || 0,
      availableExams: dashboardData.recommended_exams?.length || 0,
    },
    recent_attempts: dashboardData.recent_attempts || []
  } : null;

  const recentExams: RecentExam[] = (dashboardData?.recent_attempts || []).map((attempt: ExamAttempt) => ({
    id: attempt.id,
    name: attempt.exam?.exam_title || `Exam #${attempt.exam_id}`,
    date: new Date(attempt.start_time).toLocaleDateString(),
    status: attempt.status,
    score: attempt.score || 0
  }));

  const isLoading = dashboardLoading && !dashboardData; // Only show full loader on first load without cache
  
  if (isLoading) {
    return (
      <StudentLayout>
        <div className="space-y-8 pb-10">
          <div className="h-64 bg-slate-900 rounded-3xl animate-pulse" />
          <StatsSkeleton />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-8">
              <ChartSkeleton />
              <ListSkeleton count={5} />
            </div>
            <div className="space-y-8">
              <div className="h-48 bg-slate-100 rounded-3xl animate-pulse" />
              <ListSkeleton count={3} />
            </div>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const availableExams = stats?.stats?.availableExams || recommendedExams.length || 0;
  const gamingPoints = performance?.current_rank || stats?.stats?.gamingPoints || 0;
  const gamesPlayed = summary?.exams_completed_this_week || 0;
  const totalExamsTaken = performance?.total_exams_taken || stats?.stats?.totalExamsTaken || 0;
  const studyProgress = performance?.accuracy_rate || 0; 
  const averageScore = performance?.average_score || stats?.stats?.averageScore || 0;
  const currentStreak = summary?.current_streak_days || 5;

  // Ensure all values are numbers to prevent errors
  const safeGamingPoints = typeof gamingPoints === 'number' ? gamingPoints : 0;
  const safeTotalExamsTaken = typeof totalExamsTaken === 'number' ? totalExamsTaken : 0;
  const safeAverageScore = typeof averageScore === 'number' ? averageScore : 0;

  return (
    <StudentLayout>
      <div className="space-y-8 pb-10">
        {/* Hero Section - Stats Overview */}
        <div className="bg-white p-8 lg:p-12 rounded-3xl border border-slate-100 shadow-sm">
          <div className="max-w-3xl mb-8">
            <h1 className="text-4xl lg:text-5xl font-extrabold text-slate-900 mb-4">
              Choose Your Exam Category
            </h1>
            <p className="text-slate-600 text-lg">
              Select a category to explore available exams and start your preparation journey with confidence
            </p>
          </div>
          
          {/* Stats Grid */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="text-center p-6 bg-gradient-to-br from-blue-50 to-blue-100 rounded-2xl">
              <p className="text-4xl font-extrabold text-blue-600 mb-2">271</p>
              <p className="text-slate-600 font-medium">Total Exams</p>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl">
              <p className="text-4xl font-extrabold text-emerald-600 mb-2">13k+</p>
              <p className="text-slate-600 font-medium">Practice Questions</p>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-purple-50 to-purple-100 rounded-2xl">
              <p className="text-4xl font-extrabold text-purple-600 mb-2">10</p>
              <p className="text-slate-600 font-medium">Exam Categories</p>
            </div>
            <div className="text-center p-6 bg-gradient-to-br from-amber-50 to-amber-100 rounded-2xl">
              <p className="text-4xl font-extrabold text-amber-600 mb-2">2.5k+</p>
              <p className="text-slate-600 font-medium">Active Students</p>
            </div>
          </div>
        </div>


        {/* Categories Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Categories</h2>
            <Link href="/student/exams" className="text-primary font-bold text-sm hover:underline">Departments</Link>
          </div>
          
          {/* Search Bar */}
          <div className="relative">
            <input
              type="text"
              placeholder="Search exams, departments, topics..."
              className="w-full px-6 py-4 pl-12 bg-white border border-slate-200 rounded-2xl text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
            />
            <LayoutGrid className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          </div>

          {/* Categories Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoriesLoading ? (
              <div className="col-span-full text-center py-12">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-600">Loading categories...</p>
              </div>
            ) : categories.length > 0 ? (
              categories.map((category, i) => {
                const iconMap: Record<string, any> = {
                  'quiz': Gamepad2,
                  'grade 8': BookOpen,
                  'coc': Award,
                  'exit exam': Trophy,
                  'job exam': Briefcase,
                  'gat': Target,
                  'real exam': Star,
                  'grade 12 social': GraduationCap,
                  'grade 12 natural': FlaskConical,
                  'grade-6-exam': BookOpen,
                };
                const colorMap: Record<string, string> = {
                  'quiz': 'bg-purple-50 text-purple-600',
                  'grade 8': 'bg-blue-50 text-blue-600',
                  'coc': 'bg-emerald-50 text-emerald-600',
                  'exit exam': 'bg-amber-50 text-amber-600',
                  'job exam': 'bg-rose-50 text-rose-600',
                  'gat': 'bg-indigo-50 text-indigo-600',
                  'real exam': 'bg-orange-50 text-orange-600',
                  'grade 12 social': 'bg-pink-50 text-pink-600',
                  'grade 12 natural': 'bg-cyan-50 text-cyan-600',
                  'grade-6-exam': 'bg-lime-50 text-lime-600',
                };
                const categoryNameLower = category.name.toLowerCase();
                const Icon = iconMap[categoryNameLower] || BookOpen;
                const color = colorMap[categoryNameLower] || 'bg-slate-50 text-slate-600';
                
                return (
                  <Link
                    key={i}
                    href={`/student/exams/${category.name.toLowerCase().replace(/ /g, '-')}`}
                    className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition group"
                  >
                    <div className={`w-12 h-12 rounded-xl ${color} flex items-center justify-center mb-4`}>
                      <Icon className="w-6 h-6" />
                    </div>
                    <h3 className="font-bold text-slate-900 mb-1 group-hover:text-primary transition">{category.name}</h3>
                    <p className="text-slate-500 text-sm mb-4">{category.name} category</p>
                    <div className="flex items-center justify-between">
                      <span className="text-slate-600 text-sm font-medium">{category.count} Exams Available</span>
                      <span className="text-slate-400 text-xs">Various durations</span>
                    </div>
                    <div className="mt-4 pt-4 border-t border-slate-100">
                      <span className="text-primary text-sm font-bold flex items-center gap-1 group-hover:gap-2 transition-all">
                        Start Practice <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </Link>
                );
              })
            ) : (
              <div className="col-span-full text-center py-12 text-slate-400">
                <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No categories found</p>
              </div>
            )}
          </div>
        </div>

        {/* Get Started Section */}
        <div className="bg-gradient-to-r from-primary to-indigo-600 rounded-3xl p-8 lg:p-12 text-white">
          <div className="max-w-3xl">
            <h2 className="text-3xl lg:text-4xl font-extrabold mb-4">Get Started Now</h2>
            <p className="text-white/90 text-lg mb-8">Choose your path to academic excellence</p>
            <div className="flex flex-wrap gap-4">
              <Link
                href="/student/exam"
                className="px-8 py-4 bg-white text-primary rounded-xl font-bold hover:bg-slate-100 transition shadow-xl inline-flex items-center gap-2"
              >
                <BookOpen className="w-5 h-5" />
                Practice Now
              </Link>
              <Link
                href="/student/exam"
                className="px-8 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-xl font-bold hover:bg-white/20 transition inline-flex items-center gap-2"
              >
                <GraduationCap className="w-5 h-5" />
                Start Learning
              </Link>
            </div>
          </div>
        </div>

        {/* Featured Exams Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Featured Exams</h2>
            <Link href="/student/exam" className="text-primary font-bold text-sm hover:underline">View All Exams</Link>
          </div>
          <p className="text-slate-600">Most attempted and recommended for your level</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {categoriesLoading ? (
              <div className="col-span-full text-center py-12">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-600">Loading exams...</p>
              </div>
            ) : featuredExams.length > 0 ? (
              featuredExams.map((exam, i) => (
                <div key={exam.id || i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition group">
                  <h3 className="font-bold text-slate-900 mb-3 line-clamp-2 group-hover:text-primary transition">{exam.name || exam.exam_title}</h3>
                  <div className="flex items-center gap-4 text-slate-500 text-sm mb-4">
                    <span className="flex items-center gap-1"><Target className="w-4 h-4" /> {exam.totalQuestions || exam.total_questions || 20} Questions</span>
                    <span className="flex items-center gap-1"><Clock className="w-4 h-4" /> {exam.duration || 60} min</span>
                  </div>
                  <Link
                    href={`/student/exam/${exam.id}`}
                    className="w-full py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:bg-primary-dark transition flex items-center justify-center gap-2"
                  >
                    Practice Now <ChevronRight className="w-4 h-4" />
                  </Link>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-slate-400">
                <BookOpen className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No exams found</p>
              </div>
            )}
          </div>
        </div>

        {/* Study Materials Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Study Materials</h2>
            <Link href="/study-materials" className="text-primary font-bold text-sm hover:underline">View All Materials</Link>
          </div>
          <p className="text-slate-600">Download helpful resources to enhance your learning</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {materialsLoading ? (
              <div className="col-span-full text-center py-12">
                <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-slate-600">Loading study materials...</p>
              </div>
            ) : studyMaterials.length > 0 ? (
              studyMaterials.map((material, i) => (
                <div key={material.id || i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition group">
                  <div className="w-12 h-12 rounded-xl bg-blue-50 flex items-center justify-center mb-4">
                    <FileText className="w-6 h-6 text-blue-600" />
                  </div>
                  <h3 className="font-bold text-slate-900 mb-2 line-clamp-2 group-hover:text-primary transition">{material.title || material.name}</h3>
                  <p className="text-slate-600 text-sm mb-4 line-clamp-2">{material.description || 'Study resource for exam preparation'}</p>
                  <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                    <span className="text-slate-500 text-sm">{material.material_type || 'PDF'}</span>
                    <Link
                      href={`/study-materials/${material.id}`}
                      className="text-primary text-sm font-bold hover:underline flex items-center gap-1"
                    >
                      Download <Download className="w-4 h-4" />
                    </Link>
                  </div>
                </div>
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-slate-400">
                <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No study materials found</p>
              </div>
            )}
          </div>
        </div>

        {/* Scholarships Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Latest Scholarships</h2>
            <Link href="/scholarships" className="text-primary font-bold text-sm hover:underline">View All Scholarships</Link>
          </div>
          <p className="text-slate-600">Don't miss out on these opportunities</p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[
              { title: 'STEM Scholarship Award A', description: 'This prestigious stem scholarship scholarship provides assistance to talented students showing excellence in Medicine.', deadline: 'Invalid Date' },
              { title: 'Academic Scholarship Award C', description: 'This prestigious academic scholarship scholarship provides assistance to talented students showing excellence in Medicine.', deadline: 'Invalid Date' },
              { title: 'Need-Based Scholarship Award A', description: 'This prestigious need-based scholarship scholarship provides assistance to talented students showing excellence in Medicine.', deadline: 'Invalid Date' },
            ].map((scholarship, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition">
                <div className="w-12 h-12 rounded-xl bg-amber-50 flex items-center justify-center mb-4">
                  <Award className="w-6 h-6 text-amber-600" />
                </div>
                <h3 className="font-bold text-slate-900 mb-2">{scholarship.title}</h3>
                <p className="text-slate-600 text-sm mb-4 line-clamp-3">{scholarship.description}</p>
                <div className="flex items-center justify-between pt-4 border-t border-slate-100">
                  <span className="text-slate-500 text-sm">Deadline: {scholarship.deadline}</span>
                  <Link href="/scholarships" className="text-primary text-sm font-bold hover:underline">Apply Now</Link>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Study Blog Section */}
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Study Tips & News</h2>
            <Link href="/blog" className="text-primary font-bold text-sm hover:underline">Read Our Blog</Link>
          </div>
          <p className="text-slate-600">Insights to help you succeed in your exams</p>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              { title: 'Understanding React Server Components in 5 Minutes', subtitle: 'Understanding React Server Components in 5 Minutes', description: 'A simple breakdown of the latest tech trend...' },
              { title: '10 VS Code Extensions Every Developer Needs', subtitle: '10 VS Code Extensions Every Developer Needs', description: 'Boost your productivity with these must-have extensions...' },
            ].map((post, i) => (
              <div key={i} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-lg transition group">
                <h3 className="font-bold text-slate-900 mb-2 group-hover:text-primary transition">{post.title}</h3>
                <p className="text-slate-500 text-sm mb-4">{post.description}</p>
                <Link href="/blog" className="text-primary text-sm font-bold hover:underline flex items-center gap-1">
                  Read More <ChevronRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>
        </div>

        {/* Testimonials Section */}
        <div className="bg-gradient-to-br from-slate-900 to-slate-800 rounded-3xl p-8 lg:p-12 text-white">
          <div className="max-w-3xl mb-8">
            <h2 className="text-3xl lg:text-4xl font-extrabold mb-4">What Our Students Say</h2>
            <p className="text-slate-300 text-lg">Join thousands of students who have improved their grades and confidence with our platform</p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white/10 backdrop-blur-md p-6 rounded-2xl border border-white/10">
                <div className="flex items-center gap-1 mb-4">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className="w-4 h-4 fill-amber-400 text-amber-400" />
                  ))}
                </div>
                <p className="text-white/90 mb-4">Ofijan helped me prepare for my exit exams and I scored excellent grades. The practice questions were very similar to the actual exam!</p>
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/20 flex items-center justify-center">
                    <UserIcon className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="font-bold text-white">Student {i}</p>
                    <p className="text-white/60 text-sm">Grade 12 Student</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="bg-white p-8 lg:p-12 rounded-3xl border border-slate-100 shadow-sm">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-primary flex items-center justify-center">
                  <BookOpen className="w-6 h-6 text-white" />
                </div>
                <span className="text-xl font-bold text-slate-900">Ofijan</span>
              </div>
              <p className="text-slate-600 text-sm mb-4">Ethiopia's Ultimate Online Exam Bank. Prepare with confidence using our expertly curated questions for national exit exams.</p>
            </div>
            
            <div>
              <h4 className="font-bold text-slate-900 mb-4">Quick Links</h4>
              <ul className="space-y-2">
                <li><Link href="/" className="text-slate-600 hover:text-primary transition text-sm">Home</Link></li>
                <li><Link href="/about" className="text-slate-600 hover:text-primary transition text-sm">About</Link></li>
                <li><Link href="/student/exam" className="text-slate-600 hover:text-primary transition text-sm">Exams</Link></li>
                <li><Link href="/scholarships" className="text-slate-600 hover:text-primary transition text-sm">Scholarships</Link></li>
                <li><Link href="/student/leaderboard" className="text-slate-600 hover:text-primary transition text-sm">Leaderboard</Link></li>
                <li><Link href="/pricing" className="text-slate-600 hover:text-primary transition text-sm">Pricing</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-slate-900 mb-4">Exam Categories</h4>
              <ul className="space-y-2">
                <li><Link href="/student/exams/grade-8" className="text-slate-600 hover:text-primary transition text-sm">Grade 8</Link></li>
                <li><Link href="/student/exams/coc" className="text-slate-600 hover:text-primary transition text-sm">COC</Link></li>
                <li><Link href="/student/exams/exit-exam" className="text-slate-600 hover:text-primary transition text-sm">Exit Exam</Link></li>
                <li><Link href="/student/exams/job-exam" className="text-slate-600 hover:text-primary transition text-sm">Job Exam</Link></li>
                <li><Link href="/student/exams/gat" className="text-slate-600 hover:text-primary transition text-sm">GAT</Link></li>
                <li><Link href="/student/exams/grade-12-social" className="text-slate-600 hover:text-primary transition text-sm">grade 12 social</Link></li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-bold text-slate-900 mb-4">Connect With Us</h4>
              <div className="flex gap-3">
                <a href="#" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition">
                  <MessageSquare className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition">
                  <Facebook className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition">
                  <Youtube className="w-5 h-5" />
                </a>
                <a href="#" className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center hover:bg-primary hover:text-white transition">
                  <Music className="w-5 h-5" />
                </a>
              </div>
              <div className="mt-6">
                <h4 className="font-bold text-slate-900 mb-4">Support</h4>
                <ul className="space-y-2">
                  <li><Link href="/privacy" className="text-slate-600 hover:text-primary transition text-sm">Privacy Policy</Link></li>
                  <li><Link href="/terms" className="text-slate-600 hover:text-primary transition text-sm">Terms of Service</Link></li>
                </ul>
              </div>
            </div>
          </div>
          
          <div className="pt-8 border-t border-slate-200 text-center">
            <p className="text-slate-600 text-sm">© 2026 Ofijan. All rights reserved.</p>
            <p className="text-slate-500 text-xs mt-2">Empowering Ethiopian students through quality exam preparation.</p>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}

