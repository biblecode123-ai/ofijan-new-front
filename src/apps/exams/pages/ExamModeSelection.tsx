"use client";

import React, { useEffect, useState } from 'react';import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Gamepad2, FileText, Clock, Users, Trophy } from 'lucide-react';
import { apiClient, fetchAPI } from '@shared/lib/apiClient';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
  audience?: string;
  /** False when the backend reported no time limit (total_time null). */
  hasTimeLimit?: boolean;
  description?: string;
}

interface ExamCategory {
  id: number;
  name: string;
  slug: string;
}

/**
 * Backend-authoritative allowed modes (canonical catalog names).
 * The mode-selection UI only ever renders modes the backend will accept;
 * the backend independently re-validates on attempt start.
 */
interface AllowedModesResponse {
  exam_id: number;
  allowed_modes: string[];
}

interface ExamModeSelectionProps {
  examId: string;
}

const ExamModeSelection: React.FC<ExamModeSelectionProps> = ({ examId }) => {
  const router = useRouter();
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [category, setCategory] = useState<ExamCategory | null>(null);
  /** Canonical mode names from the backend; null until loaded (then fall back to category heuristic). */
  const [allowedModes, setAllowedModes] = useState<string[] | null>(null);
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
          // Student exam fetch failed - try public API
        }
        
        // Fallback to public exam API
        if (!examData) {
          try {
            const fallbackRes = await apiClient.exam.getById(examId);
            if (fallbackRes.exam && fallbackRes.exam.id) {
              examData = fallbackRes.exam;
            }
          } catch (e2) {
            // Public exam fallback also failed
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
          audience: examData.audience || 'public',
          hasTimeLimit: Boolean(rawDuration),
          description: examData.description,
        };

        // Resolve true count when metadata omits it (backend returns null counts).
        if (!normalizedExam.totalQuestions) {
          try {
            const countRes = await fetch(`/api/exam-counts?ids=${examId}`);
            const countData = await countRes.json();
            const trueCount = Number(countData?.counts?.[String(examId)] || 0);
            if (trueCount > 0) normalizedExam.totalQuestions = trueCount;
          } catch (e) {
            // Failed to resolve question count - use default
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
          // Categories are optional
        }

        // Authoritative allowed modes from the backend (per-exam config or
        // category defaults). Falls back to the category heuristic below
        // only if this endpoint fails.
        try {
          const payload = await fetchAPI<AllowedModesResponse | { data: AllowedModesResponse }>(
            `/exams/${examId}/allowed-modes`,
          );
          const resolved = (payload as any)?.data ?? payload;
          if (Array.isArray(resolved?.allowed_modes) && resolved.allowed_modes.length > 0) {
            setAllowedModes(resolved.allowed_modes);
          }
        } catch {
          // Backend unavailable — fall back to category-based derivation
        }
        
      } catch (err) {
        setError('Failed to load exam details');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      fetchExamDetails();
    }
  }, [examId]);

  const MODE_CARDS: Record<string, { id: string; name: string; description: string; icon: React.ReactNode; color: string; features: string[] }> = {
    gaming: {
      id: 'gaming',
      name: 'Gaming Mode',
      description: 'Fun, interactive quiz experience with points and achievements',
      icon: <Gamepad2 className="w-8 h-8" />,
      color: 'purple',
      features: ['Points system', 'Achievements', 'Leaderboards', 'Fun interactions'],
    },
    real_state: {
      id: 'real-exam',
      name: 'Real Exam Mode',
      description: 'Official exam simulation with strict timing and conditions',
      icon: <FileText className="w-8 h-8" />,
      color: 'red',
      features: ['Strict timing', 'No feedback during exam', 'Official conditions', 'Final score only'],
    },
    test: {
      id: 'test',
      name: 'Test Mode',
      description: 'Standard exam experience with timed conditions',
      icon: <Clock className="w-8 h-8" />,
      color: 'blue',
      features: ['Timed questions', 'Immediate results', 'Score tracking', 'Review answers'],
    },
    study: {
      id: 'study',
      name: 'Study Mode',
      description: 'Learn at your own pace with detailed feedback',
      icon: <BookOpen className="w-8 h-8" />,
      color: 'green',
      features: ['No time pressure', 'Detailed explanations', 'Learn from mistakes', 'Unlimited time'],
    },
  };

  const getAvailableModes = () => {
    if (!exam) return [];

    // Backend-authoritative list wins whenever available. Map canonical
    // catalog names to their UI cards so only permitted modes render.
    if (allowedModes && allowedModes.length > 0) {
      return allowedModes
        .map((name) => MODE_CARDS[name])
        .filter(Boolean);
    }

    // Fallback (endpoint unavailable): derive from the category slug.
    const modes = [];
    const categorySlug = (category?.slug || exam.category || '').toString().toLowerCase();

    if (categorySlug === 'quiz' || categorySlug.includes('quiz')) {
      modes.push(MODE_CARDS.gaming);
    } else if (categorySlug === 'real-exam' || categorySlug === 'real-exams') {
      modes.push(MODE_CARDS.real_state);
    } else {
      modes.push(MODE_CARDS.test);
      modes.push(MODE_CARDS.study);
    }

    return modes;
  };

  const handleModeSelect = (modeId: string) => {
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
                href="/" 
                className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
              >
                Back to Home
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
