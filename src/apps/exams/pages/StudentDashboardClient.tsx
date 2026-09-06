"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, GraduationCap, Award, Target, Briefcase, Gamepad2, ChevronRight, TrendingUp, Clock, Trophy } from "lucide-react";
import type { HomepageViewModel } from "@apps/home/lib/homeTypes";
import StudentDashboardPromoWrapper from "./StudentDashboardPromoWrapper";
import PendingPaymentBanner from "@shared/components/PendingPaymentBanner";
import QuizDashboardCard from "@shared/components/QuizDashboardCard";
import { apiClient } from "@shared/lib/apiClient";
import { useAuth } from "@shared/contexts/AuthContext";

interface StudentDashboardClientProps {
  data: HomepageViewModel;
}

export default function StudentDashboardClient({
  data,
}: StudentDashboardClientProps) {
  const { user } = useAuth();
  const [categories, setCategories] = useState<any[]>([]);
  const [stats, setStats] = useState({ examsTaken: 0, averageScore: 0, quizzesCompleted: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [catRes, statsRes] = await Promise.allSettled([
          apiClient.index.getCategories(),
          apiClient.student.getPerformanceOverview(),
        ]);

        if (catRes.status === "fulfilled") {
          const cats = (catRes.value.data || []).filter((c: any) => {
            const slug = (c.slug || "").toLowerCase();
            return !["real-exam", "weekly-quiz", "monthly-quiz"].includes(slug);
          });
          setCategories(cats.slice(0, 6));
        }

        if (statsRes.status === "fulfilled" && statsRes.value?.data?.overview) {
          const overview = statsRes.value.data.overview;
          setStats({
            examsTaken: overview.total_attempts || 0,
            averageScore: overview.overall_accuracy || 0,
            quizzesCompleted: overview.total_attempts || 0,
          });
        }
      } catch (e) {
        console.warn("Dashboard fetch error:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const iconMap: Record<string, any> = {
    "exit-exam": GraduationCap,
    "grade-6": BookOpen,
    "grade-8": BookOpen,
    "grade-12": Award,
    "grade-12-natural": Award,
    "grade-12-social": Award,
    coc: Target,
    gat: Target,
    "job-exam": Briefcase,
    quiz: Gamepad2,
  };

  return (
    <StudentDashboardPromoWrapper>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        {/* Welcome Header */}
        <div className="bg-gradient-to-r from-[#594fb6] to-[#7c6dd8] text-white py-8 px-4">
          <div className="max-w-6xl mx-auto">
            <h1 className="text-2xl md:text-3xl font-bold mb-2">
              Welcome back, {user?.name || "Student"}! 👋
            </h1>
            <p className="text-purple-100">Continue your learning journey</p>
          </div>
        </div>

        <div className="max-w-6xl mx-auto px-4 py-6 space-y-6">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.examsTaken}</p>
                  <p className="text-sm text-gray-500">Exams Taken</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-green-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{Math.round(stats.averageScore)}%</p>
                  <p className="text-sm text-gray-500">Avg Score</p>
                </div>
              </div>
            </div>
            <div className="bg-white rounded-xl shadow-sm p-4 border border-gray-100 col-span-2 md:col-span-1">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-orange-600" />
                </div>
                <div>
                  <p className="text-2xl font-bold text-gray-900">{stats.quizzesCompleted}</p>
                  <p className="text-sm text-gray-500">Quizzes Done</p>
                </div>
              </div>
            </div>
          </div>

          {/* Pending Payment */}
          <PendingPaymentBanner />

          {/* Quiz Card */}
          <QuizDashboardCard />

          {/* Exam Categories */}
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-xl font-bold text-gray-900">Exam Categories</h2>
              <Link href="/exams" className="text-purple-600 hover:text-purple-700 text-sm font-medium flex items-center gap-1">
                View All <ChevronRight className="w-4 h-4" />
              </Link>
            </div>
            {loading ? (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="bg-white rounded-xl p-4 animate-pulse">
                    <div className="h-8 bg-gray-200 rounded w-8 mb-2" />
                    <div className="h-4 bg-gray-200 rounded w-2/3" />
                  </div>
                ))}
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                {categories.map((cat) => {
                  const slug = (cat.slug || cat.name || "").toLowerCase().replace(/\s+/g, "-");
                  const Icon = iconMap[slug] || BookOpen;
                  return (
                    <Link
                      key={cat.id}
                      href={`/exams/${slug}`}
                      className="bg-white rounded-xl p-4 shadow-sm border border-gray-100 hover:shadow-md hover:border-purple-200 transition-all"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                          <Icon className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                          <p className="font-medium text-gray-900 text-sm">{cat.name || slug}</p>
                          <p className="text-xs text-gray-500">Browse exams</p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Quick Links */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Link href="/quizzes" className="bg-gradient-to-br from-orange-500 to-red-500 rounded-xl p-4 text-white hover:shadow-lg transition-shadow">
              <Gamepad2 className="w-6 h-6 mb-2" />
              <p className="font-bold">Quizzes</p>
              <p className="text-xs text-orange-100">Compete & earn XP</p>
            </Link>
            <Link href="/student/study-plan" className="bg-gradient-to-br from-blue-500 to-cyan-500 rounded-xl p-4 text-white hover:shadow-lg transition-shadow">
              <Clock className="w-6 h-6 mb-2" />
              <p className="font-bold">Study Plan</p>
              <p className="text-xs text-blue-100">Plan your studies</p>
            </Link>
            <Link href="/short-notes" className="bg-gradient-to-br from-green-500 to-emerald-500 rounded-xl p-4 text-white hover:shadow-lg transition-shadow">
              <BookOpen className="w-6 h-6 mb-2" />
              <p className="font-bold">Short Notes</p>
              <p className="text-xs text-green-100">Quick revision</p>
            </Link>
            <Link href="/student/performance" className="bg-gradient-to-br from-purple-500 to-pink-500 rounded-xl p-4 text-white hover:shadow-lg transition-shadow">
              <TrendingUp className="w-6 h-6 mb-2" />
              <p className="font-bold">Performance</p>
              <p className="text-xs text-purple-100">Track progress</p>
            </Link>
          </div>
        </div>
      </div>
    </StudentDashboardPromoWrapper>
  );
}
