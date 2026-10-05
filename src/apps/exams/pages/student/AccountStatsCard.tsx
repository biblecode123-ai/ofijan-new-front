"use client";

import { BookOpen, Target, Clock, Trophy, TrendingUp, Gamepad2 } from "lucide-react";

interface DashboardStats {
  member_since: string;
  total_exams: number;
  gaming_points: number;
  current_rank: number;
  total_exams_taken?: number;
  average_score?: number;
  time_spent?: number | string;
  questions_answered?: number;
  correct_answers?: number;
  study_streak?: number;
}

interface AccountStatsCardProps {
  dashboardStats: DashboardStats | null;
}

export default function AccountStatsCard({ dashboardStats }: AccountStatsCardProps) {
  const stats = [
    {
      label: "Exams Taken",
      value: dashboardStats?.total_exams_taken ?? dashboardStats?.total_exams ?? 0,
      icon: <BookOpen className="w-5 h-5" />,
      color: "bg-blue-100 text-blue-600",
    },
    {
      label: "Average Score",
      value: `${dashboardStats?.average_score ?? 0}%`,
      icon: <Target className="w-5 h-5" />,
      color: "bg-green-100 text-green-600",
    },
    {
      label: "Study Time",
      value: `${dashboardStats?.time_spent ?? 0}h`,
      icon: <Clock className="w-5 h-5" />,
      color: "bg-purple-100 text-purple-600",
    },
    {
      label: "Gaming Points",
      value: (dashboardStats?.gaming_points ?? 0).toLocaleString(),
      icon: <Gamepad2 className="w-5 h-5" />,
      color: "bg-amber-100 text-amber-600",
    },
  ];

  return (
    <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
      <h3 className="font-bold text-black mb-4 flex items-center gap-2">
        <TrendingUp className="w-5 h-5 text-primary" />
        Exam Statistics
      </h3>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 mb-4">
        {stats.map((stat) => (
          <div key={stat.label} className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center gap-2 mb-2">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${stat.color}`}>
                {stat.icon}
              </div>
              <span className="text-xs text-gray-500">{stat.label}</span>
            </div>
            <div className="text-xl font-bold text-gray-900">{stat.value}</div>
          </div>
        ))}
      </div>

      {/* Additional Info */}
      <div className="space-y-3 pt-4 border-t border-gray-100">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Member Since</span>
          <span className="text-sm font-semibold text-gray-900">{dashboardStats?.member_since || "—"}</span>
        </div>
        {dashboardStats?.study_streak !== undefined && dashboardStats.study_streak > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Study Streak</span>
            <span className="text-sm font-semibold text-primary flex items-center gap-1">
              🔥 {dashboardStats.study_streak} days
            </span>
          </div>
        )}
        {(dashboardStats?.total_exams_taken ?? dashboardStats?.total_exams ?? 0) > 0 && (
          <div className="flex items-center justify-between">
            <span className="text-sm text-gray-600">Questions Answered</span>
            <span className="text-sm font-semibold text-gray-900">
              {(dashboardStats?.questions_answered ?? 0).toLocaleString()}
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
