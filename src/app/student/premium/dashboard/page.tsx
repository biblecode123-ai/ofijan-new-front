"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Crown, Calendar, CheckCircle, TrendingUp, BookOpen, Gamepad2, FileText, Star, Clock, Award, Target, Zap, Trophy, Download, ArrowRight } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { apiClient } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";
import { paymentApi } from "@shared/lib/api";

export default function PremiumStudentDashboard() {
  const { user, isLoggedIn } = useAuth();
  const router = useRouter();

  // Redirect to login if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/login');
    }
  }, [isLoggedIn, router]);

  const [loading, setLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState<any>(null);
  const [plans, setPlans] = useState<any[]>([]);
  const [stats, setStats] = useState({
    totalExams: 0,
    averageScore: 0,
    studyTime: 0,
    questionsAnswered: 0,
  });
  const [studyMaterials, setStudyMaterials] = useState<any[]>([]);
  const [leaderboard, setLeaderboard] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);

  useEffect(() => {
    const fetchPremiumData = async () => {
      try {
        setLoading(true);

        // Fetch subscription data
        const subscriptionResponse = await paymentApi.getMyPayments();
        if (subscriptionResponse.payments?.data) {
          const approvedPayments = subscriptionResponse.payments.data.filter(
            (p: any) => p.status === "approved"
          );
          if (approvedPayments.length > 0) {
            setSubscriptionData(approvedPayments[0]);
          }
        }

        // Fetch plans
        const plansResponse = await paymentApi.getPlans();
        if (plansResponse.plans) {
          setPlans(plansResponse.plans);
        }

        // Fetch dashboard stats
        const dashboardResponse = await apiClient.student.getDashboard();
        if (dashboardResponse.stats) {
          setStats({
            totalExams: dashboardResponse.stats.total_exams_taken || 0,
            averageScore: dashboardResponse.stats.average_score || 0,
            studyTime: Number(dashboardResponse.stats.time_spent) || 0,
            questionsAnswered: 0,
          });
        }

        // Fetch study materials
        try {
          const materialsResponse = await fetch('/api/student/study-materials', {
            headers: {
              'Authorization': `Bearer ${localStorage.getItem('token')}`,
            },
          }).then(res => res.json());
          if (materialsResponse.data) {
            setStudyMaterials(materialsResponse.data);
          }
        } catch (err) {
          console.error("Failed to fetch study materials:", err);
        }

        // Fetch leaderboard
        try {
          const leaderboardResponse = await apiClient.leaderboard.getAllTime();
          if (leaderboardResponse.data) {
            setLeaderboard(leaderboardResponse.data);
          }
        } catch (err) {
          console.error("Failed to fetch leaderboard:", err);
        }

        // Fetch exam categories
        try {
          const categoriesResponse = await apiClient.student.getCategories();
          if (categoriesResponse.data) {
            setCategories(categoriesResponse.data);
          }
        } catch (err) {
          console.error("Failed to fetch categories:", err);
        }
      } catch (error) {
        console.error("Failed to fetch premium data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchPremiumData();
  }, []);

  const calculateDaysRemaining = (createdDate: string, durationDays: number) => {
    const created = new Date(createdDate);
    const expiry = new Date(created.getTime() + durationDays * 24 * 60 * 60 * 1000);
    const now = new Date();
    const diff = expiry.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  };

  if (!isLoggedIn) {
    return null;
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar isLoggedIn={isLoggedIn} />
        <div className="flex-1 pt-16">
          <div className="flex justify-center items-center min-h-96">
            <Loader />
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  const daysRemaining = subscriptionData?.plan?.duration_days
    ? calculateDaysRemaining(subscriptionData.created_at, Number(subscriptionData.plan.duration_days))
    : 0;

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 py-8">
          {/* Premium Header */}
          <div className="bg-gradient-to-r from-[#594fb6] to-[#463c9b] rounded-2xl p-8 mb-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Crown className="w-8 h-8 text-yellow-300" />
                  <h1 className="text-3xl font-bold">Premium Dashboard</h1>
                </div>
                <p className="text-[#594fb6]/80">Welcome back, {user?.name}!</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-[#594fb6]/80 mb-1">Subscription Status</div>
                <div className="flex items-center gap-2">
                  <CheckCircle className="w-5 h-5 text-green-300" />
                  <span className="text-xl font-semibold">Active</span>
                </div>
              </div>
            </div>
          </div>

          {/* Subscription Info */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
              <Star className="w-5 h-5 text-[#594fb6]" />
              Your Subscription
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-[#594fb6]/10 rounded-xl p-4">
                <div className="text-sm text-[#594fb6] mb-1">Current Plan</div>
                <div className="text-2xl font-bold text-gray-900">
                  {subscriptionData?.plan?.name || "Premium"}
                </div>
              </div>
              <div className="bg-blue-50 rounded-xl p-4">
                <div className="text-sm text-blue-600 mb-1">Days Remaining</div>
                <div className="text-2xl font-bold text-gray-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {daysRemaining > 0 ? `${daysRemaining} days` : "Expired"}
                </div>
              </div>
              <div className="bg-green-50 rounded-xl p-4">
                <div className="text-sm text-green-600 mb-1">Plan Price</div>
                <div className="text-2xl font-bold text-gray-900">
                  {subscriptionData?.plan?.price || "0"} ETB
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-[#594fb6]/10 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-[#594fb6]" />
                </div>
                <div className="text-sm text-gray-500">Exams Taken</div>
              </div>
              <div className="text-3xl font-bold text-gray-900">{stats.totalExams}</div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                </div>
                <div className="text-sm text-gray-500">Average Score</div>
              </div>
              <div className="text-3xl font-bold text-gray-900">{stats.averageScore}%</div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-blue-600" />
                </div>
                <div className="text-sm text-gray-500">Study Time</div>
              </div>
              <div className="text-3xl font-bold text-gray-900">{stats.studyTime}h</div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                  <Target className="w-5 h-5 text-orange-600" />
                </div>
                <div className="text-sm text-gray-500">Questions</div>
              </div>
              <div className="text-3xl font-bold text-gray-900">{stats.questionsAnswered}</div>
            </div>
          </div>

          {/* Premium Features */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Zap className="w-5 h-5 text-[#594fb6]" />
              Premium Features
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <Gamepad2 className="w-5 h-5 text-[#594fb6]" />
                  <h3 className="font-semibold text-gray-900">Gaming Mode</h3>
                </div>
                <p className="text-sm text-gray-600">Play exams in gaming mode for all exams</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Real Exams</h3>
                </div>
                <p className="text-sm text-gray-600">Access to real exam simulations</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-900">Advanced Analytics</h3>
                </div>
                <p className="text-sm text-gray-600">Detailed performance insights</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="w-5 h-5 text-[#594fb6]" />
                  <h3 className="font-semibold text-gray-900">Unlimited Access</h3>
                </div>
                <p className="text-sm text-gray-600">No daily limits on questions</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <Star className="w-5 h-5 text-[#594fb6]" />
                  <h3 className="font-semibold text-gray-900">Premium Content</h3>
                </div>
                <p className="text-sm text-gray-600">Exclusive premium quiz content</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-900">Priority Support</h3>
                </div>
                <p className="text-sm text-gray-600">Fast customer support</p>
              </div>
            </div>
          </div>

          {/* Study Materials Section */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-[#594fb6]" />
              Study Materials
            </h2>
            {studyMaterials.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {studyMaterials.slice(0, 6).map((material) => (
                  <div key={material.id} className="border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] transition">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 bg-[#594fb6]/10 rounded-lg flex items-center justify-center flex-shrink-0">
                        <FileText className="w-5 h-5 text-[#594fb6]" />
                      </div>
                      <div className="flex-1">
                        <h3 className="font-semibold text-gray-900 mb-1">{material.title}</h3>
                        <p className="text-sm text-gray-600 mb-2">{material.description}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500">
                          <Download className="w-3 h-3" />
                          <span>{material.download_count || 0} downloads</span>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No study materials available</p>
            )}
          </div>

          {/* Leaderboard Section */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-[#594fb6]" />
              Leaderboard
            </h2>
            {leaderboard.length > 0 ? (
              <div className="space-y-3">
                {leaderboard.slice(0, 5).map((entry, index) => (
                  <div key={entry.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold ${
                      index === 0 ? 'bg-yellow-400 text-white' :
                      index === 1 ? 'bg-gray-300 text-white' :
                      index === 2 ? 'bg-orange-400 text-white' :
                      'bg-gray-200 text-gray-700'
                    }`}>
                      {index + 1}
                    </div>
                    <div className="flex-1">
                      <div className="font-semibold text-gray-900">{entry.name || entry.user?.name}</div>
                    </div>
                    <div className="text-sm font-medium text-[#594fb6]">{entry.points || entry.score} pts</div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">Leaderboard data not available</p>
            )}
          </div>

          {/* Exam Categories Section */}
          <div className="bg-white rounded-2xl shadow-sm p-6 mb-8">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Target className="w-5 h-5 text-[#594fb6]" />
              Exam Categories
            </h2>
            {categories.length > 0 ? (
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                {categories.map((category) => {
                  // Match the slug convention used across the app (see
                  // StudentDashboard.tsx): prefer the API slug, else slugify the name.
                  const categorySlug = String(category.slug || category.name || "")
                    .toLowerCase()
                    .replace(/\s+/g, "-");
                  return (
                    <a
                      key={category.id}
                      href={`/student/exams/${categorySlug}`}
                      className="block border border-gray-200 rounded-xl p-4 hover:border-[#594fb6] hover:bg-[#594fb6]/5 transition"
                    >
                      <div className="font-semibold text-gray-900 mb-1">{category.name}</div>
                      <div className="text-sm text-gray-600">{category.description}</div>
                    </a>
                  );
                })}
              </div>
            ) : (
              <p className="text-gray-500 text-center py-4">No categories available</p>
            )}
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <a
                href="/student/exam"
                className="flex items-center gap-3 p-4 bg-[#594fb6]/10 rounded-xl hover:bg-[#594fb6]/20 transition"
              >
                <BookOpen className="w-5 h-5 text-[#594fb6]" />
                <span className="font-medium text-gray-900">Browse Exams</span>
                <ArrowRight className="w-4 h-4 text-[#594fb6] ml-auto" />
              </a>
              <a
                href="/student/premium/status"
                className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl hover:bg-blue-100 transition"
              >
                <Calendar className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-900">View Subscription</span>
                <ArrowRight className="w-4 h-4 text-blue-600 ml-auto" />
              </a>
              <a
                href="/student/profile"
                className="flex items-center gap-3 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition"
              >
                <Star className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900">Update Profile</span>
                <ArrowRight className="w-4 h-4 text-green-600 ml-auto" />
              </a>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
