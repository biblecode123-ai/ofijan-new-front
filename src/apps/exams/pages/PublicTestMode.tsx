"use client";

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Clock, CheckCircle, XCircle, Flag, AlertCircle, BookOpen, MessageSquare, X, Send, ThumbsUp, ThumbsDown, HelpCircle, Edit3, AlertTriangle, Crown, Lock } from 'lucide-react';
import { useRouter, usePathname, useParams, useSearchParams } from 'next/navigation';
import { apiClient } from '@shared/lib/apiClient';

interface PublicTestModeProps {
  examId?: string;
}

export default function PublicTestMode({ examId = "" }: PublicTestModeProps) {
  const propExamId = examId;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams?.get?.('mode') || '';
  const isStudyMode = mode === 'study';

  const isStudent = pathname.startsWith("/student");
  const basePath = isStudent ? "/student/exam" : "/exams";

  const params = useParams() as any;
  const routerExamId = params?.id || params?.examId;
  const resolvedExamId = routerExamId || propExamId;

  const parseCorrectAnswerIndex = (rawAnswer: any, options: any[]): number => {
    if (typeof rawAnswer === 'number' && Number.isInteger(rawAnswer)) {
      return rawAnswer;
    }

    if (typeof rawAnswer === 'string') {
      const normalized = rawAnswer.trim().toLowerCase();
      if (/^\d+$/.test(normalized)) {
        return Number(normalized);
      }

      const letterMap: Record<string, number> = { a: 0, b: 1, c: 2, d: 3 };
      const letterMatch = normalized.match(/option\s*([a-d])|^([a-d])$/);
      if (letterMatch) {
        return letterMap[letterMatch[1] || letterMatch[2]] ?? 0;
      }

      const optionIndex = options.findIndex((opt: any) => {
        const text = typeof opt === 'string'
          ? opt
          : String(opt.option_text || opt.text || opt.label || opt.value || '');
        return text.trim().toLowerCase() === normalized;
      });

      if (optionIndex >= 0) {
        return optionIndex;
      }
    }

    return 0;
  };

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isInitialized, setIsInitialized] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  const [limitExceeded, setLimitExceeded] = useState(false);
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);

  const [examState, setExamState] = useState<'details' | 'testing' | 'results'>(
    mode === 'test' || mode === 'study' || mode === 'game'
      ? 'testing'
      : 'details'
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [feedbackType, setFeedbackType] = useState('unclear');
  const [feedbackComment, setFeedbackComment] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumPlans, setPremiumPlans] = useState<any[]>([]);
  const [premiumAccounts, setPremiumAccounts] = useState<any[]>([]);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [showAdModal, setShowAdModal] = useState(false);

  const QUESTION_LIMIT = 10;

  useEffect(() => {
    const fetchExamData = async () => {
      if (!resolvedExamId) return;
      try {
        setIsLoading(true);

        const [examRes, questionsRes] = await Promise.allSettled([
          apiClient.exam.getById(resolvedExamId),
          apiClient.exam.getQuestions(resolvedExamId, 'study') // Always request study mode to get correct answers for local scoring
        ]);

        // 1. Handle Exam Response
        if (examRes.status === 'fulfilled') {
          const examData = (examRes.value as any)?.exam || (examRes.value as any)?.data || examRes.value;
          setExam(examData);
          if (!isStudyMode && (examData?.duration || examData?.total_time)) {
            setTimeLeft((examData.duration || examData.total_time) * 60);
          } else if (isStudyMode) {
            setTimeLeft(9999);
          }
        }

        // 2. Handle Questions Response
        if (questionsRes.status === 'fulfilled') {
          const qValue = questionsRes.value as any;
          setLimitInfo(qValue?.limit_info || qValue?.data?.limit_info || null);
          const questionsData = qValue?.questions || qValue?.data || (Array.isArray(qValue) ? qValue : []);

          if (Array.isArray(questionsData)) {
            const mappedQuestions = questionsData.map((qItem: any, index: number) => {
              const q = qItem.question || qItem;
              const rawOptions = q.options || qItem.options || [];
              let correctIndex = -1;
              if (Array.isArray(rawOptions)) {
                correctIndex = rawOptions.findIndex((opt: any) => {
                  if (!opt || typeof opt !== 'object') return false;
                  return opt.is_correct === true || 
                         opt.is_correct === 1 || 
                         opt.is_correct === '1' || 
                         String(opt.is_correct).toLowerCase() === 'true';
                });
              }
              const normalizedOptions = Array.isArray(rawOptions)
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : ['Option A', 'Option B', 'Option C', 'Option D'];

              if (correctIndex < 0) {
                const fallback = typeof q.correct_answer !== 'undefined'
                  ? q.correct_answer
                  : (q.correctAnswer ?? 0);
                correctIndex = parseCorrectAnswerIndex(fallback, normalizedOptions);
              }

              return {
                id: q.id || qItem.id || index,
                question: typeof q.question_text === 'string' ? q.question_text : (typeof q.question === 'string' ? q.question : 'No question text provided'),
                options: normalizedOptions,
                correctAnswer: correctIndex,
                explanation: q.explanation || qItem.explanation || 'No explanation provided.',
                points: Number(q.points || qItem.points || 1)
              };
            });

            setQuestions(mappedQuestions);
          }

          if (qValue?.error) {
            const errorStr = String(qValue.error).toLowerCase();
            if (errorStr.includes('unauthenticated')) {
              setAuthRequired(true);
            } else if (errorStr.includes('limit') || errorStr.includes('403') || errorStr.includes('payment') || errorStr.includes('forbidden')) {
              setLimitExceeded(true);
            }
          }
        } else {
          console.warn('Questions fetch rejected:', questionsRes.reason);
        }

      } catch (error: any) {
        console.error("Error in fetchExamData:", error);
      } finally {
        setIsLoading(false);
      }
    };
    fetchExamData();
  }, [resolvedExamId]);

  // Guests are limited to the first `question_limit` questions (backend
  // limit_info: "Showing 10 of 24 questions. Register to access all"). The real
  // total is total_questions. Logged-in students (unless they hit the daily
  // attempt limit) get the full set.
  const isGuestLimited = !isStudent || limitExceeded;
  const realTotalQuestions =
    Number(limitInfo?.total_questions) > 0
      ? Number(limitInfo?.total_questions)
      : questions.length;
  const guestQuestionLimit = isGuestLimited
    ? Number(limitInfo?.question_limit) > 0
      ? Number(limitInfo?.question_limit)
      : QUESTION_LIMIT
    : realTotalQuestions;

  const navigateToQuestion = (targetIndex: number) => {
    if (isGuestLimited && targetIndex >= guestQuestionLimit) {
      setShowLoginModal(true);
      return;
    }
    setCurrentQuestionIndex(targetIndex);
    if (isStudyMode) {
      setShowFeedback(answers[targetIndex] !== undefined);
    }
  };

  useEffect(() => {
    if (examState === 'testing' && timeLeft > 0 && !isStudyMode) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (examState === 'testing' && timeLeft === 0 && !isStudyMode && exam) {
      handleSubmit();
    }
  }, [timeLeft, examState, isStudyMode, exam]);

  if (isLoading) {
    return (
      <div className="flex flex-col bg-gray-50 flex-1 min-h-screen pt-16">
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
          <p className="text-xl text-gray-500 font-medium text-center">Loading Exam...</p>
        </div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className=" flex flex-col bg-gray-50">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-2xl mx-auto p-4">
            {limitExceeded ? (
              <>
                <div className="text-red-500 mb-4 inline-flex justify-center p-3 rounded-full bg-red-100">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Limit Reached</h2>
                <p className="text-xl text-gray-600 mb-6">
                  You have exceeded your daily practice limit of 3 exams per day.
                </p>
                <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-6">
                  <h3 className="font-bold text-primary mb-2">Want to take unlimited exams?</h3>
                  <p className="text-primary text-sm mb-4">Upgrade to Premium to get unlimited access to all exams and features!</p>
                  <Link href="/pricing" className="inline-block px-6 py-3 bg-primary text-white font-bold rounded-lg transition hover:bg-primary-dark shadow-md">
                    Upgrade to Premium
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="text-xl text-gray-600 mb-6">
                  {authRequired ? 'A free account is required to access these questions.' : 'No questions available for this exam yet.'}
                </p>
                {authRequired && (
                  <div className="flex flex-col items-center gap-4 mb-8">
                    <Link href="/login" className="px-8 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition shadow-lg">
                      Login to Continue
                    </Link>
                    <Link href="/register" className="px-8 py-3 bg-white border-2 border-primary text-primary hover:bg-gray-50 font-bold rounded-xl transition">
                      Create Free Account
                    </Link>
                  </div>
                )}
              </>
            )}

            <Link href={basePath} className="inline-block px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-lg transition">
              Back to Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];

  const handleAnswer = (answer: string | number) => {
    const newAnswers = { ...answers, [currentQuestionIndex]: answer };
    setAnswers(newAnswers);
    
    if (isStudyMode) {
      setShowFeedback(true);
    }

    const newCount = answeredCount + 1;
    setAnsweredCount(newCount);
    if (newCount > 0 && newCount % 2 === 0) {
      setShowAdModal(true);
    }
  };

  const toggleFlag = () => {
    setFlagged({ ...flagged, [currentQuestionIndex]: !flagged[currentQuestionIndex] });
  };

  const handleSubmit = async () => {
    setExamState('results');

    if (isStudent && exam?.id) {
      try {
        const formattedAnswers = Object.entries(answers).map(([index, value]) => {
          const question = questions[parseInt(index)];
          return {
            question_id: question.id,
            selected_option_id: typeof value === 'number' ? value : undefined,
            answer_text: typeof value === 'string' ? value : undefined
          };
        });

        const submissionPayload = {
          answers: formattedAnswers,
          time_taken: (exam.duration || 60) * 60 - timeLeft
        };

        const attemptId = (window as any)._currentAttemptId || exam.id;
        await apiClient.student.finishExamAttempt(attemptId, submissionPayload);
      } catch (e) {
        console.warn("Failed to silently sync results", e);
      }
    }

    setTimeout(() => {
      setShowPremiumModal(true);
      setPremiumLoading(true);
      Promise.all([
        apiClient.payment.getPlans().catch(() => ({ plans: [] })),
        apiClient.payment.getPaymentAccounts().catch(() => ({ accounts: [] })),
      ]).then(([planRes, acctRes]: any) => {
        setPremiumPlans(planRes.plans || []);
        setPremiumAccounts(acctRes.accounts || []);
      }).finally(() => setPremiumLoading(false));
    }, 1500);
  };

  const calculateScore = () => {
    if (!questions || questions.length === 0) return 0;
    return questions.reduce((score, q, index) => {
      return answers[index] === q.correctAnswer ? score + (q.points || 1) : score;
    }, 0);
  };

  const totalPoints = questions?.reduce((sum, q) => sum + (q.points || 1), 0) || 0;
  const score = calculateScore();
  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  // --- DETAILS VIEW ---
  if (examState === 'details') {
    return (
      <div className=" flex flex-col bg-gray-50">
        <div className="flex-1 flex px-4 py-12 justify-center items-start">
          <div className="bg-card-bg rounded-xl shadow-sm border border-gray-200 p-8 max-w-3xl w-full mt-10">
            <h2 className="text-2xl font-bold text-center text-black mb-8">{exam.name}</h2>

            <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden mb-8">
              <div className="bg-gray-100 py-4 px-6 border-b border-gray-200 text-center font-semibold text-gray-700">
                Number of Questions
              </div>
              <div className="py-8 text-center text-3xl font-bold text-black">
                {realTotalQuestions}
              </div>
            </div>

            <div className="flex gap-4">
              <button
                onClick={async () => {
                  setExamState('testing');
                  if (isStudent && exam?.id) {
                    try {
                      const attemptRes = await apiClient.student.startExamAttempt(exam.id, { mode: 'test' });
                      if (attemptRes?.attempt?.id) {
                        (window as any)._currentAttemptId = attemptRes.attempt.id;
                      }
                    } catch (e) {
                      console.warn("Could not start official attempt tracker", e);
                    }
                  }
                }}
                className="flex-1 py-4 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition text-lg"
              >
                Test Myself
              </button>
              <button
                onClick={() => router.push('/login')}
                className="flex-1 py-4 bg-card-bg border-2 border-primary text-primary hover:bg-gray-50 font-bold rounded-lg transition text-lg"
              >
                Study More
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // --- RESULTS VIEW ---
  if (examState === 'results') {
    return (
      <div className=" flex flex-col bg-gray-50">
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
          <div className="bg-card-bg rounded-xl shadow-sm border border-gray-200 p-8 text-center">
            <CheckCircle className="w-16 h-16 text-green-600 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-black mb-2">Exam Completed!</h2>
            <div className="flex justify-center gap-8 mb-8 mt-6">
              <div>
                <p className="text-gray-500 mb-1">Score</p>
                <p className="text-2xl font-bold text-primary">{score} / {totalPoints}</p>
              </div>
              <div>
                <p className="text-gray-500 mb-1">Percentage</p>
                <p className="text-2xl font-bold text-black">{percentage}%</p>
              </div>
            </div>
            <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-6">
              <h3 className="font-bold text-primary mb-2">Want to see explanations and save your progress?</h3>
              <p className="text-primary text-sm mb-4">Sign up for free to access detailed analytics, save your exam history, and unlock all questions!</p>
              <Link href="/register" className="inline-block px-6 py-3 bg-primary text-white font-bold rounded-lg transition">
                Create Free Account
              </Link>
            </div>
            <Link href={basePath} className="text-gray-500 hover:text-black">Return to Exams List</Link>
          </div>
        </div>
      </div>
    );
  }

  // --- TESTING VIEW ---
  return (
    <div className="bg-gray-50 flex flex-col min-h-screen relative pt-16">
      {isStudyMode && (
        <div className="bg-primary/5 border-b border-primary/10 py-2">
          <div className="max-w-7xl mx-auto px-4 flex items-center gap-2">
            <div className="px-2 py-0.5 bg-primary text-white text-[10px] font-bold rounded uppercase tracking-wider">
              Study Mode
            </div>
            <span className="text-xs text-gray-500 font-medium">
              Immediate feedback & explanations enabled
            </span>
          </div>
        </div>
      )}
      {/* Question Limit Modal Overlay */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowLoginModal(false)}></div>
          <div className="bg-card-bg rounded-xl shadow-2xl p-8 max-w-lg w-full relative z-10 text-center flex flex-col items-center">
            <h3 className="text-xl text-gray-700 mb-8 whitespace-pre-line">{(limitExceeded && isStudent) ? "Daily limit reached! Upgrade to get unlimited access" : "Login to get the rest of the questions!"}</h3>
            <div className="flex gap-4 w-full max-w-xs justify-center mx-auto">
              <Link href={(limitExceeded && isStudent) ? "/pricing" : "/login"} className="flex-1 py-3 px-6 bg-primary-light hover:bg-primary text-white font-bold rounded-lg transition text-[15px]">
                {(limitExceeded && isStudent) ? "Upgrade Now" : "Login Now"}
              </Link>
              <button
                onClick={() => setShowLoginModal(false)}
                className="flex-1 py-3 px-6 bg-gray-500 hover:bg-gray-600 text-white font-bold rounded-lg transition text-[15px]"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Feedback Modal */}
      {showFeedbackModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowFeedbackModal(false)}></div>
          <div className="bg-card-bg rounded-xl shadow-2xl p-6 max-w-md w-full relative z-10">
            {feedbackSubmitted ? (
              <div className="text-center py-8">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <ThumbsUp className="w-8 h-8 text-green-600" />
                </div>
                <h3 className="text-lg font-bold text-gray-800 mb-2">Feedback Submitted!</h3>
                <p className="text-sm text-gray-500 mb-6">Thank you for helping us improve.</p>
                <button onClick={() => setShowFeedbackModal(false)} className="px-6 py-2 bg-primary text-white rounded-lg font-medium text-sm">Close</button>
              </div>
            ) : (
              <>
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-bold text-gray-800">Feedback on this Question</h3>
                  <button onClick={() => setShowFeedbackModal(false)} className="p-1 hover:bg-gray-100 rounded">
                    <X className="w-5 h-5 text-gray-400" />
                  </button>
                </div>
                <p className="text-xs text-gray-500 mb-4">Let us know what you think about this question. Your feedback helps improve the learning experience.</p>

                <div className="mb-4">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Feedback Type</label>
                  <div className="grid grid-cols-2 gap-2">
                    {[
                      { value: 'wrong_answer', label: 'Wrong Answer', icon: XCircle },
                      { value: 'unclear', label: 'Unclear', icon: HelpCircle },
                      { value: 'typo', label: 'Typo/Error', icon: AlertTriangle },
                      { value: 'difficult', label: 'Too Difficult', icon: ThumbsDown },
                      { value: 'easy', label: 'Too Easy', icon: ThumbsUp },
                      { value: 'other', label: 'Other', icon: Edit3 },
                    ].map(ft => {
                      const Icon = ft.icon;
                      const isActive = feedbackType === ft.value;
                      return (
                        <button
                          key={ft.value}
                          onClick={() => setFeedbackType(ft.value)}
                          className={`flex items-center gap-2 px-3 py-2.5 rounded-lg border text-sm font-medium transition-all ${isActive ? 'border-primary bg-primary/10 text-primary' : 'border-gray-200 hover:border-gray-300 text-gray-600'}`}
                        >
                          <Icon className="w-4 h-4 flex-shrink-0" />
                          <span>{ft.label}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="mb-4">
                  <label className="text-sm font-medium text-gray-700 mb-2 block">Comment (optional)</label>
                  <textarea
                    value={feedbackComment}
                    onChange={e => setFeedbackComment(e.target.value)}
                    placeholder="Tell us more about your feedback..."
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary resize-none"
                    maxLength={1000}
                  />
                  <p className="text-xs text-gray-400 mt-1 text-right">{feedbackComment.length}/1000</p>
                </div>

                <button
                  onClick={async () => {
                    if (!isStudent) {
                      setShowFeedbackModal(false);
                      setShowLoginModal(true);
                      return;
                    }
                    setFeedbackSubmitting(true);
                    try {
                      await apiClient.student.submitQuestionFeedback({
                        question_id: currentQuestion.id,
                        feedback_type: feedbackType,
                        comment: feedbackComment || undefined,
                      });
                      setFeedbackSubmitted(true);
                    } catch {
                      alert('Failed to submit feedback. Please try again.');
                    } finally {
                      setFeedbackSubmitting(false);
                    }
                  }}
                  disabled={feedbackSubmitting}
                  className="w-full py-2.5 bg-primary hover:bg-primary-dark disabled:opacity-50 text-white rounded-lg font-medium text-sm flex items-center justify-center gap-2"
                >
                  <Send className="w-4 h-4" />
                  {feedbackSubmitting ? 'Submitting...' : 'Submit Feedback'}
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Ad Modal - shows every 2 questions */}
      {showAdModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowAdModal(false)}></div>
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl relative z-10 animate-in fade-in zoom-in duration-200">
            <div className="bg-gradient-to-r from-primary to-primary-dark p-6 text-center">
              <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
                <Crown className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-1">Go Premium</h3>
              <p className="text-white/80 text-sm">Unlock unlimited learning</p>
            </div>
            <div className="p-6 space-y-4">
              <div className="space-y-3">
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                  <span className="text-gray-700">Unlimited exam attempts</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                  <span className="text-gray-700">Detailed answer explanations</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                  <span className="text-gray-700">Gaming mode & leaderboards</span>
                </div>
                <div className="flex items-center gap-3 text-sm">
                  <CheckCircle className="w-5 h-5 text-primary flex-shrink-0" />
                  <span className="text-gray-700">Ad-free experience</span>
                </div>
              </div>
              <Link
                href="/pricing"
                onClick={() => setShowAdModal(false)}
                className="block w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white text-center rounded-xl font-bold hover:from-primary-dark hover:to-primary transition"
              >
                Upgrade Now
              </Link>
              <button
                onClick={() => setShowAdModal(false)}
                className="block w-full text-sm text-gray-500 hover:text-gray-700 text-center"
              >
                Continue Studying
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Premium Upgrade Modal */}
      {showPremiumModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={() => setShowPremiumModal(false)}></div>
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl relative z-10">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gradient-to-br from-primary to-primary-dark rounded-xl flex items-center justify-center">
                  <Crown className="w-5 h-5 text-white" />
                </div>
                <h3 className="text-xl font-bold text-gray-900">Upgrade to Premium</h3>
              </div>
              <button onClick={() => setShowPremiumModal(false)} className="p-2 hover:bg-gray-100 rounded-full transition">
                <X className="w-5 h-5 text-gray-400" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <p className="text-sm text-gray-600">Unlock unlimited access to all exams, gaming mode, and advanced analytics.</p>

              {premiumLoading ? (
                <div className="text-center py-8">
                  <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
                  <p className="text-sm text-gray-500">Loading plans...</p>
                </div>
              ) : (
                <>
                  {premiumPlans.filter((p: any) => p.price > 0).map((plan: any) => (
                    <div key={plan.id} className="bg-primary/5 border border-primary/20 rounded-xl p-5">
                      <div className="flex items-center justify-between mb-3">
                        <h4 className="font-bold text-gray-900">{plan.name}</h4>
                        <span className="text-2xl font-bold text-primary">{plan.price} {plan.currency || 'ETB'}</span>
                      </div>
                      <p className="text-sm text-gray-600 mb-1">{plan.description || 'Full access to all features for one year.'}</p>
                      <p className="text-xs text-gray-400">{plan.duration_days} days access</p>
                    </div>
                  ))}

                  {premiumAccounts.length > 0 && (
                    <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                      <h4 className="font-bold text-indigo-900 mb-2 text-sm">Payment Methods</h4>
                      <div className="space-y-2 text-sm text-indigo-800">
                        {premiumAccounts.map((acc: any) => (
                          <div key={acc.id}>
                            <strong>{acc.bank_name || acc.name}</strong>: {acc.account_number}
                            {acc.account_holder_name ? ` (${acc.account_holder_name})` : ''}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <Link
                    href={isStudent ? '/student/premium' : '/register'}
                    className="block w-full py-3 bg-gradient-to-r from-primary to-primary-dark text-white text-center rounded-xl font-bold hover:from-primary-dark hover:to-primary transition"
                  >
                    {isStudent ? 'Go to Premium Upgrade' : 'Create Free Account'}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Timer Bar */}
      {!isStudyMode && (
        <div className="bg-card-bg border-b py-3 text-center sticky top-0 z-10">
          <div className="inline-flex items-center gap-2 border border-gray-300 rounded px-4 py-1.5 text-gray-800 font-medium">
            <Clock className="w-4 h-4 text-gray-600" />
            Time left {formatTime(timeLeft)} sec
          </div>
        </div>
      )}

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Col - Question Info */}
        <div className="lg:col-span-2 bg-gray-200 border-l-4 border-gray-400 p-4">
          <h2 className="text-xl font-bold text-gray-700 mb-2">Question {currentQuestionIndex + 1}/{realTotalQuestions}</h2>
          <button onClick={toggleFlag} className="text-primary-dark hover:text-primary font-medium text-sm flex items-center gap-1 mb-3">
            <Flag className="w-4 h-4" />
            {flagged[currentQuestionIndex] ? 'Unflag Question' : 'Flag Question'}
          </button>
          {isStudyMode && (
            <button onClick={() => { setShowFeedbackModal(true); setFeedbackSubmitted(false); setFeedbackComment(''); }} className="text-primary-dark hover:text-primary font-medium text-sm flex items-center gap-1">
              <MessageSquare className="w-4 h-4" />
              Give Feedback
            </button>
          )}
        </div>

        {/* Middle Col - Question Content */}
        <div className="lg:col-span-7 bg-[#E8F4F8] p-8 rounded min-h-[500px]">
          {currentQuestion ? (
            <>
              <h3 className="text-lg text-gray-800 mb-8 whitespace-pre-wrap">{String(currentQuestion.question || 'No question text')}</h3>

              <div className="space-y-4 max-w-2xl">
                {Array.isArray(currentQuestion.options) && currentQuestion.options.map((option: any, index: number) => {
                  const letter = String.fromCharCode(65 + index);
                  const isSelected = answers[currentQuestionIndex] === index;
                  const isCorrect = index === currentQuestion.correctAnswer;
                  let optionClass = `w-full text-left flex items-center gap-4 p-4 border-2 rounded-xl transition-all `;
                  if (showFeedback && isStudyMode) {
                    if (isCorrect) optionClass += 'border-green-500 bg-green-50 ';
                    else if (isSelected) optionClass += 'border-red-500 bg-red-50 ';
                    else optionClass += 'border-gray-200 opacity-60 ';
                  } else {
                    optionClass += isSelected ? 'border-primary bg-primary/5 ' : 'border-gray-200 hover:border-primary/60 bg-white ';
                  }
                  return (
                    <label key={index} className={`${optionClass} cursor-pointer`}>
                      <input
                        type="radio"
                        name={`question-${currentQuestionIndex}`}
                        value={index}
                        checked={isSelected}
                        onChange={() => handleAnswer(index)}
                        disabled={showFeedback && isStudyMode}
                        className="mt-0.5 h-5 w-5 text-primary border-gray-300 focus:ring-primary"
                      />
                      <span className="w-8 h-8 rounded-full border-2 border-current flex items-center justify-center font-bold text-sm flex-shrink-0">{letter}</span>
                      <span className={`flex-1 text-lg ${isSelected ? 'font-medium' : 'text-gray-700'}`}>
                        {String(option)}
                      </span>
                      {showFeedback && isStudyMode && isCorrect && <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />}
                      {showFeedback && isStudyMode && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />}
                    </label>
                  );
                })}
              </div>

              {/* Explanation Block for Study Mode */}
              {isStudyMode && showFeedback && currentQuestion.explanation && (
                <div className="mt-8 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="bg-blue-50 border-l-4 border-blue-500 p-6 rounded-r-xl">
                    <div className="flex items-center gap-2 mb-3 text-blue-800">
                      <BookOpen className="w-5 h-5" />
                      <h4 className="font-bold text-lg">Explanation</h4>
                    </div>
                    <p className="text-blue-900 leading-relaxed text-lg">
                      {currentQuestion.explanation}
                    </p>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <AlertCircle className="w-12 h-12 mb-4 opacity-20" />
              <p>Question content is unavailable.</p>
            </div>
          )}

          {/* Navigation Buttons inside Middle pane */}
          <div className="mt-12 flex justify-between">
            <button
              onClick={() => navigateToQuestion(Math.max(0, currentQuestionIndex - 1))}
              disabled={currentQuestionIndex === 0}
              className="px-6 py-2 rounded font-medium bg-card-bg border border-gray-300 text-gray-700 disabled:opacity-50"
            >
              Previous
            </button>

            {currentQuestionIndex === questions.length - 1 ? (
              <button onClick={handleSubmit} className="px-6 py-2 rounded font-medium bg-primary text-white">
                Finish Exam
              </button>
            ) : (
              <button
                onClick={() => navigateToQuestion(Math.min(questions.length - 1, currentQuestionIndex + 1))}
                className="px-6 py-2 rounded font-medium bg-card-bg border border-gray-300 text-gray-700"
              >
                Next
              </button>
            )}
          </div>
        </div>

        {/* Right Col - Navigation Grid */}
        <div className="lg:col-span-3">
          <div className="text-right mb-4">
            <Link href="/login" className="text-sm font-bold text-primary hover:underline">
              Login for better experiance
            </Link>
          </div>

          <div className="bg-gray-100 border border-gray-200">
            <div className="bg-gray-200 py-3 text-center border-b border-gray-300 font-semibold text-gray-700">
              Exam Navigation
            </div>
            <div className="p-4 grid grid-cols-5 sm:grid-cols-6 lg:grid-cols-5 gap-2">
              {Array.from({ length: realTotalQuestions }, (_, idx) => {
                const isLocked = isGuestLimited && idx >= guestQuestionLimit;
                const isActive = currentQuestionIndex === idx;
                const isAnswered = answers[idx] !== undefined;
                const isFlagged = flagged[idx];

                let btnClass = "w-10 h-10 flex items-center justify-center border font-medium text-sm transition-colors ";

                if (isLocked) {
                  btnClass += "border-gray-300 bg-gray-100 text-gray-400 opacity-60 cursor-not-allowed";
                } else if (isActive) {
                  btnClass += "border-primary bg-primary/10 text-primary";
                } else if (isFlagged) {
                  btnClass += "border-red-400 bg-red-50 text-red-600";
                } else if (isAnswered) {
                  btnClass += "border-gray-400 bg-gray-200 text-black";
                } else {
                  btnClass += "border-gray-300 bg-card-bg text-gray-600 hover:bg-gray-50";
                }

                return (
                  <button
                    key={idx}
                    onClick={() => (isLocked ? setShowLoginModal(true) : navigateToQuestion(idx))}
                    className={btnClass}
                    title={isLocked ? "Locked - login to access all questions" : undefined}
                  >
                    {idx + 1}
                    {isLocked && <Lock className="w-2.5 h-2.5 ml-0.5 inline" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}