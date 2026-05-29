"use client";

import React, { useEffect, useState } from "react";
import { BookOpen, FileText, Layout, Users } from "lucide-react";
import { apiClient } from "@shared/lib/apiClient";

interface Stat {
  id: string;
  label: string;
  value: string | number;
  icon: React.ReactNode;
  color: string;
}

export interface StatsSectionProps {
  /** When true, uses derived counts only — no extra API round-trip on the homepage. */
  derivedCounts?: {
    examCount?: number;
    categoryCount?: number;
    questionCount?: number;
  };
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

function formatStatValue(val: string | number): string | number {
  if (typeof val === "number") {
    return val >= 1000 ? `${(val / 1000).toFixed(1)}k+` : val.toString();
  }
  if (typeof val === "string" && !Number.isNaN(Number(val.replace(/[,+]/g, "")))) {
    const num = Number(val.replace(/[,+]/g, ""));
    if (num >= 1000) return `${(num / 1000).toFixed(1)}k+`;
  }
  return val;
}

const StatsSection: React.FC<StatsSectionProps> = ({ derivedCounts }) => {
  const [stats, setStats] = useState<Stat[]>(DEFAULT_STATS);

  useEffect(() => {
    if (derivedCounts) {
      const questionTotal = derivedCounts.questionCount ?? 0;
      setStats([
        {
          ...DEFAULT_STATS[0],
          value:
            derivedCounts.examCount && derivedCounts.examCount > 0
              ? derivedCounts.examCount.toLocaleString()
              : DEFAULT_STATS[0].value,
        },
        {
          ...DEFAULT_STATS[1],
          value:
            questionTotal > 0
              ? questionTotal >= 1000
                ? `${Math.floor(questionTotal / 1000)}k+`
                : questionTotal.toLocaleString()
              : DEFAULT_STATS[1].value,
        },
        {
          ...DEFAULT_STATS[2],
          value:
            derivedCounts.categoryCount && derivedCounts.categoryCount > 0
              ? String(derivedCounts.categoryCount)
              : DEFAULT_STATS[2].value,
        },
        DEFAULT_STATS[3],
      ]);
      return;
    }

    const fetchStats = async () => {
      try {
        const statsRes = await apiClient.index.getDashboardStats();
        const data = (statsRes.data || {}) as Record<string, unknown>;

        let categoryCount = Number(data.total_categories || data.categories_count || 0);
        if (categoryCount === 0) {
          try {
            const categoriesRes = await apiClient.index.getCategories();
            categoryCount = (categoriesRes.data || []).length;
          } catch {
            /* use default */
          }
        }

        const newStats: Stat[] = [
          {
            id: "exams",
            label: "Total Exams",
            value: (data.total_exams || data.exams_count || "500+") as string | number,
            icon: <FileText className="w-8 h-8" />,
            color: "blue",
          },
          {
            id: "questions",
            label: "Practice Questions",
            value: (data.total_questions || data.questions_count || "25,000+") as string | number,
            icon: <BookOpen className="w-8 h-8" />,
            color: "purple",
          },
          {
            id: "categories",
            label: "Exam Categories",
            value: categoryCount > 0 ? categoryCount.toString() : "8",
            icon: <Layout className="w-8 h-8" />,
            color: "green",
          },
          {
            id: "students",
            label: "Active Students",
            value: (data.total_students || data.active_students || "8,500+") as string | number,
            icon: <Users className="w-8 h-8" />,
            color: "orange",
          },
        ];

        setStats(newStats.map((stat) => ({ ...stat, value: formatStatValue(stat.value) })));
      } catch {
        /* keep defaults */
      }
    };

    void fetchStats();
  }, [derivedCounts]);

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
