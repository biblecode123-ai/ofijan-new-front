"use client";

import React from "react";
import { BookOpen, FileText, Layout, Users } from "lucide-react";
import type { HomepageStats } from "../lib/homeTypes";

interface Stat {
  id: string;
  label: string;
  value: number;
  icon: React.ReactNode;
  color: string;
}

export interface StatsSectionProps {
  /** Canonical totals from GET /api/v1/platform-stats. */
  platformStats?: HomepageStats;
}

const colorMap: Record<string, string> = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  green: "bg-green-50 text-green-600",
  orange: "bg-orange-50 text-orange-600",
};

const StatsSection: React.FC<StatsSectionProps> = ({ platformStats }) => {
  if (!platformStats) return null;

  const stats: Stat[] = [
    { id: "exams", label: "Total Exams", value: platformStats.examCount, icon: <FileText className="w-8 h-8" />, color: "blue" },
    { id: "questions", label: "Practice Questions", value: platformStats.questionCount, icon: <BookOpen className="w-8 h-8" />, color: "purple" },
    { id: "categories", label: "Exam Categories", value: platformStats.categoryCount, icon: <Layout className="w-8 h-8" />, color: "green" },
    { id: "students", label: "Active Students", value: platformStats.studentCount, icon: <Users className="w-8 h-8" />, color: "orange" },
  ].filter((stat) => Number.isFinite(stat.value) && stat.value > 0);

  if (stats.length === 0) return null;

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 gap-6 md:grid-cols-2 lg:grid-cols-4">
          {stats.map((stat) => (
            <div
              key={stat.id}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 group"
            >
              <div
                className={`w-14 h-14 ${colorMap[stat.color]} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}
              >
                {stat.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-4xl font-extrabold text-gray-900 leading-tight">
                  {stat.value.toLocaleString("en-US")}
                </h3>
                <p className="text-gray-600 font-semibold uppercase tracking-wide text-sm">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default StatsSection;
