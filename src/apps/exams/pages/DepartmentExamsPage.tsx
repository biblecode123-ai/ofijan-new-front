"use client";

import { useEffect, useState, useMemo, Component, type ReactNode } from 'react';
import { ArrowLeft, Building2, Search, X, Grid3X3, List } from 'lucide-react';
import Link from 'next/link';
import { apiClient } from '@shared/lib/apiClient';
import ExamCard from '@shared/components/ExamCard';
import { resolveMissingExamCounts, applyResolvedCounts } from '@shared/lib/resolveExamCounts';
import Loader from '@shared/components/Loader';
import Navbar from '@shared/components/Navbar';
import Footer from '@shared/components/Footer'; 

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean }> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false }; 
  }
  static getDerivedStateFromError() { return { hasError: true }; }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
          <div className="text-center max-w-md">
            <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Something went wrong</h2>
            <p className="text-gray-500 mb-6">Unable to load this department. Please try again.</p>
            <Link href="/exams" className="text-primary hover:underline font-medium">Back to Exams</Link>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface ExamItem {
  id: string;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
}

function DepartmentExamsPageContent({ id }: { id: string }) {
  const [department, setDepartment] = useState<any>(null);
  const [exams, setExams] = useState<ExamItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  const filteredExams = useMemo(() => {
    let result = exams.filter(exam => exam.totalQuestions >= 15);
    if (!searchQuery.trim()) return result;
    const q = searchQuery.toLowerCase();
    return result.filter(exam =>
      (exam.name || '').toLowerCase().includes(q) ||
      (exam.category || '').toLowerCase().includes(q) ||
      (exam.topic || '').toLowerCase().includes(q)
    );
  }, [exams, searchQuery]);

  useEffect(() => {
    async function fetchData() {
      setLoading(true);
      const res = await apiClient.index.getDepartmentExams(id);
      const dept = res.department;
      if (dept) {
        setDepartment(dept);
        const mapped = (Array.isArray(res.exams) ? res.exams : []).map((e: any) => ({
          id: String(e.id),
          name: e.exam_title || e.name || 'Untitled Exam',
          category: dept?.name || e.category || 'General',
          topic: e.topic || dept?.name || 'General',
          totalQuestions: Number(e.totalQuestions || e.questions_count || e.question_count || 0),
          duration: Number(e.duration || e.total_time || 60),
          hasGamingMode: Boolean(e.hasGamingMode ?? true),
          isPremium: Boolean(e.isPremium || e.is_premium || false),
        }));
        setExams(mapped);

        // Resolve true counts for exams whose metadata omitted them (null counts).
        resolveMissingExamCounts(mapped).then((counts) => {
          setExams((prev) => applyResolvedCounts(prev, counts));
        });
      }
      setLoading(false);
    }
    fetchData();
  }, [id]);

  if (loading) return <Loader />;

  if (!department) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Building2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Department Not Found</h2>
          <p className="text-gray-500 mb-6">The department you are looking for does not exist.</p>
          <Link href="/" className="text-primary hover:underline font-medium">Back to Home</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar />
      <div className="flex-1 pt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-6 transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>

          <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 mb-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center">
                <Building2 className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">{department.name}</h1>
                <p className="text-gray-500 text-sm mt-1">
                  {exams.length} exam{exams.length !== 1 ? 's' : ''} available
                </p>
              </div>
            </div>
          </div>

          {/* Search + View Controls */}
          {exams.length > 0 && (
            <div className="flex items-center gap-3 mb-8">
              <div className="relative flex-1 max-w-xl">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search exams by name, topic, or category..."
                  className="w-full pl-11 pr-10 py-3 bg-white border border-gray-200 rounded-xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-sm"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-lg hover:bg-gray-100 text-gray-400 hover:text-gray-600">
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>
              <div className="flex items-center bg-white border border-gray-200 rounded-xl overflow-hidden shadow-sm">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`p-2.5 transition-colors ${viewMode === 'grid' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                  title="Grid view"
                >
                  <Grid3X3 className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`p-2.5 transition-colors ${viewMode === 'list' ? 'bg-primary text-white' : 'text-gray-400 hover:text-gray-600 hover:bg-gray-50'}`}
                  title="List view"
                >
                  <List className="w-4 h-4" />
                </button>
              </div>
            </div>
          )}

          {filteredExams.length === 0 ? (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                {searchQuery ? <Search className="w-8 h-8 text-gray-400" /> : <Building2 className="w-8 h-8 text-gray-400" />}
              </div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">
                {searchQuery ? 'No Exams Found' : 'No Exams Available'}
              </h3>
              <p className="text-gray-500">
                {searchQuery ? 'No exams match your search.' : 'There are currently no exams in this department.'}
              </p>
              {searchQuery && (
                <button onClick={() => setSearchQuery('')} className="mt-4 text-primary hover:underline text-sm font-medium">
                  Clear search
                </button>
              )}
            </div>
          ) : viewMode === 'grid' ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {filteredExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-3">
              {filteredExams.map((exam) => (
                <ExamCard key={exam.id} exam={exam} />
              ))}
            </div>
          )}

          {searchQuery && filteredExams.length > 0 && (
            <p className="text-sm text-gray-500 text-center mt-6">
              Showing {filteredExams.length} of {exams.length} exams
            </p>
          )}
        </div>
      </div>
      <Footer />
    </div> 
  );
}

export default function DepartmentExamsPage({ id }: { id: string }) {
  return (
    <ErrorBoundary>
      <DepartmentExamsPageContent id={id} />
    </ErrorBoundary>
  );
}
