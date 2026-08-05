import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, BookOpen, FileCheck, Gamepad2, Clock, FileText, Lock, Zap, Trophy, Target, Loader2, CheckCircle2 } from 'lucide-react';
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

        if (examData) {
          const rawDuration = examData.duration || examData.total_time;
          const normalized = {
            ...examData,
            name: examData.name || examData.exam_title || `Exam #${examId}`,
            totalQuestions: examData.totalQuestions || examData.questions_count || examData.question_count || 0,
            duration: rawDuration || 60,
            hasTimeLimit: Boolean(rawDuration),
            category: typeof examData.category === 'object' ? examData.category?.name : (examData.category_name || examData.category || 'General'),
          };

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
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 text-primary animate-spin" />
          <p className="text-sm text-gray-500">Loading exam...</p>
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center max-w-sm">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <FileText className="w-8 h-8 text-gray-400" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Exam Not Found</h2>
          <p className="text-gray-500 mb-6 text-sm">The exam you're looking for doesn't exist or has been removed.</p>
          <Link href="/student/exam" className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-xl font-medium hover:bg-primary-dark transition">
            <ArrowLeft className="w-4 h-4" />
            Back to Exams
          </Link>
        </div>
      </div>
    );
  }

  const categoryStr = String(exam.category || '').toLowerCase();
  const isQuizCategory = categoryStr.includes('quiz');
  
  const modes = [
    {
      id: 'study',
      name: 'Study Mode',
      icon: BookOpen,
      color: 'blue',
      tagline: 'Learn & Understand',
      description: 'Learn at your own pace with immediate feedback on every question.',
      features: [
        'See correct answers immediately',
        'Detailed explanations for each question',
        'No time pressure — go at your own pace',
        'Track your progress topic by topic',
      ],
      path: `/student/exam/${examId}/study`,
      available: availableModes.includes('study') || availableModes.includes('practice') || availableModes.includes('guest'),
    },
    {
      id: 'test',
      name: 'Test Mode',
      icon: FileCheck,
      color: 'green',
      tagline: 'Assess Yourself',
      description: 'Simulate real exam conditions with timed testing and analytics.',
      features: [
        'Timed examination environment',
        'Results shown only at the end',
        'Detailed performance analytics',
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
      tagline: 'Compete & Earn',
      description: 'Compete with others, earn points, and unlock achievements.',
      features: [
        'Earn points and badges',
        'Compete on leaderboards',
        'Time-based scoring system',
        'Unlock special achievements',
      ],
      path: exam.isPremium ? `/student/payment/${examId}` : `/student/exam/${examId}/gaming`,
      available: (availableModes.includes('gaming') || availableModes.includes('game') || availableModes.includes('premium')) && isQuizCategory,
      isPremium: exam.isPremium,
    },
  ].filter(mode => {
    if (mode.id === 'gaming' && !isQuizCategory) return false;
    return true;
  });

  const colorClasses = {
    blue: {
      bg: 'bg-blue-50',
      border: 'border-blue-200 hover:border-primary',
      icon: 'bg-blue-100 text-primary',
      button: 'bg-primary hover:bg-primary-dark',
      text: 'text-primary',
      glow: 'hover:shadow-primary/10',
    },
    green: {
      bg: 'bg-green-50',
      border: 'border-green-200 hover:border-green-500',
      icon: 'bg-green-100 text-green-600',
      button: 'bg-green-600 hover:bg-green-700',
      text: 'text-green-600',
      glow: 'hover:shadow-green-500/10',
    },
    red: {
      bg: 'bg-red-50',
      border: 'border-red-200 hover:border-red-500',
      icon: 'bg-red-100 text-red-600',
      button: 'bg-primary hover:bg-primary-dark',
      text: 'text-red-600',
      glow: 'hover:shadow-red-500/10',
    },
  };

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Back Link */}
        <Link
          href="/student/exam"
          className="inline-flex items-center gap-2 text-gray-500 hover:text-primary mb-8 transition text-sm font-medium"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Exams
        </Link>

        {/* Exam Header Card */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 shadow-sm border border-gray-100 mb-10">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            <div className="w-14 h-14 bg-gradient-to-br from-primary to-primary-dark rounded-2xl flex items-center justify-center shadow-lg shadow-primary/20 shrink-0">
              <FileText className="w-7 h-7 text-white" />
            </div>
            <div className="flex-1">
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 mb-1">{exam.name}</h1>
              {exam.topic && exam.topic !== exam.name && (
                <p className="text-gray-500 text-sm">{exam.topic}</p>
              )}
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-5 pt-5 border-t border-gray-100 text-sm text-gray-500">
            <div className="flex items-center gap-1.5">
              <FileText className="w-4 h-4 text-gray-400" />
              <span>{exam.totalQuestions > 0 ? `${exam.totalQuestions} Questions` : 'Questions varies'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-gray-400" />
              <span>{exam.hasTimeLimit ? `${exam.duration} min` : 'No time limit'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <Target className="w-4 h-4 text-gray-400" />
              <span>{exam.category}</span>
            </div>
          </div>
        </div>

        {/* Mode Selection Header */}
        <div className="text-center mb-8">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Choose Your Mode</h2>
          <p className="text-gray-500">Select how you want to take this exam</p>
        </div>

        {/* Modes Grid */}
        <div className="grid md:grid-cols-3 gap-5 mb-10">
          {modes.map((mode) => {
            const colors = colorClasses[mode.color as keyof typeof colorClasses];
            const Icon = mode.icon;

            return (
              <div
                key={mode.id}
                className={`bg-white border-2 rounded-2xl p-6 transition-all duration-200 ${
                  mode.available
                    ? `${colors.border} hover:shadow-lg ${colors.glow} cursor-pointer`
                    : 'border-gray-200 opacity-50'
                }`}
              >
                {/* Icon + Tagline */}
                <div className="flex items-center gap-3 mb-4">
                  <div className={`w-12 h-12 ${colors.icon} rounded-xl flex items-center justify-center`}>
                    <Icon className="w-6 h-6" />
                  </div>
                  <div>
                    <span className={`text-xs font-semibold ${colors.text} uppercase tracking-wider`}>
                      {mode.tagline}
                    </span>
                  </div>
                </div>

                {/* Title */}
                <h3 className="text-lg font-bold text-gray-900 mb-2 flex items-center gap-2">
                  {mode.name}
                  {mode.isPremium && <Lock className="w-4 h-4 text-amber-500" />}
                  {!mode.available && <span className="text-xs text-gray-400 font-normal">(Coming Soon)</span>}
                </h3>

                {/* Description */}
                <p className="text-sm text-gray-500 mb-5 leading-relaxed">{mode.description}</p>

                {/* Features */}
                <ul className="space-y-2.5 mb-6">
                  {mode.features.map((feature, index) => (
                    <li key={index} className="flex items-start gap-2.5 text-sm text-gray-600">
                      <CheckCircle2 className={`w-4 h-4 ${colors.text} mt-0.5 flex-shrink-0`} />
                      <span>{feature}</span>
                    </li>
                  ))}
                </ul>

                {/* Action Button */}
                {mode.available ? (
                  <Link
                    href={mode.path}
                    className={`block w-full py-3 px-4 ${colors.button} text-white rounded-xl font-semibold text-center transition shadow-sm`}
                  >
                    {mode.isPremium ? 'Unlock Premium' : `Start ${mode.name.split(' ')[0]}`}
                  </Link>
                ) : (
                  <button
                    disabled
                    className="w-full py-3 px-4 bg-gray-100 text-gray-400 rounded-xl font-semibold cursor-not-allowed"
                  >
                    Coming Soon
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {/* Pro Tip */}
        <div className="bg-gradient-to-br from-gray-900 to-gray-800 rounded-2xl p-6 sm:p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none" />
          <div className="relative flex items-start gap-4">
            <div className="w-12 h-12 bg-white/10 rounded-xl flex items-center justify-center flex-shrink-0">
              <Trophy className="w-6 h-6 text-amber-400" />
            </div>
            <div>
              <h3 className="text-lg font-bold mb-2">Pro Tip</h3>
              <p className="text-white/70 text-sm leading-relaxed mb-4">
                Start with <strong className="text-white">Study Mode</strong> to learn the material, then use{' '}
                <strong className="text-white">Test Mode</strong> to assess your knowledge.{isQuizCategory && (
                  <> Once you're confident, try <strong className="text-white">Gaming Mode</strong> to compete with others!</>
                )}
              </p>
              <div className="flex flex-wrap gap-4 text-sm text-white/50">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4" />
                  <span>Learn</span>
                </div>
                <span className="text-white/20">→</span>
                <div className="flex items-center gap-2">
                  <FileCheck className="w-4 h-4" />
                  <span>Test</span>
                </div>
                {isQuizCategory && (
                  <>
                    <span className="text-white/20">→</span>
                    <div className="flex items-center gap-2">
                      <Gamepad2 className="w-4 h-4" />
                      <span>Compete</span>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
