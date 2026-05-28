"use client";

import { useEffect, useState, Component, ReactNode } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import Loader from '@shared/components/Loader';
import { ArrowLeft, BookOpen } from 'lucide-react';

// Error Boundary to catch React rendering errors
class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; error: Error | null }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: any) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center">
          <div className="text-center p-8">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">Something went wrong</h2>
            <p className="text-gray-600 mb-4">{this.state.error?.message || 'An error occurred while loading this page.'}</p>
            <button
              onClick={() => window.location.reload()}
              className="px-6 py-3 bg-primary text-white rounded-xl font-bold hover:bg-primary-dark transition"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

/**
 * Display exams by category slug
 * Handles routes like /student/exams/exit-exam, /student/exams/coc, etc.
 */
export default function StudentExamsByCategory() {
  const params = useParams();
  const router = useRouter();
  const categorySlug = params.id as string;

  const [exams, setExams] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [categoryName, setCategoryName] = useState('');

  useEffect(() => {
    const fetchExamsByCategory = async () => {
      try {
        setLoading(true);
        console.log('Fetching exams for category:', categorySlug);
        
        let res;
        try {
          // Try public API first
          res = await apiClient.exam.getByCategory(categorySlug);
          console.log('Public API response:', res);
        } catch (publicError) {
          console.warn('Public API failed, trying student API:', publicError);
          // Fallback to student API
          res = await apiClient.auth.student.getExamsByCategory(categorySlug, 1);
          console.log('Student API response:', res);
        }
        
        // Handle different response structures
        let examsData = res.data || res.exams || res;
        if (!Array.isArray(examsData)) {
          console.warn('Response data is not an array:', examsData);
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

        console.log('Mapped exams:', mappedExams);
        setExams(mappedExams);
        
        // Try to get category name from first exam or use slug
        if (mappedExams.length > 0) {
          setCategoryName(String(mappedExams[0]?.category) || categorySlug);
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

  if (loading) return <Loader />;

  // Add safety check for exams array
  if (!exams || !Array.isArray(exams)) {
    console.error('Exams data is invalid:', exams);
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-bold text-gray-900 mb-2">Error Loading Exams</h2>
          <p className="text-gray-600">Please try refreshing the page.</p>
        </div>
      </div>
    );
  }

  return (
    <ErrorBoundary>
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
    </ErrorBoundary>
  );
}
