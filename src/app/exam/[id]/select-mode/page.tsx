"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Gamepad2, FileText, Clock, Trophy, AlertCircle } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import Loader from '@shared/components/Loader';
import { trackExamAttempt } from '@shared/lib/trackExamAttempt';

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  /** False when the backend reported no time limit (total_time null). */
  hasTimeLimit?: boolean;
  description?: string;
}

interface ExamCategory {
  id: number;
  name: string;
  slug: string;
}

const PublicExamModeSelection: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [category, setCategory] = useState<ExamCategory | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchExamDetails = async () => {
      try {
        setLoading(true);
        
        let examData: any = null;
        
        // Try primary exam API (tries /exams/{id} then /exams/public/{id})
        try {
          console.log(`Fetching exam ${examId} from primary API...`);
          const examRes = await apiClient.exam.getById(examId);
          console.log('Primary API response:', examRes);
          if (examRes.exam && examRes.exam.id) {
            examData = examRes.exam;
          }
        } catch (e) {
          console.warn('Primary exam fetch failed, trying student API...', e);
        }
        
        // Fallback: use the student getExam which has additional fallback logic
        if (!examData) {
          try {
            console.log(`Fetching exam ${examId} from student API...`);
            const fallbackRes = await apiClient.student.getExam(examId);
            console.log('Student API response:', fallbackRes);
            if (fallbackRes.data && fallbackRes.data.id) {
              examData = fallbackRes.data;
            }
          } catch (e2) {
            console.warn('Student exam fallback also failed', e2);
          }
        }

        if (!examData) {
          setError(`Exam with ID ${examId} not found`);
          return;
        }
        
        // Map to frontend interface — examData is already normalized
        const categoryName = typeof examData.category === 'object' 
          ? examData.category?.name 
          : (examData.category_name || examData.category || 'General');

        const rawDuration = examData.duration || examData.total_time;

        const mappedExam: Exam = {
          id: Number(examData.id),
          name: examData.name || examData.exam_title || `Exam #${examId}`,
          category: String(categoryName || 'General'),
          topic: typeof examData.topic === 'object' ? examData.topic?.topic_name : (examData.topic || 'General'),
          totalQuestions: examData.totalQuestions || examData.questions_count || examData.question_count || (examData.questions ? examData.questions.length : 0),
          duration: rawDuration || 60,
          hasGamingMode: true,
          isPremium: Boolean(examData.isPremium || examData.is_premium),
          hasTimeLimit: Boolean(rawDuration),
          description: examData.description || `Prepare for your exam with our comprehensive practice questions.`
        };

        // The backend often omits the question count on the metadata endpoint
        // (questions_count: null) even though the questions endpoint returns real
        // questions. Resolve the true count from the server-side cache route.
        if (!mappedExam.totalQuestions) {
          try {
            const countRes = await fetch(`/api/exam-counts?ids=${examId}`);
            const countData = await countRes.json();
            const trueCount = Number(countData?.counts?.[String(examId)] || 0);
            if (trueCount > 0) {
              mappedExam.totalQuestions = trueCount;
            }
          } catch (e) {
            console.warn('Failed to resolve question count for exam', examId, e);
          }
        }
        
        setExam(mappedExam);
        
        // Fetch categories to get the slug
        try {
          const categoriesRes = await apiClient.index.getCategories();
          const categories = categoriesRes.data as any[];
          const examCategory = categories.find(cat => 
            cat.name?.toLowerCase() === mappedExam.category?.toLowerCase()
          );
          setCategory(examCategory || null);
        } catch {
          console.warn('Failed to fetch categories');
        }
        
      } catch (err) {
        console.error('Error fetching exam details:', err);
        setError('Failed to load exam details');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      fetchExamDetails();
    }
  }, [examId]);

  const getAvailableModes = () => {
    if (!exam) return [];
    
    const modes = [];
    const categorySlug = category?.slug?.toLowerCase() || '';
    
    // Quiz category - Gaming mode only
    if (categorySlug === 'quiz') {
      modes.push({
        id: 'game',
        name: 'Gaming Mode',
        description: 'Fun, interactive quiz experience with points and achievements',
        icon: <Gamepad2 className="w-8 h-8" />,
        color: 'purple',
        features: ['Points system', 'Achievements', 'Leaderboards', 'Fun interactions']
      });
    }
    // Real-exam category - Real Exam mode only
    else if (categorySlug === 'real-exam' || categorySlug === 'real-exams') {
      modes.push({
        id: 'real-exam',
        name: 'Real Exam Mode',
        description: 'Official exam simulation with strict timing and conditions',
        icon: <FileText className="w-8 h-8" />,
        color: 'red',
        features: ['Strict timing', 'No feedback during exam', 'Official conditions', 'Final score only']
      });
    }
    // Other categories - Test Mode and Study Mode
    else {
      modes.push({
        id: 'test',
        name: 'Test Mode',
        description: 'Standard exam experience with timed conditions',
        icon: <Clock className="w-8 h-8" />,
        color: 'blue',
        features: ['Timed questions', 'Immediate results', 'Score tracking', 'Review answers']
      });
      
      modes.push({
        id: 'study',
        name: 'Study Mode',
        description: 'Learn at your own pace with detailed feedback',
        icon: <BookOpen className="w-8 h-8" />,
        color: 'green',
        features: ['No time pressure', 'Detailed explanations', 'Learn from mistakes', 'Unlimited time']
      });
    }
    
    return modes;
  };

  const handleModeSelect = (modeId: string) => {
    // Count this as an attempt so the homepage Featured Exams reflect real usage.
    trackExamAttempt(examId);
    // Navigate to the public exam page with mode
    router.push(`/exam/${examId}?mode=${modeId}`);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center min-h-screen bg-gray-50">
        <Loader />
      </div>
    );
  }

  if (error || !exam) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center bg-white p-10 rounded-3xl shadow-xl border border-gray-100">
          <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-10 h-10 text-red-500" />
          </div>
          <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Exam Not Found</h2>
          <p className="text-gray-600 mb-8">
            We couldn't find the exam you're looking for (ID: {examId}). It might have been removed or the link is incorrect.
          </p>
          <div className="space-y-3">
            <Link 
              href="/exams" 
              className="block w-full px-8 py-4 bg-[#594fb6] text-white rounded-2xl font-bold hover:bg-[#4a3fa5] transition shadow-lg shadow-[#594fb6]/20"
            >
              Browse All Exams
            </Link>
            <Link 
              href="/" 
              className="block w-full px-8 py-4 bg-gray-100 text-gray-700 rounded-2xl font-bold hover:bg-gray-200 transition"
            >
              Back to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const availableModes = getAvailableModes();

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Breadcrumbs */}
        <nav className="flex mb-8 text-sm text-gray-500" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-primary">Home</Link>
          <span className="mx-2">/</span>
          <Link href="/exams" className="hover:text-primary">Exams</Link>
          <span className="mx-2">/</span>
          <span className="text-gray-900 font-medium">{exam.name}</span>
        </nav>

        {/* Exam Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-8 mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <span className="px-3 py-1 bg-primary/10 text-primary text-xs font-bold rounded-full uppercase tracking-wider">
                  {exam.category}
                </span>
                {exam.isPremium && (
                  <span className="px-3 py-1 bg-yellow-100 text-yellow-800 text-xs font-bold rounded-full uppercase tracking-wider">
                    Premium
                  </span>
                )}
              </div>
              <h1 className="text-3xl font-extrabold text-gray-900 mb-3">{exam.name}</h1>
              <p className="text-gray-600 max-w-2xl">{exam.description || `Prepare for your ${exam.category} exam with our comprehensive practice questions.`}</p>
            </div>
            
            <div className="flex flex-row md:flex-col gap-4 text-center">
              <div className="bg-gray-50 rounded-xl p-4 flex-1 md:w-32">
                <div className="text-2xl font-bold text-gray-900">
                  {exam.totalQuestions > 0 ? exam.totalQuestions : '—'}
                </div>
                <div className="text-xs text-gray-500 uppercase font-semibold">Questions</div>
              </div>
              <div className="bg-gray-50 rounded-xl p-4 flex-1 md:w-32">
                <div className="text-2xl font-bold text-gray-900">
                  {exam.hasTimeLimit ? exam.duration : 'Unlimited'}
                </div>
                <div className="text-xs text-gray-500 uppercase font-semibold">Minutes</div>
              </div>
            </div>
          </div>
        </div>

        {/* Mode Selection Grid */}
        <div className="mb-10">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Select Practice Mode</h2>
          <p className="text-gray-600">Choose how you want to experience this exam</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {availableModes.map((mode) => (
            <div
              key={mode.id}
              className="bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all p-8 cursor-pointer border-2 border-transparent hover:border-primary/20 group relative overflow-hidden"
              onClick={() => handleModeSelect(mode.id)}
            >
              <div className={`absolute top-0 right-0 w-32 h-32 bg-${mode.color}-500/5 rounded-full -mr-16 -mt-16 group-hover:scale-150 transition-transform duration-500`} />
              
              <div className="flex flex-col h-full relative z-10">
                <div className={`w-16 h-16 bg-${mode.color}-50 rounded-2xl flex items-center justify-center mb-6 text-${mode.color}-600 group-hover:scale-110 transition-transform`}>
                  {mode.icon}
                </div>
                
                <h3 className="text-2xl font-bold text-gray-900 mb-3 group-hover:text-primary transition-colors">
                  {mode.name}
                </h3>
                <p className="text-gray-600 mb-6 flex-grow">{mode.description}</p>
                
                <ul className="space-y-3 mb-8">
                  {mode.features.map((feature, index) => (
                    <li key={index} className="flex items-center gap-3 text-sm text-gray-600 font-medium">
                      <div className="w-2 h-2 bg-green-500 rounded-full" />
                      {feature}
                    </li>
                  ))}
                </ul>
                
                <button className="w-full bg-primary text-white py-4 rounded-xl hover:bg-primary-dark transition-all font-bold text-lg shadow-lg shadow-primary/20 group-hover:shadow-primary/40">
                  Start {mode.name}
                </button>
              </div>
            </div>
          ))}
        </div>

        {/* Help Tip */}
        <div className="mt-12 bg-white rounded-2xl border border-gray-100 p-8 flex items-start gap-4 shadow-sm">
          <div className="bg-blue-50 p-3 rounded-xl">
            <Trophy className="w-6 h-6 text-blue-600" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Quick Tip</h3>
            <p className="text-gray-600 text-sm leading-relaxed">
              If you want to save your progress and see detailed explanations for each question, we recommend creating a free account. This allows you to track your improvement over time!
            </p>
            <div className="mt-4 flex gap-4">
              <Link href="/register" className="text-primary font-bold text-sm hover:underline">Create Free Account</Link>
              <Link href="/login" className="text-gray-500 font-bold text-sm hover:underline">Sign In</Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PublicExamModeSelection;
