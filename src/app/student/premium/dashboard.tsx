"use client";

import { useState, useEffect } from "react";
import { Crown, Calendar, CheckCircle, TrendingUp, BookOpen, Gamepad2, FileText, Star, Clock, Award, Target, Zap } from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import Navbar from "@shared/components/Navbar";
import Footer from "@shared/components/Footer";
import { apiClient } from "@shared/lib/apiClient";
import Loader from "@shared/components/Loader";

export default function PremiumStudentDashboard() {
  const { user, isLoggedIn } = useAuth();
  const [loading, setLoading] = useState(true);
  const [subscriptionData, setSubscriptionData] = useState<any>(null);
  const [stats, setStats] = useState({
    totalExams: 0,
    averageScore: 0,
    studyTime: 0,
    questionsAnswered: 0,
  });

  useEffect(() => {
    const fetchPremiumData = async () => {
      try {
        setLoading(true);
        // Fetch subscription data
        const subscriptionResponse = await apiClient.payment.getMyPayments();
        if (subscriptionResponse.payments?.data) {
          const approvedPayments = subscriptionResponse.payments.data.filter(
            (p: any) => p.status === "approved"
          );
          if (approvedPayments.length > 0) {
            setSubscriptionData(approvedPayments[0]);
          }
        }

        // Fetch dashboard stats
        const dashboardResponse = await apiClient.student.getDashboard();
        if (dashboardResponse.stats) {
          setStats({
            totalExams: dashboardResponse.stats.total_exams_taken || 0,
            averageScore: dashboardResponse.stats.average_score || 0,
            studyTime: Number(dashboardResponse.stats.time_spent) || 0,
            questionsAnswered: 0, // Will be calculated separately
          });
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
          <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-8 mb-8 text-white">
            <div className="flex items-center justify-between">
              <div>
                <div className="flex items-center gap-3 mb-2">
                  <Crown className="w-8 h-8 text-yellow-300" />
                  <h1 className="text-3xl font-bold">Premium Dashboard</h1>
                </div>
                <p className="text-purple-100">Welcome back, {user?.name}!</p>
              </div>
              <div className="text-right">
                <div className="text-sm text-purple-200 mb-1">Subscription Status</div>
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
              <Star className="w-5 h-5 text-yellow-500" />
              Your Subscription
            </h2>
            <div className="grid md:grid-cols-3 gap-6">
              <div className="bg-purple-50 rounded-xl p-4">
                <div className="text-sm text-purple-600 mb-1">Current Plan</div>
                <div className="text-2xl font-bold text-purple-900">
                  {subscriptionData?.plan?.name || "Premium"}
                </div>
              </div>
              <div className="bg-blue-50 rounded-xl p-4">
                <div className="text-sm text-blue-600 mb-1">Days Remaining</div>
                <div className="text-2xl font-bold text-blue-900 flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  {daysRemaining > 0 ? `${daysRemaining} days` : "Expired"}
                </div>
              </div>
              <div className="bg-green-50 rounded-xl p-4">
                <div className="text-sm text-green-600 mb-1">Plan Price</div>
                <div className="text-2xl font-bold text-green-900">
                  {subscriptionData?.plan?.price || "0"} ETB
                </div>
              </div>
            </div>
          </div>

          {/* Stats Grid */}
          <div className="grid md:grid-cols-4 gap-6 mb-8">
            <div className="bg-white rounded-2xl shadow-sm p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-purple-600" />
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
              <Zap className="w-5 h-5 text-yellow-500" />
              Premium Features
            </h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <Gamepad2 className="w-5 h-5 text-purple-600" />
                  <h3 className="font-semibold text-gray-900">Gaming Mode</h3>
                </div>
                <p className="text-sm text-gray-600">Play exams in gaming mode for all exams</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <FileText className="w-5 h-5 text-blue-600" />
                  <h3 className="font-semibold text-gray-900">Real Exams</h3>
                </div>
                <p className="text-sm text-gray-600">Access to real exam simulations</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <TrendingUp className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-900">Advanced Analytics</h3>
                </div>
                <p className="text-sm text-gray-600">Detailed performance insights</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <Award className="w-5 h-5 text-yellow-600" />
                  <h3 className="font-semibold text-gray-900">Unlimited Access</h3>
                </div>
                <p className="text-sm text-gray-600">No daily limits on questions</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <Star className="w-5 h-5 text-purple-600" />
                  <h3 className="font-semibold text-gray-900">Premium Content</h3>
                </div>
                <p className="text-sm text-gray-600">Exclusive premium quiz content</p>
              </div>

              <div className="border border-gray-200 rounded-xl p-4 hover:border-purple-300 transition">
                <div className="flex items-center gap-3 mb-2">
                  <CheckCircle className="w-5 h-5 text-green-600" />
                  <h3 className="font-semibold text-gray-900">Priority Support</h3>
                </div>
                <p className="text-sm text-gray-600">Fast customer support</p>
              </div>
            </div>
          </div>

          {/* Quick Actions */}
          <div className="bg-white rounded-2xl shadow-sm p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Quick Actions</h2>
            <div className="grid md:grid-cols-3 gap-4">
              <a
                href="/student/exam"
                className="flex items-center gap-3 p-4 bg-purple-50 rounded-xl hover:bg-purple-100 transition"
              >
                <BookOpen className="w-5 h-5 text-purple-600" />
                <span className="font-medium text-gray-900">Browse Exams</span>
              </a>
              <a
                href="/student/premium/status"
                className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl hover:bg-blue-100 transition"
              >
                <Calendar className="w-5 h-5 text-blue-600" />
                <span className="font-medium text-gray-900">View Subscription</span>
              </a>
              <a
                href="/student/profile"
                className="flex items-center gap-3 p-4 bg-green-50 rounded-xl hover:bg-green-100 transition"
              >
                <Star className="w-5 h-5 text-green-600" />
                <span className="font-medium text-gray-900">Update Profile</span>
              </a>
            </div>
          </div>
        </div>
      </div>
      <Footer />
    </div>
  );
}
