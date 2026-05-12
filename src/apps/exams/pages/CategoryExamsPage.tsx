"use client";

import React, { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, Search } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import Loader from '@shared/components/Loader';
import { useTrafficTracker } from '@shared/hooks/useTraffic';

interface ExamCard {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  preferences?: string[];
  examPassword?: string;
}

interface CategoryExamsPageProps {
  slug?: string;
}

const CategoryExamsPage: React.FC<CategoryExamsPageProps> = ({ slug: slugProp }) => {
  const params = useParams<{ slug: string }>();
  const slug = slugProp || params?.slug;
  const [exams, setExams] = useState<ExamCard[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ current_page: 1, last_page: 1, total: 0, per_page: 12 });

  useTrafficTracker('exam', slug);

  useEffect(() => {
    const fetchExams = async () => {
      if (!slug) {
        setError('No category specified');
        setLoading(false);
        return;
      }
      
      setLoading(true);
      setError(null);
      
      try {
        const res = await apiClient.student.getExamsByCategory(slug, page);
        
        // Map API response to ExamCard format
        const mappedExams = (res.data || []).map((exam) => {
          const examRecord = exam as unknown as Record<string, unknown>;
          const categoryData = examRecord.category as Record<string, unknown> | string;
          
          return {
            id: String(examRecord.id || examRecord.exam_id || ''),
            name: String(examRecord.name || examRecord.exam_title || 'Untitled Exam'),
            category: String((categoryData as Record<string, unknown>)?.name || categoryData || slug),
            topic: String(examRecord.topic || (categoryData as Record<string, unknown>)?.name || slug),
            totalQuestions: Number(examRecord.totalQuestions || examRecord.question_count || examRecord.questions_count || 10),
            duration: Number(examRecord.duration || examRecord.total_time || 60),
            hasGamingMode: Boolean(examRecord.hasGamingMode ?? true),
            isPremium: Boolean(examRecord.isPremium || examRecord.is_premium || false),
            preferences: (examRecord.preferences as string[]) || [],
            examPassword: String(examRecord.examPassword || examRecord.password || '')
          } as ExamCard;
        });
        
        setExams(mappedExams);
        
        if (res.pagination) {
          setPagination({
            current_page: res.pagination.current_page || 1,
            last_page: res.pagination.last_page || 1,
            total: res.pagination.total || 0,
            per_page: res.pagination.per_page || 12
          });
        }
      } catch (err) {
        console.error('Failed to fetch exams for category', err);
        setError('Failed to load exams. Please try again.');
        setExams([]);
      } finally {
        setLoading(false);
      }
    };
    fetchExams();
  }, [slug, page]);

  const filteredExams = exams.filter(exam => {
    // Primary Category Match (Strict check)
    if (!slug) return true;

    const examCategory = (exam.category || '').toLowerCase();
    const targetSlug = slug.toLowerCase();
    const targetDisplay = slug.toLowerCase().replace(/-/g, ' ');

    // Special Case: Grade 12 tracks (Must be very strict)
    if (targetSlug.includes('grade-12')) {
      if (targetSlug.includes('natural')) {
        return examCategory.includes('natural');
      }
      if (targetSlug.includes('social')) {
        return examCategory.includes('social');
      }
      // If just "grade-12", match exams that have grade 12 but NOT natural/social if they are meant to be general
      // or just show everything under grade 12 if that's the intent.
      // But here we want to avoid showing social in natural and vice versa.
      if (examCategory.includes('natural') || examCategory.includes('social')) {
        // If we are on the general grade-12 page, maybe we show everything?
        // But usually we want to be specific.
        return true; 
      }
    }

    // Special Case: COC and Exit
    if (targetSlug === 'coc') return examCategory.includes('coc');
    if (targetSlug === 'exit-exam' || targetSlug === 'exit') return examCategory.includes('exit');

    // Default matching logic
    const isCorrectCategory = 
      examCategory.includes(targetDisplay) || 
      targetDisplay.includes(examCategory) ||
      examCategory.includes(targetSlug.replace('exam', '').trim());

    if (!isCorrectCategory) return false;

    return (exam.name || '').toLowerCase().includes(searchQuery.toLowerCase()) ||
           (exam.topic || '').toLowerCase().includes(searchQuery.toLowerCase());
  });

  if (loading) return <Loader />;

  if (error) {
    return (
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="text-center py-20 bg-red-50 rounded-2xl border border-red-200">
          <p className="text-xl text-red-600 mb-4">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="px-6 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition"
          >
            Try Again
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <Link 
        href="/exams" 
        className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-8 transition"
      >
        <ArrowLeft className="w-4 h-4" />
        Back to Categories
      </Link>

      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-12">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 capitalize">
            {slug?.replace(/-/g, ' ')} Exams
          </h1>
          <p className="text-gray-600 mt-2">
            Practice and excel in your {slug?.replace(/-/g, ' ')} assessments.
            {pagination.total > 0 && (
              <span className="ml-2 text-sm font-medium text-primary">
                ({pagination.total} available)
              </span>
            )}
          </p>
        </div>

        <div className="relative w-full md:w-96">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
          <input
            type="text"
            placeholder="Search in this category..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-12 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition"
          />
        </div>
      </div>

      {filteredExams.length > 0 ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {filteredExams.map((exam) => (
              <ExamCard key={exam.id} exam={exam} />
            ))}
          </div>
          
          {/* Results count */}
          <div className="mt-8 text-center text-gray-600">
            Showing {filteredExams.length} of {pagination.total} exams
          </div>
        </>
      ) : (
        <div className="text-center py-20 bg-white rounded-2xl border border-dashed border-gray-300">
          <p className="text-xl text-gray-500">
            {searchQuery ? 'No exams found matching your search.' : 'No exams found in this category.'}
          </p>
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="mt-4 text-primary hover:underline"
            >
              Clear search
            </button>
          )}
        </div>
      )}

      {/* Enhanced Pagination */}
      {pagination.last_page > 1 && (
        <div className="flex flex-col items-center gap-4 mt-12">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setPage(p => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
            >
              Previous
            </button>
            
            {/* Page numbers */}
            <div className="flex items-center gap-1">
              {Array.from({ length: Math.min(5, pagination.last_page) }, (_, i) => {
                let pageNum;
                if (pagination.last_page <= 5) {
                  pageNum = i + 1;
                } else if (page <= 3) {
                  pageNum = i + 1;
                } else if (page >= pagination.last_page - 2) {
                  pageNum = pagination.last_page - 4 + i;
                } else {
                  pageNum = page - 2 + i;
                }
                
                return (
                  <button
                    key={pageNum}
                    onClick={() => setPage(pageNum)}
                    className={`w-10 h-10 rounded-lg transition ${
                      page === pageNum
                        ? 'bg-primary text-white'
                        : 'border border-gray-200 hover:bg-gray-50'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>
            
            <button
              onClick={() => setPage(p => Math.min(pagination.last_page, p + 1))}
              disabled={page === pagination.last_page}
              className="px-3 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
            >
              Next
            </button>
          </div>
          
          <div className="text-sm text-gray-600">
            Page {page} of {pagination.last_page} • {pagination.total} total exams
          </div>
        </div>
      )}
    </div>
  );
};

export default CategoryExamsPage;




