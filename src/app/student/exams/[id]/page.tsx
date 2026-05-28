"use client";

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import Loader from '@shared/components/Loader';
import StudentLayout from '@shared/components/StudentLayout';
import { ArrowLeft, BookOpen } from 'lucide-react';

/**
 * Student exams by category page
 * Fetches exams for a specific category and displays them
 */
export default function StudentExamsByCategory() {
  const params = useParams();
  const categorySlug = params.id as string;

  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryName, setCategoryName] = useState('');

  useEffect(() => {
    const fetchExamsByCategory = async () => {
      try {
        setLoading(true);
        
        // Try student API first
        let res;
        try {
          res = await apiClient.auth.student.getExamsByCategory(categorySlug, 1);
        } catch (studentError) {
          console.warn('Student API failed, trying public API:', studentError);
          // Fallback to public API
          res = await apiClient.exam.getByCategory(categorySlug);
        }
        
        // Handle different response structures
        let examsData = res.data || res.exams || res;
        if (!Array.isArray(examsData)) {
          examsData = [];
        }

        // Transform data to match ExamCard interface
        const mappedExams = examsData.map((exam: any) => ({
          id: String(exam.id || exam.exam_id || Math.random()),
          name: exam.name || exam.exam_title || exam.title || 'Exam',
          category: exam.category || categorySlug,
          topic: exam.topic || exam.description || '',
          totalQuestions: Number(exam.totalQuestions || exam.total_questions || exam.question_count || 20),
          duration: Number(exam.duration || exam.total_time || 60),
          hasGamingMode: exam.hasGamingMode !== false,
          isPremium: Boolean(exam.isPremium || exam.is_premium),
          preferences: exam.preferences,
          examPassword: exam.examPassword || exam.exam_password,
        }));

        setExams(mappedExams);
        
        // Set category name
        if (mappedExams.length > 0) {
          setCategoryName(String(mappedExams[0]?.category) || categorySlug.replace(/-/g, ' '));
        } else {
          setCategoryName(categorySlug.replace(/-/g, ' '));
        }
      } catch (error) {
        console.error('Failed to fetch exams by category:', error);
        setExams([]);
        setCategoryName(categorySlug.replace(/-/g, ' '));
      } finally {
        setLoading(false);
      }
    };

    if (categorySlug) {
      fetchExamsByCategory();
    }
  }, [categorySlug]);

  if (loading) {
    return (
      <StudentLayout>
        <Loader />
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link
            href="/student/exam"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Exams
          </Link>

          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center">
                <BookOpen className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900 capitalize">{categoryName || categorySlug}</h1>
                <p className="text-gray-500 mt-1">{exams.length} exam{exams.length !== 1 ? 's' : ''} available</p>
              </div>
            </div>
          </div>

          {exams.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <BookOpen className="w-8 h-8 text-gray-400" />
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">No Exams Available</h3>
              <p className="text-gray-500">There are currently no exams in this category.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {exams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}
        </div>
      </div>
    </StudentLayout>
  );
}
