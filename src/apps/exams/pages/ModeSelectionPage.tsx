import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen, FileCheck, Gamepad2, Clock, FileText, Lock, Zap, Trophy, Target, Loader2 } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';

export default function ModeSelectionPage() {
  const { examId } = useParams();
  const router = useRouter();
  const [exam, setExam] = useState<any>(null);
  const [availableModes, setAvailableModes] = useState<string[]>(['study', 'test', 'gaming']);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadExam = async () => {
      if (!examId) return;
      try {
        setLoading(true);
        
        let examData: any = null;
        let modesData: string[] = ['study', 'test', 'gaming'];

        // 1. Fetch Exam Details (Student API first, then Public API fallback)
        try {
          const examRes = await apiClient.student.getExam(String(examId));
          if (examRes.data && examRes.data.id) {
            examData = examRes.data;
          }
        } catch (e) {
          console.warn('Student exam fetch failed, trying public...', e);
        }

        if (!examData) {
          try {
            const publicRes = await apiClient.exam.getById(String(examId));
            if (publicRes.exam && publicRes.exam.id) {
              examData = publicRes.exam;
            }
          } catch (e2) {
            console.warn('Public exam fetch failed', e2);
          }
        }

        // 2. Fetch Available Modes
        try {
          const modesRes = await apiClient.student.getExamModes(String(examId));
          const mData = (modesRes as any)?.data || modesRes;
          if (Array.isArray(mData)) {
            modesData = mData;
          } else if (mData && Array.isArray((mData as any).modes)) {
            modesData = (mData as any).modes;
          }
        } catch (e3) {
          console.warn('Failed to fetch modes, using defaults', e3);
        }

        // 3. Set State
        if (examData) {
          // Normalize for this page's needs
          const rawDuration = examData.duration || examData.total_time;
          const normalized = {
            ...examData,
            name: examData.name || examData.exam_title || `Exam #${examId}`,
            totalQuestions: examData.totalQuestions || examData.questions_count || examData.question_count || 0,
            duration: rawDuration || 60,
            hasTimeLimit: Boolean(rawDuration),
            category: typeof examData.category === 'object' ? examData.category?.name : (examData.category_name || examData.category || 'General'),
          };

          // Resolve true count when metadata omits it (backend returns null counts).
          if (!normalized.totalQuestions) {
            try {
              const countRes = await fetch(`/api/exam-counts?ids=${String(examId)}`);
              const countData = await countRes.json();
              const trueCount = Number(countData?.counts?.[String(examId)] || 0);
              if (trueCount > 0) normalized.totalQuestions = trueCount;
            } catch (e) {
              console.warn('Failed to resolve question count for exam', examId, e);
            }
          }

          setExam(normalized);
          setAvailableModes(modesData);
        }
      } catch (err) {
        console.error('Failed to load exam data', err);
      } finally {
        setLoading(false);
      }
    };
    loadExam();
  }, [examId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-12 h-12 text-primary animate-spin" />
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-black mb-2">Exam Not Found</h2>
          <Link href="/student/exam" className="text-primary hover:underline">
            Back to Exams
          </Link>
        </div>
      </div>
    );
  }

  // Determine if this is a quiz category to show/hide gaming mode
  const categoryStr = String(exam.category || '').toLowerCase();
  const isQuizCategory = categoryStr.includes('quiz');
  
  const modes = [
    {
      id: 'study',
      name: 'Study Mode',
      icon: BookOpen,
      color: 'blue',
      description: 'Learn at your own pace with immediate feedback',
      features: [
        'See correct answers immediately',
        'Detailed explanations for each question',
        'No time pressure',
        'Track your progress',
      ],
      path: `/student/exam/${examId}/study`,
      available: availableModes.includes('study') || availableModes.includes('practice') || availableModes.includes('guest'),
    },
    {
      id: 'test',
      name: 'Test Mode',
      icon: FileCheck,
      color: 'green',
      description: 'Simulate real exam conditions',
      features: [
        'Timed examination',
        'Results shown at the end',
        'Performance analytics',
        'Certificate upon completion',
      ],
      path: `/student/exam/${examId}/test`,
      available: availableModes.includes('test') || availableModes.includes('exam') || availableModes.includes('standard'),
    },
    {
      id: 'gaming',
      name: 'Gaming Mode',
      icon: Gamepad2,
      color: 'red',
      description: 'Compete and earn rewards',
      features: [
        'Earn points and badges',
        'Compete on leaderboards',
        'Time-based scoring',
        'Unlock achievements',
      ],
      path: exam.isPremium ? `/student/payment/${examId}` : `/student/exam/${examId}/gaming`,
      available: (availableModes.includes('gaming') || availableModes.includes('game') || availableModes.includes('premium')) && isQuizCategory,
      isPremium: exam.isPremium,
    },
  ].filter(mode => {
    // Force hide gaming mode if not a quiz category
    if (mode.id === 'gaming' && !isQuizCategory) return false;
    return true;
  });

  const colorClasses = {
    blue: {
      bg: 'bg-primary/10',
      border: 'border-primary/20',
      icon: 'bg-blue-100 text-primary',
      button: 'bg-primary hover:bg-primary-dark',
      text: 'text-primary',
    },
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200',
      icon: 'bg-green-100 text-green-600',
      button: 'bg-green-600 hover:bg-green-700',
      text: 'text-green-600',
    },
    red: {
      bg: 'bg-red-50',
      border: 'border-red-200',
      icon: 'bg-red-100 text-red-600',
      button: 'bg-primary hover:bg-primary-dark',
      text: 'text-red-600',
    },
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link
          href="/student/exam"
          className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-6 transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Exams
        </Link>

        {/* Exam Info */}
        <div className="bg-card-bg border border-gray-200 rounded-xl p-6 mb-8">
          <h1 className="text-3xl font-bold text-black mb-2">{exam.name}</h1>
          <p className="text-gray-600 mb-4">{exam.topic}</p>
          <div className="flex flex-wrap gap-4 text-sm text-gray-600">
            <div className="flex items-center gap-2">
              <FileText className="w-4 h-4 text-primary" />
              <span>{exam.totalQuestions > 0 ? `${exam.totalQuestions} Questions` : 'General'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="w-4 h-4 text-primary" />
              <span>{exam.hasTimeLimit ? `${exam.duration} minutes` : 'Unlimited'}</span>
            </div>
            <div className="flex items-center gap-2">
              <Target className="w-4 h-4 text-primary" />
              <span>{exam.category}</span>
            </div>
          </div>
        </div>

        {/* Mode Selection Header */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-black mb-2">Choose Your Mode</h2>
          <p className="text-gray-600">Select how you want to take this exam</p>
        </div>

        {/* Modes Grid */}
        <div className="grid md:grid-cols-3 gap-6 mb-8">
          {modes.map((mode) => {
            const colors = colorClasses[mode.color as keyof typeof colorClasses];
            const Icon = mode.icon;

            return (
              <div
                key={mode.id}
                className={`bg-card-bg border-2 ${
                  mode.available ? colors.border : 'border-gray-200'
                } rounded-xl p-6 ${
                  mode.available ? 'hover:shadow-lg transition-all' : 'opacity-60'
                }`}
              >
                {/* Icon */}
                <div className={`w-14 h-14 ${colors.icon} rounded-xl flex items-center justify-center mb-4`}>
                  <Icon className="w-7 h-7" />
                </div>

                {/* Title */}
                <h3 className="text-xl font-bold text-black mb-2 flex items-center gap-2">
                  {mode.name}
                  {mode.isPremium && <Lock className="w-4 h-4 text-yellow-600" />}
                  {!mode.available && <span className="text-xs text-gray-500">(Coming Soon)</span>}
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-600 mb-4">{mode.description}</p>

                {/* Features */}
                <ul className="space-y-2 mb-6">
                  {mode.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2 text-sm text-gray-700">
                      <Zap className={`w-4 h-4 ${colors.text} mt-0.5 flex-shrink-0`} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                {mode.available ? (
                  <Link
                    href={mode.path}
                    className={`block w-full py-3 px-4 ${colors.button} text-white rounded-lg font-semibold text-center transition`}
                  >
                    {mode.isPremium ? 'Unlock Premium' : `Start ${mode.name}`}
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full py-3 px-4 bg-gray-200 text-gray-500 rounded-lg font-semibold cursor-not-allowed"
                  >
                    Coming Soon
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Info Box */}
        <div className="bg-gradient-to-br from-primary to-primary-dark rounded-xl p-8 text-white">
          <div className="flex items-start gap-4">
            <div className="w-12 h-12 bg-card-bg/20 rounded-xl flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-xl font-bold mb-2">Pro Tip!</h3>
              <p className="text-white/90 text-sm mb-4">
                Start with <strong>Study Mode</strong> to learn the material, then use{' '}
                <strong>Test Mode</strong> to assess your knowledge.{isQuizCategory && (
                  <> Once you're confident, try <strong>Gaming Mode</strong> to compete with others and earn rewards!</>
                )}
              </p>
              <div className="flex flex-wrap gap-4 text-sm">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  <span>Learn First</span>
                </div>
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4" />
                  <span>Then Test</span>
                </div>
                {isQuizCategory && (
                  <div className="flex items-center gap-2">
                    <Gamepad2 className="w-4 h-4" />
                    <span>Finally Compete</span>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}



