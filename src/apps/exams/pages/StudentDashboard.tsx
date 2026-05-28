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
  Lock
} from 'lucide-react';

// Dynamic imports for heavy libraries
import { motion } from 'framer-motion';

const AreaChart = dynamic(() => import('recharts').then(mod => mod.AreaChart), { ssr: false }) as any;
const Area = dynamic(() => import('recharts').then(mod => mod.Area), { ssr: false }) as any;
const XAxis = dynamic(() => import('recharts').then(mod => mod.XAxis), { ssr: false }) as any;
const YAxis = dynamic(() => import('recharts').then(mod => mod.YAxis), { ssr: false }) as any;
const CartesianGrid = dynamic(() => import('recharts').then(mod => mod.CartesianGrid), { ssr: false }) as any;
const Tooltip = dynamic(() => import('recharts').then(mod => mod.Tooltip), { ssr: false }) as any;
const ResponsiveContainer = dynamic(() => import('recharts').then(mod => mod.ResponsiveContainer), { ssr: false }) as any;
const BarChart = dynamic(() => import('recharts').then(mod => mod.BarChart), { ssr: false }) as any;
const Bar = dynamic(() => import('recharts').then(mod => mod.Bar), { ssr: false }) as any;
const Cell = dynamic(() => import('recharts').then(mod => mod.Cell), { ssr: false }) as any;
import StudentLayout from '@shared/components/StudentLayout';
import AdBanner from '@shared/components/AdBanner';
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
  
  const stats: StudentDashboardData | null = dashboardData ? {
    stats: {
      totalExamsTaken: dashboardData.stats.total_exams_taken || 0,
      averageScore: dashboardData.stats.average_score || 0,
      gamingPoints: dashboardData.stats.current_rank || 0,
      availableExams: dashboardData.recommended_exams?.length || 0,
    },
    recent_attempts: dashboardData.recent_attempts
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

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: { 
      opacity: 1,
      transition: { staggerChildren: 0.1 }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <StudentLayout>
      <motion.div 
        initial="hidden"
        animate="visible"
        variants={containerVariants}
        className="space-y-8 pb-10"
      >
        {/* Top Banner Ad */}
        <AdBanner position="top" />

        {/* Hero Section - Personalized Welcome */}
        <motion.div 
          variants={itemVariants}
          className="relative overflow-hidden rounded-3xl bg-slate-900 text-white p-8 lg:p-12"
        >
          {/* Background Decorative Elements */}
          <div className="absolute top-0 right-0 -translate-y-1/2 translate-x-1/4 w-96 h-96 bg-primary/20 blur-3xl rounded-full"></div>
          <div className="absolute bottom-0 left-0 translate-y-1/2 -translate-x-1/4 w-64 h-64 bg-indigo-500/20 blur-3xl rounded-full"></div>
          
          <div className="relative z-10 flex flex-col lg:flex-row items-center justify-between gap-8">
            <div className="max-w-2xl text-center lg:text-left">
              <motion.span 
                initial={{ opacity: 0, scale: 0.8 }}
                animate={{ opacity: 1, scale: 1 }}
                className="inline-block px-4 py-1.5 rounded-full bg-white/10 backdrop-blur-md text-sm font-medium mb-4 border border-white/20"
              >
                Welcome back, {userProfile?.name?.split(' ')[0] || 'Scholar'}! 👋
              </motion.span>
              <h1 className="text-4xl lg:text-5xl font-extrabold mb-4 leading-tight">
                Your Academic Journey <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">Continues Here.</span>
              </h1>
              <p className="text-slate-300 text-lg mb-8 max-w-lg">
                You've completed {totalExamsTaken} exams this week. Keep up the momentum to reach your goal of 1000 gaming points!
              </p>
              <div className="flex flex-wrap items-center gap-4 justify-center lg:justify-start">
                <Link
                  href="/student/exam"
                  className="px-8 py-3 bg-white text-slate-900 rounded-xl font-bold hover:bg-slate-100 transition shadow-xl shadow-white/10 inline-flex items-center gap-2 group"
                >
                  Start Practice
                  <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition" />
                </Link>
                <Link
                  href="/student/leaderboard"
                  className="px-8 py-3 bg-white/10 backdrop-blur-md border border-white/20 text-white rounded-xl font-bold hover:bg-white/20 transition inline-flex items-center gap-2"
                >
                  <Trophy className="w-5 h-5" />
                  View Leaderboard
                </Link>
              </div>
            </div>
            
            {/* Visual Stats Widget */}
            <div className="flex-shrink-0 w-full lg:w-auto">
              <div className="bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-3xl grid grid-cols-2 gap-6 min-w-[300px]">
                <div className="space-y-1">
                  <p className="text-slate-400 text-sm">Study XP</p>
                  <p className="text-2xl font-bold">{gamingPoints * 10} XP</p>
                </div>
                <div className="space-y-1">
                  <p className="text-slate-400 text-sm">Level</p>
                  <p className="text-2xl font-bold text-emerald-400">Pro Lvl 4</p>
                </div>
                <div className="col-span-2">
                  <div className="flex justify-between text-xs mb-1.5">
                    <span className="text-slate-400">Level Progress</span>
                    <span className="text-white">75%</span>
                  </div>
                  <div className="w-full bg-white/5 h-1.5 rounded-full overflow-hidden">
                    <motion.div 
                      initial={{ width: 0 }}
                      animate={{ width: '75%' }}
                      transition={{ duration: 1.5, ease: "easeOut" }}
                      className="h-full bg-gradient-to-r from-blue-500 to-emerald-500"
                    ></motion.div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </motion.div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            { label: 'Exams Available', value: availableExams, icon: BookOpen, bg: 'bg-blue-50', text: 'text-blue-600', link: '/student/exam' },
            { label: 'Gaming Points', value: gamingPoints, icon: Award, bg: 'bg-amber-50', text: 'text-amber-600', link: '/student/leaderboard' },
            { label: 'Avg. Accuracy', value: `${averageScore}%`, icon: Target, bg: 'bg-emerald-50', text: 'text-emerald-600', link: '/student/exam' },
            { label: 'Active Streak', value: '5 Days', icon: Zap, bg: 'bg-orange-50', text: 'text-orange-600', link: '#' },
          ].map((stat, i) => (
            <motion.div
              key={i}
              variants={itemVariants}
              whileHover={{ y: -5 }}
              className="bg-white rounded-3xl p-6 border border-slate-100 shadow-sm hover:shadow-xl hover:shadow-slate-200/50 transition duration-300"
            >
              <div className="flex items-start justify-between mb-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${stat.bg}`}>
                  <stat.icon className={`w-6 h-6 ${stat.text}`} />
                </div>
                {stat.link !== '#' && (
                  <Link href={stat.link} className="p-2 hover:bg-slate-50 rounded-full transition">
                    <ChevronRight className="w-4 h-4 text-slate-400" />
                  </Link>
                )}
              </div>
              <p className="text-slate-500 text-sm font-medium">{stat.label}</p>
              <h3 className="text-2xl font-bold text-slate-900 mt-1">{stat.value}</h3>
            </motion.div>
          ))}
        </div>

        {/* Main Sections Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left: Analytics & Recent Activity */}
          <div className="lg:col-span-2 space-y-8">
            {/* Performance Chart */}
            <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
              <div className="flex items-center justify-between mb-8">
                <div>
                  <h2 className="text-xl font-bold text-slate-900">Weekly Performance</h2>
                  <p className="text-slate-500 text-sm">Your study habits over the last 7 days</p>
                </div>
                <div className="flex gap-2">
                  <button className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-lg">Study</button>
                  <button className="px-3 py-1 text-slate-400 text-xs font-medium rounded-lg hover:bg-slate-50">Gaming</button>
                </div>
              </div>
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={activityData}>
                    <defs>
                      <linearGradient id="colorScore" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#594fb6" stopOpacity={0.1}/>
                        <stop offset="95%" stopColor="#594fb6" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fill: '#64748b', fontSize: 12 }}
                      dy={10}
                    />
                    <YAxis 
                      hide={true}
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="score" 
                      stroke="#594fb6" 
                      strokeWidth={3}
                      fillOpacity={1} 
                      fill="url(#colorScore)" 
                      animationDuration={2000}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </motion.div>

            {/* Recent Attempts Table-like UI */}
            <motion.div variants={itemVariants} className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
              <div className="p-6 border-b border-slate-50 flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900">Recent Activity</h2>
                <Link href="/student/exam" className="text-primary text-sm font-bold hover:underline">View All</Link>
              </div>
              <div className="divide-y divide-slate-50">
                {recentExams.length > 0 ? recentExams.map((exam) => (
                  <div key={exam.id} className="p-6 hover:bg-slate-50/50 transition group">
                    <div className="flex items-center gap-4">
                      <div className="w-12 h-12 rounded-2xl bg-slate-50 flex items-center justify-center text-slate-400 group-hover:bg-primary/10 group-hover:text-primary transition">
                        <Calendar className="w-5 h-5" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-bold text-slate-900 group-hover:text-primary transition">{exam.name}</h3>
                        <p className="text-slate-500 text-sm">{exam.date} • {exam.status}</p>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-black text-slate-900">{exam.score}%</div>
                        <div className="flex gap-0.5">
                          {[...Array(5)].map((_, i) => (
                            <div key={i} className={`w-1.5 h-1.5 rounded-full ${i < Math.floor(exam.score / 20) ? 'bg-amber-400' : 'bg-slate-200'}`}></div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                )) : (
                  <div className="p-12 text-center text-slate-400">
                    <LayoutGrid className="w-12 h-12 mx-auto mb-4 opacity-20" />
                    <p>No recent exam attempts found.</p>
                  </div>
                )}
              </div>
            </motion.div>
          </div>

          {/* Right: Sidebar Content */}
          <div className="space-y-8">
            {/* Quick Actions / Daily Tasks */}
            <motion.div variants={itemVariants} className="bg-slate-900 rounded-3xl p-6 text-white overflow-hidden relative">
               <div className="absolute top-0 right-0 p-4 opacity-10">
                 <Zap className="w-24 h-24" />
               </div>
               <h3 className="text-lg font-bold mb-4 relative z-10">Daily Quests</h3>
               <div className="space-y-4 relative z-10">
                 {dailyQuizzes.length > 0 ? dailyQuizzes.slice(0, 3).map((quiz, i) => (
                   <Link 
                     key={quiz.id || i} 
                     href={`/student/exam/${quiz.id}/gaming`}
                     className="flex items-center gap-3 group/quest"
                   >
                     <div className="w-5 h-5 rounded-md border border-white/20 flex items-center justify-center group-hover/quest:border-primary transition">
                       <Zap className="w-3 h-3 text-white/50 group-hover/quest:text-primary" />
                     </div>
                     <span className="text-sm text-white group-hover/quest:text-primary transition truncate">{quiz.exam_title || quiz.name}</span>
                   </Link>
                 )) : (
                   <>
                     {[
                       { task: 'Complete 1 Exam', done: stats?.stats?.totalExamsTaken ? stats.stats.totalExamsTaken > 0 : false },
                       { task: 'Score > 80% on any test', done: stats?.stats?.averageScore ? stats.stats.averageScore > 80 : false },
                       { task: 'Play 2 Games', done: false },
                     ].map((t, i) => (
                       <div key={i} className="flex items-center gap-3">
                         <div className={`w-5 h-5 rounded-md flex items-center justify-center ${t.done ? 'bg-emerald-500' : 'border border-white/20'}`}>
                           {t.done && <ChevronRight className="w-3 h-3 text-white" />}
                         </div>
                         <span className={`text-sm ${t.done ? 'text-white/50 line-through' : 'text-white'}`}>{t.task}</span>
                       </div>
                     ))}
                   </>
                 )}
               </div>
               <Link
                 href="/student/exam"
                 className="w-full mt-6 py-3 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl text-sm font-bold transition block text-center"
               >
                 {dailyQuizzes.length > 0 ? 'Start Today\'s Quiz' : 'Browse Exams'}
               </Link>
            </motion.div>

            {/* Leaderboard Preview – Premium only */}
            {user?.is_premium ? (
              <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-slate-900">Hall of Fame</h3>
                  <Trophy className="w-5 h-5 text-amber-500" />
                </div>
                <div className="space-y-4">
                  {(topPlayers.length > 0 ? topPlayers.slice(0, 3) : [
                    { rank: 1, name: 'Abebe Bikila', points: 1250, badge: '🏆' },
                    { rank: 2, name: 'Sara Jones', points: 1100, badge: '🥈' },
                    { rank: 3, name: 'Daniel K.', points: 950, badge: '🥉' },
                  ]).map((player, idx) => (
                    <div key={idx} className="flex items-center gap-4 p-2 rounded-2xl hover:bg-slate-50 transition">
                      <div className="relative">
                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-lg">
                          {idx === 0 ? '🤴' : idx === 1 ? '👩‍🎓' : '👨‍🎓'}
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-white shadow-sm rounded-full flex items-center justify-center text-[10px]">
                          {player.badge || (idx + 1)}
                        </div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-slate-900 text-sm truncate">{player.name}</p>
                        <p className="text-slate-500 text-xs font-medium">{player.points} Points</p>
                      </div>
                    </div>
                  ))}
                </div>
                <Link
                  href="/student/leaderboard"
                  className="mt-6 block text-center py-2.5 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-slate-100 transition"
                >
                  Full Leaderboard
                </Link>
              </motion.div>
            ) : (
              <motion.div variants={itemVariants} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h3 className="font-bold text-slate-900">Leaderboard</h3>
                  <Crown className="w-5 h-5 text-amber-500" />
                </div>
                <div className="text-center py-6">
                  <Lock className="w-10 h-10 text-slate-300 mx-auto mb-3" />
                  <p className="text-sm text-slate-500 mb-4">Premium feature. Upgrade to see the leaderboard.</p>
                  <Link
                    href="/student/premium"
                    className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl text-sm font-bold hover:bg-primary-dark transition"
                  >
                    <Crown className="w-4 h-4" />
                    Go Premium
                  </Link>
                </div>
              </motion.div>
            )}

            {/* Premium CTA – hide if already premium */}
            {!user?.is_premium && (
              <motion.div 
                variants={itemVariants}
                className="bg-gradient-to-br from-indigo-600 to-primary rounded-3xl p-6 text-white shadow-lg shadow-primary/20"
              >
                <div className="bg-white/20 w-10 h-10 rounded-xl flex items-center justify-center mb-4">
                  <Star className="w-5 h-5 fill-white" />
                </div>
                <h3 className="text-lg font-bold mb-2">Upgrade to Premium</h3>
                <p className="text-white/80 text-sm mb-4">
                  Get unlimited attempts, detailed AI explanations, and exclusive gaming modes.
                </p>
                <Link
                  href="/student/premium"
                  className="block text-center py-3 bg-white text-primary rounded-xl font-bold text-sm hover:shadow-lg transition"
                >
                  Go Premium
                </Link>
              </motion.div>
            )}

          </div>
        </div>

        {/* Recommended Exams */}
        <motion.div variants={itemVariants} className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-2xl font-bold text-slate-900">Recommended for You</h2>
            <Link href="/student/exam" className="text-primary font-bold text-sm hover:underline">Explore More</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {recommendedExams.map((exam, i) => (
              <motion.div
                key={exam.id || i}
                whileHover={{ y: -5 }}
                className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition duration-300 group"
              >
                <div className="flex justify-between items-start mb-4">
                  <div className="px-3 py-1 bg-primary/5 text-primary text-[10px] font-bold uppercase tracking-wider rounded-full">
                    {typeof exam.category === 'object' ? (exam.category as any).name : (exam.category || 'General')}
                  </div>
                  {(exam.is_premium || (exam as any).isPremium) && <Star className="w-4 h-4 text-amber-400 fill-amber-400" />}
                </div>
                <h3 className="text-lg font-bold text-slate-900 mb-2 group-hover:text-primary transition">{exam.exam_title || (exam as any).name || 'Untitled Exam'}</h3>
                <div className="flex items-center gap-4 text-slate-400 text-xs mb-6">
                  <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> {exam.duration || 60}m</span>
                  <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {exam.totalQuestions || 20} Qs</span>
                </div>
                <Link
                  href={`/student/exam/${exam.id}/select-mode`}
                  className="w-full py-2.5 bg-slate-50 text-slate-900 text-sm font-bold rounded-xl flex items-center justify-center gap-2 group-hover:bg-primary group-hover:text-white transition"
                >
                  Start Now
                  <ChevronRight className="w-4 h-4" />
                </Link>
              </motion.div>
            ))}
          </div>
        </motion.div>

        {/* Bottom CTAs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <motion.div 
            variants={itemVariants}
            className="group relative overflow-hidden rounded-3xl bg-rose-500 p-6 text-white"
          >
            <div className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 opacity-10 group-hover:scale-110 transition duration-500">
              <Heart className="w-48 h-48" />
            </div>
            <h3 className="text-xl font-bold mb-2 relative z-10">Success Story?</h3>
            <p className="text-rose-50 text-sm mb-6 relative z-10 max-w-xs">
              Share your achievement and inspire thousands of other students.
            </p>
            <Link
              href="/student/testimony"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-white/20 backdrop-blur-md border border-white/20 rounded-xl font-bold text-sm hover:bg-white/30 transition relative z-10"
            >
              Post Testimony
              <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>

          <motion.div 
            variants={itemVariants}
            className="group relative overflow-hidden rounded-3xl bg-blue-600 p-6 text-white"
          >
            <div className="absolute top-0 right-0 translate-x-1/4 -translate-y-1/4 opacity-10 group-hover:scale-110 transition duration-500">
              <Trophy className="w-48 h-48" />
            </div>
            <h3 className="text-xl font-bold mb-2 relative z-10">Leaderboard</h3>
            <p className="text-blue-50 text-sm mb-6 relative z-10 max-w-xs">
              See how you rank against other students and climb to the top!
            </p>
            <Link
              href="/student/leaderboard"
              className="inline-flex items-center gap-2 px-6 py-2.5 bg-white/20 backdrop-blur-md border border-white/20 rounded-xl font-bold text-sm hover:bg-white/30 transition relative z-10"
            >
              View Rankings
              <ChevronRight className="w-4 h-4" />
            </Link>
          </motion.div>
        </div>
      </motion.div>
    </StudentLayout>
  );
}

