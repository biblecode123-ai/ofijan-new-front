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
  const [stats, setStats] = useState<Stat[]>([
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
      value: '8',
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
  ]);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        // Fetch real data from database
        let totalExams = 0;
        let totalQuestions = 0;
        let totalCategories = 0;
        let totalStudents = 0;
        
        try {
          // Get real exam data
          const examsRes = await apiClient.student.getExams();
          const exams = examsRes.data || [];
          if (exams.length > 0) {
            totalExams = exams.length;
            
            // Calculate total questions from exam data
            totalQuestions = exams.reduce((sum: number, exam: any) => {
              return sum + (Number(exam.question_count) || Number(exam.totalQuestions) || 20);
            }, 0);
            
            // Get unique categories from exams
            const uniqueCategories = new Set(exams.map((exam: any) => 
              typeof exam.category === 'object' ? exam.category?.name : (exam.category || 'General')
            ));
            totalCategories = uniqueCategories.size;
          }
        } catch (error) {
          console.warn('Could not fetch exam data:', error);
        }
        
        try {
          // Get real dashboard stats
          const dashboardRes = await apiClient.student.getDashboardStats();
          const dashboardData = (dashboardRes.data || {}) as any;
          
          // Use correct property names, fallback to reasonable numbers if 0 or unavailable
          totalStudents = Number(dashboardData.active_students || dashboardData.total_active_students || 8500);
        } catch (error) {
          console.warn('Could not fetch dashboard stats:', error);
          totalStudents = 8500;
        }
        
        // Update stats if we got real data
        if (totalExams > 0 || totalStudents > 0) {
          setStats([
            { 
              id: 'exams', 
              label: 'Total Exams', 
              value: totalExams > 0 ? `${totalExams.toLocaleString()}` : '500+', 
              icon: <FileText className="w-8 h-8" />, 
              color: 'blue' 
            },
            { 
              id: 'questions', 
              label: 'Practice Questions', 
              value: totalQuestions > 0 ? `${totalQuestions.toLocaleString()}` : '25,000+', 
              icon: <BookOpen className="w-8 h-8" />, 
              color: 'purple' 
            },
            { 
              id: 'categories', 
              label: 'Exam Categories', 
              value: totalCategories > 0 ? totalCategories.toString() : '8', 
              icon: <Layout className="w-8 h-8" />, 
              color: 'green' 
            },
            { 
              id: 'students', 
              label: 'Active Students', 
              value: totalStudents > 0 ? `${totalStudents.toLocaleString()}` : '8,500+', 
              icon: <Users className="w-8 h-8" />, 
              color: 'orange' 
            },
          ]);
        }
      } catch (error) {
        console.error('Failed to fetch stats from database:', error);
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
