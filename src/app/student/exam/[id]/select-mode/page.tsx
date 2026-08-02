"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Gamepad2, FileText, Clock, Users, Trophy } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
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

const ExamModeSelection: React.FC = () => {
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
        
        // Fetch exam details via student API
        try {
          const examRes = await apiClient.student.getExam(examId);
          if (examRes.data && examRes.data.id) {
            examData = examRes.data;
          }
        } catch (e) {
          console.warn('Student exam fetch failed, trying public API...', e);
        }
        
        // Fallback to public exam API
        if (!examData) {
          try {
            const fallbackRes = await apiClient.exam.getById(examId);
            if (fallbackRes.exam && fallbackRes.exam.id) {
              examData = fallbackRes.exam;
            }
          } catch (e2) {
            console.warn('Public exam fallback also failed', e2);
          }
        }

        if (!examData) {
          setError(`Exam with ID ${examId} not found`);
          return;
        }
        
        // Normalize category
        const categoryName = typeof examData.category === 'object'
          ? examData.category?.name
          : (examData.category_name || examData.category || 'General');

        const rawDuration = examData.duration || examData.total_time;

        const normalizedExam: Exam = {
          id: Number(examData.id),
          name: examData.name || examData.exam_title || `Exam #${examId}`,
          category: String(categoryName),
          topic: typeof examData.topic === 'object' ? examData.topic?.topic_name : (examData.topic || 'General'),
          totalQuestions: examData.totalQuestions || examData.questions_count || examData.question_count || 0,
          duration: rawDuration || 60,
          hasGamingMode: true,
          isPremium: Boolean(examData.isPremium || examData.is_premium),
          hasTimeLimit: Boolean(rawDuration),
          description: examData.description,
        };

        // The backend often omits the question count on the metadata endpoint
        // (questions_count: null) even though the questions endpoint returns real
        // questions. Resolve the true count from the server-side cache route.
        if (!normalizedExam.totalQuestions) {
          try {
            const countRes = await fetch(`/api/exam-counts?ids=${examId}`);
            const countData = await countRes.json();
            const trueCount = Number(countData?.counts?.[String(examId)] || 0);
            if (trueCount > 0) {
              normalizedExam.totalQuestions = trueCount;
            }
          } catch (e) {
            console.warn('Failed to resolve question count for exam', examId, e);
          }
        }
        setExam(normalizedExam);
        
        // Fetch category details to determine available modes
        try {
          const categoriesRes = await apiClient.index.getCategories();
          const categories = categoriesRes.data as ExamCategory[];
          const examCategory = categories.find(cat => 
            cat.name?.toLowerCase() === normalizedExam.category?.toLowerCase()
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
    if (!exam || !category) return [];
    
    const modes = [];
    const categorySlug = category.slug.toLowerCase();
    
    // Quiz category - Gaming mode only
    if (categorySlug === 'quiz') {
      modes.push({
        id: 'gaming',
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

    if (examId === "10025") {
      modes.push({
        id: "real-mode",
        name: "Real Mode",
        description: "Official exam simulation with strict anti-cheating controls",
        icon: <FileText className="w-8 h-8" />,
        color: "red",
        features: ["Strict timing", "Fullscreen required", "No tab switching", "Auto-submit on violations"]
      });
    } else {
       // Also add Real Mode to all exams per user's general request "add the third exam mod e [real mode]"
       modes.push({
        id: "real-mode",
        name: "Real Mode",
        description: "Official exam simulation with strict anti-cheating controls",
        icon: <FileText className="w-8 h-8" />,
        color: "red",
        features: ["Strict timing", "Fullscreen required", "No tab switching", "Auto-submit on violations"]
      });
    }
    
    return modes;
  };

  const handleModeSelect = (modeId: string) => {
    // Count this as an attempt so the homepage Featured Exams reflect real usage.
    trackExamAttempt(examId);
    // Navigate to the appropriate exam page with mode
    router.push(`/student/exam/${examId}/${modeId}`);
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="flex justify-center items-center min-h-96">
          <Loader />
        </div>
      </StudentLayout>
    );
  }

  if (error || !exam) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <div className="mb-6">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-8 h-8 text-red-600" />
              </div>
            </div>
            <h2 className="text-2xl font-bold text-red-600 mb-4">Exam Not Found</h2>
            <p className="text-gray-600 mb-6">
              {error || `Exam with ID ${examId} not found in our database.`}
            </p>
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <p className="text-blue-800 text-sm mb-2">
                <strong>Looking for available exams?</strong>
              </p>
              <p className="text-blue-700 text-sm">
                Try browsing our <Link href="/student/exam" className="text-blue-600 underline hover:text-blue-800">exam catalog</Link> to find the exam you're looking for.
              </p>
            </div>
            <div className="flex gap-3 justify-center">
              <Link 
                href="/student/exam" 
                className="inline-block px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
              >
                Browse All Exams
              </Link>
              <Link 
                href="/student/dashboard" 
                className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                Back to Dashboard
              </Link>
            </div>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const availableModes = getAvailableModes();

  return (
    <StudentLayout>
      <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Exam Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-8">
          <div className="flex items-start justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{exam.name}</h1>
              <p className="text-gray-600 mb-4">{exam.description || `Prepare for your ${exam.category} exam`}</p>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">
                    {exam.totalQuestions > 0 ? `${exam.totalQuestions} Questions` : 'General'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">
                    {exam.hasTimeLimit ? `${exam.duration} Minutes` : 'Unlimited'}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-gray-500" />
                  <span className="text-gray-600">{exam.category}</span>
                </div>
              </div>
            </div>
            {exam.isPremium && (
              <div className="bg-yellow-100 text-yellow-800 px-3 py-1 rounded-full text-sm font-medium">
                Premium
              </div>
            )}
          </div>
        </div>

        {/* Mode Selection */}
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Mode</h2>
          <p className="text-gray-600 mb-6">Select the mode that best fits your learning style and goals</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {availableModes.map((mode) => (
            <div
              key={mode.id}
              className="bg-white rounded-xl shadow-sm hover:shadow-md transition-all p-6 cursor-pointer border-2 border-transparent hover:border-primary/20 group"
              onClick={() => handleModeSelect(mode.id)}
            >
              <div className="flex items-start gap-4">
                <div className={`w-16 h-16 bg-${mode.color}-50 rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform text-${mode.color}-600`}>
                  {mode.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-xl font-bold text-gray-900 mb-2 group-hover:text-primary transition-colors">
                    {mode.name}
                  </h3>
                  <p className="text-gray-600 mb-4">{mode.description}</p>
                  
                  <div className="space-y-2">
                    {mode.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-gray-600">
                        <div className="w-1.5 h-1.5 bg-green-500 rounded-full"></div>
                        {feature}
                      </div>
                    ))}
                  </div>
                  
                  <button className="mt-6 w-full bg-primary text-white py-3 rounded-lg hover:bg-primary/90 transition-colors font-medium">
                    Start {mode.name}
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Help Section */}
        <div className="mt-12 bg-blue-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-blue-900 mb-3">Need Help Choosing?</h3>
          <div className="space-y-3 text-sm text-blue-800">
            <div>
              <strong>Test Mode:</strong> Best for practice under exam conditions
            </div>
            <div>
              <strong>Study Mode:</strong> Perfect for learning without time pressure
            </div>
            <div>
              <strong>Gaming Mode:</strong> Great for engaging, competitive learning
            </div>
            <div>
              <strong>Real Exam Mode:</strong> For official exam simulations
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
};

export default ExamModeSelection;
