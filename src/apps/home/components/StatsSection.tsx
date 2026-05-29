"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, FileText, Layout, Users } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";
import type { HomepageStats } from "../lib/homeTypes";
import { mapPlatformStats } from "../lib/normalizeHomeData";

interface Stat {
  id: string;
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

export interface StatsSectionProps {
  /** Platform-wide totals from GET /api/homepage `stats` (preferred). */
  platformStats?: HomepageStats;
}

const DEFAULT_STATS: Stat[] = [
  {
    id: "exams",
    label: "Total Exams",
    value: "500+",
    icon: <FileText className="w-8 h-8" />,
    color: "blue",
  },
  {
    id: "questions",
    label: "Practice Questions",
    value: "25,000+",
    icon: <BookOpen className="w-8 h-8" />,
    color: "purple",
  },
  {
    id: "categories",
    label: "Exam Categories",
    value: "8",
    icon: <Layout className="w-8 h-8" />,
    color: "green",
  },
  {
    id: "students",
    label: "Active Students",
    value: "8,500+",
    icon: <Users className="w-8 h-8" />,
    color: "orange",
  },
];

function formatCount(value: number, fallback: string | number): string | number {
  if (!value || value <= 0) return fallback;
  if (value >= 1000) return `${(value / 1000).toFixed(1).replace(/\.0$/, "")}k+`;
  return value.toLocaleString();
}

function statsToDisplay(platform: HomepageStats): Stat[] {
  return [
    {
      ...DEFAULT_STATS[0],
      value: formatCount(platform.examCount, DEFAULT_STATS[0].value),
    },
    {
      ...DEFAULT_STATS[1],
      value: formatCount(platform.questionCount, DEFAULT_STATS[1].value),
    },
    {
      ...DEFAULT_STATS[2],
      value: formatCount(platform.categoryCount, DEFAULT_STATS[2].value),
    },
    {
      ...DEFAULT_STATS[3],
      value: formatCount(platform.studentCount, DEFAULT_STATS[3].value),
    },
  ];
}

const StatsSection: React.FC<StatsSectionProps> = ({ platformStats }) => {
  const [stats, setStats] = useState<Stat[]>(
    platformStats ? statsToDisplay(platformStats) : DEFAULT_STATS,
  );

  useEffect(() => {
    if (platformStats && platformStats.examCount > 0) {
      setStats(statsToDisplay(platformStats));
      return;
    }

    const fetchStats = async () => {
      try {
        const statsRes = await apiClient.index.getDashboardStats();
        const data = (statsRes.data || {}) as Record<string, unknown>;
        const mapped = mapPlatformStats({
          total_exams: Number(data.total_exams ?? data.exams_count ?? 0),
          total_questions: Number(data.total_questions ?? data.questions_count ?? 0),
          total_categories: Number(data.total_categories ?? data.categories_count ?? 0),
          total_students: Number(data.total_students ?? data.active_students ?? 0),
        });
        if (mapped.examCount > 0) {
          setStats(statsToDisplay(mapped));
        }
      } catch {
        /* keep defaults */
      }
    };

    void fetchStats();
  }, [platformStats]);

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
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
                <h3 className="text-4xl font-extrabold text-gray-900 leading-tight">{stat.value}</h3>
                <p className="text-gray-600 font-semibold uppercase tracking-wide text-sm">{stat.label}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const colorMap: Record<string, string> = {
  blue: "bg-blue-50 text-blue-600",
  purple: "bg-purple-50 text-purple-600",
  green: "bg-green-50 text-green-600",
  orange: "bg-orange-50 text-orange-600",
};

export default StatsSection;
