"use client";

import React, { useEffect, useState } from 'react';
import { BookOpen, FileText, Layout, Users } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { ExamCategory } from '@shared/lib/apiTypes';

interface Stat {
  id: string;
  label: string;
  value: string;
  icon: React.ReactNode;
  color: string;
}

interface CategoryWithStats extends ExamCategory {
  exam_count?: number;
  exams_count?: number;
  total_questions?: number;
  questions_count?: number;
}

const StatsSection: React.FC = () => {
  const [stats, setStats] = useState<Stat[]>([]);

  useEffect(() => {
    const fallbackStats: Stat[] = [
      {
        id: 'exams',
        label: 'Total Exams',
        value: '500+',
        icon: <FileText className="w-8 h-8" />,
        color: 'blue'
      },
      {
        id: 'questions',
        label: 'Practice Questions',
        value: '25,000+',
        icon: <BookOpen className="w-8 h-8" />,
        color: 'purple'
      },
      {
        id: 'categories',
        label: 'Exam Categories',
        value: '5',
        icon: <Layout className="w-8 h-8" />,
        color: 'green'
      },
      {
        id: 'students',
        label: 'Active Students',
        value: '8,500+',
        icon: <Users className="w-8 h-8" />,
        color: 'orange'
      }
    ];

    const fetchStats = async () => {
      try {
        // Fetch categories with statistics from database
        const categoriesRes = await apiClient.index.getCategories();
        const categories = (categoriesRes.data as CategoryWithStats[]) || [];
        
        // Allowed categories: Grade 8, Grade 12 (count as single), COC, Exit Exam
        const ALLOWED_SLUGS = ['grade-8', 'grade-12', 'coc', 'exit-exam', 'exit-exams'];
        
        const filteredCategories = categories.filter((c: any) => {
          const slug = (c.slug || (c.name?.toLowerCase().replace(/\s+/g, '-'))).toLowerCase();
          return ALLOWED_SLUGS.includes(slug);
        });

        // Calculate real totals from database
        const totalExams = filteredCategories.reduce((sum: number, cat: CategoryWithStats) => {
          const count = Number(cat.exam_count || cat.exams_count || 0);
          return sum + count;
        }, 0);
        
        const totalQuestions = filteredCategories.reduce((sum: number, cat: CategoryWithStats) => {
          const count = Number(cat.total_questions || cat.questions_count || 0);
          return sum + count;
        }, 0);
        
        // Count actual categories from database
        const totalCategories = filteredCategories.length;
        
        // Fetch real student count from database
        let totalStudents = 0;
        try {
          const generalRes = await apiClient.index.getDashboardStats();
          const generalData = generalRes.data || {};
          totalStudents = (generalData.total_users as number) || (generalData.total_students as number) || 0;
        } catch {
          console.warn('Could not fetch student count from database');
        }
        
        // Set stats with real database values
        setStats([
          { 
            id: 'exams', 
            label: 'Total Exams', 
            value: `${totalExams.toLocaleString()}`, 
            icon: <FileText className="w-8 h-8" />, 
            color: 'blue' 
          },
          { 
            id: 'questions', 
            label: 'Practice Questions', 
            value: `${totalQuestions.toLocaleString()}`, 
            icon: <BookOpen className="w-8 h-8" />, 
            color: 'purple' 
          },
          { 
            id: 'categories', 
            label: 'Exam Categories', 
            value: totalCategories.toString(), 
            icon: <Layout className="w-8 h-8" />, 
            color: 'green' 
          },
          { 
            id: 'students', 
            label: 'Active Students', 
            value: `${totalStudents.toLocaleString()}`, 
            icon: <Users className="w-8 h-8" />, 
            color: 'orange' 
          },
        ]);
      } catch (error) {
        console.error('Failed to fetch stats from database:', error);
        // Keep empty state if database is unavailable
        setStats([]);
      }
    };

    fetchStats();
  }, []);

  return (
    <section className="py-12 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat) => (
            <div 
              key={stat.id}
              className="bg-white rounded-2xl p-6 border border-gray-100 shadow-sm hover:shadow-md transition-all hover:-translate-y-1 group"
            >
              <div className={`w-14 h-14 ${colorMap[stat.color]} rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                {stat.icon}
              </div>
              <div className="space-y-2">
                <h3 className="text-4xl font-extrabold text-gray-900 leading-tight">
                  {stat.value}
                </h3>
                <p className="text-gray-600 font-semibold uppercase tracking-wide text-sm">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

const colorMap: Record<string, string> = {
  blue: 'bg-blue-50 text-blue-600',
  purple: 'bg-purple-50 text-purple-600',
  green: 'bg-green-50 text-green-600',
  orange: 'bg-orange-50 text-orange-600',
};


export default StatsSection;
