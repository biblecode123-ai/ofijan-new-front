"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Clock, AlertTriangle, CheckCircle, Lock } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: number[];
  correct_answer?: string;
  explanation?: string;
  points: number;
}

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
}

interface ExamAttempt {
  id: number;
  exam_id: number;
  start_time: string;
  expires_at?: string | null;
  end_time?: string;
  score?: number;
  status: 'started' | 'completed' | 'expired';
}

const RealExamMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [warningShown, setWarningShown] = useState(false);
  const [violations, setViolations] = useState(0);
  const [warningMessage, setWarningMessage] = useState('');
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const examContainerRef = React.useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initializeRealExam = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // A plan-gated exam surfaces here as an error message from the
          // (both-gated) detail endpoints — show the upgrade gate, not a
          // silent redirect.
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
            setPremiumLocked(true);
            return;
          }
          router.push('/student/exam');
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Start attempt (exam_id is required by the student route — without
        // it the request 422s and pointlessly falls back to the public
        // endpoint, where the 403 would arrive unstructured).
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'real-mode' as any }) as any;
        if (attemptRes && attemptRes.attempt) {
          const resumed = attemptRes.attempt as ExamAttempt;
          // On resume the server's expires_at is authoritative — resetting to
          // a full duration*60 hands back every second already spent, and an
          // expired attempt would restart with a whole fresh timer.
          const expiresAt = Date.parse(String(resumed.expires_at ?? ''));
          const remaining = Number.isNaN(expiresAt)
            ? examData.duration * 60
            : Math.min(examData.duration * 60,
                Math.max(0, Math.floor((expiresAt - Date.now()) / 1000)));

          // Fetch questions first: the timer effect auto-submits when
          // timeRemaining hits 0, which must not race an empty question list.
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          setQuestions(questionsRes.data as Question[]);
          setLimitInfo((questionsRes as any)?.limit_info || null);

          setAttempt(resumed);
          setTimeRemaining(remaining);
        } else {
          const startErr = attemptRes?.error;
          const startMsg = startErr instanceof Error ? startErr.message : String(startErr?.message || startErr || '');
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(startMsg)) {
            setPremiumLocked(true);
            return;
          }
          router.push('/student/exam');
        }
        
      } catch (error) {
        // The start-attempt fallback throws the backend's raw message; a
        // plan restriction must show the upgrade gate, never a silent bounce.
        const msg = (error as Error)?.message || '';
        if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(msg)) {
          setPremiumLocked(true);
          return;
        }
        router.push('/student/exam');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      initializeRealExam();
    }
  }, [examId, router]);

  useEffect(() => {
    if (timeRemaining > 0 && attempt?.status === 'started') {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && attempt) {
      handleSubmitExam();
    }

    // Show warning when time is running out. Guard on `attempt` +
    // `timeRemaining > 0`: timeRemaining boots at 0, so without the guard the
    // "less than 5 minutes" banner fired on mount and stuck around forever.
    if (attempt && timeRemaining > 0 && timeRemaining < 300 && !warningShown) {
      setWarningShown(true);
    }
  }, [timeRemaining, attempt, warningShown]);

  useEffect(() => {
    // Prevent navigation away from exam
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (examStarted && attempt?.status === 'started') {
        e.preventDefault();
        e.returnValue = 'You are in the middle of a real exam. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [examStarted, attempt]);

  // Anti-cheat detection
  useEffect(() => {
    if (!examStarted || attempt?.status !== 'started') return;
    
    const registerViolation = (reason: string) => {
      setViolations((prev) => {
        const newCount = prev + 1;
        if (newCount === 1) {
          setWarningMessage('Warning: ' + reason + '. Please stay focused on the exam.');
        } else if (newCount === 2) {
          setWarningMessage('Final warning: ' + reason + '. One more violation will auto-submit your exam.');
        } else if (newCount >= 3) {
          setWarningMessage('Exam will be submitted due to multiple violations.');
          setTimeout(() => handleSubmitExam(), 2000);
        }
        return newCount;
      });
    };

    // 1. Fullscreen request on mount
    const requestFullscreen = async () => {
      if (document.documentElement && document.fullscreenEnabled) {
        try {
          await document.documentElement.requestFullscreen();
        } catch (e) {
          // Fullscreen request failed - continue without fullscreen
        }
      }
    };
    requestFullscreen();

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) {
        registerViolation('Exited fullscreen');
      }
    };

    // 2. Tab visibility change
    const handleVisibilityChange = () => {
      if (document.hidden) {
        registerViolation('Tab hidden');
      }
    };

    // 3. Window blur/focus
    const handleBlur = () => {
      registerViolation('Window lost focus');
    };

    // 4. Block copy/paste/cut/contextmenu
    const blockCopyPaste = (e: Event) => {
      e.preventDefault();
      registerViolation('Attempted copy/paste/cut');
    };

    // 5. Block dev-tool shortcuts
    const blockDevTools = (e: KeyboardEvent) => {
      if (e.key === 'F12') {
        e.preventDefault();
        registerViolation('Developer tools shortcut (F12)');
        return;
      }
      if (e.ctrlKey && e.shiftKey && (e.key.toLowerCase() === 'i' || e.key.toLowerCase() === 'j')) {
        e.preventDefault();
        registerViolation('Developer tools shortcut (Ctrl+Shift+I/J)');
        return;
      }
      if (e.ctrlKey && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        registerViolation('View source shortcut (Ctrl+U)');
        return;
      }
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('visibilitychange', handleVisibilityChange);
    window.addEventListener('blur', handleBlur);
    document.addEventListener('copy', blockCopyPaste);
    document.addEventListener('cut', blockCopyPaste);
    document.addEventListener('paste', blockCopyPaste);
    document.addEventListener('contextmenu', blockCopyPaste);
    document.addEventListener('keydown', blockDevTools);

    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('blur', handleBlur);
      document.removeEventListener('copy', blockCopyPaste);
      document.removeEventListener('cut', blockCopyPaste);
      document.removeEventListener('paste', blockCopyPaste);
      document.removeEventListener('contextmenu', blockCopyPaste);
      document.removeEventListener('keydown', blockDevTools);
    };
  }, [examStarted, attempt]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionId: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) {
      setCurrentQuestionIndex(prev => prev - 1);
    }
  };

  const handleStartExam = () => {
    setExamStarted(true);
  };

  const handleSubmitExam = async () => {
    if (!attempt || submitting) return;
    
    try {
      setSubmitting(true);
      
      // Submit all answers
      const answerData = questions.map((q) => {
        const answer = answers[q.id];
        const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
        const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
        return {
          attempt_id: attempt.id,
          question_id: q.id,
          answer_text: answer,
          ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
        };
      });

      await apiClient.student.submitAnswers(attempt.id, answerData);

      // Complete the exam
      await apiClient.student.finishExamAttempt(attempt.id, {
        answers: questions.map((q) => {
          const answer = answers[q.id];
          const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            question_id: q.id,
            answer_text: answer,
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
          };
        }),
        time_taken: (exam?.duration || 0) * 60 - timeRemaining
      });
      
      // Redirect to results
      router.push(`/student/exam/${examId}/results`);
      
    } catch (error) {
      setSubmitting(false);
    }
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

  if (premiumLocked) {
    return (
      <PremiumExamGate
        examName={exam?.name}
        isStudent
        backHref="/student/exam"
      />
    );
  }

  if (!exam || !attempt) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Real Exam Not Available</h2>
          <p className="text-gray-600 mb-6">Unable to load real exam session. Please try again.</p>
          <button 
            onClick={() => router.push('/student/exam')}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
          >
            Back to Exams
          </button>
        </div>
      </StudentLayout>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  // Guests are limited to the first `question_limit` questions (backend
  // limit_info: "Showing 10 of 51 questions. Register to access all"). Show the
  // real total and lock the rest.
  const realTotalQuestions =
    Number(limitInfo?.total_questions) > 0
      ? Number(limitInfo?.total_questions)
      : questions.length;
  const guestQuestionLimit =
    Number(limitInfo?.question_limit) > 0
      ? Number(limitInfo?.question_limit)
      : 10;
  const isGuestLimited = realTotalQuestions > questions.length;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <StudentLayout>
      <div ref={examContainerRef} className="max-w-4xl mx-auto px-4 py-8">
        {/* Real Exam Header */}
        <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-xl shadow-lg p-6 mb-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-1">{exam.name}</h1>
              <p className="text-red-100">Real Exam Mode - Official Conditions</p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              timeRemaining < 300 ? 'bg-red-700 animate-pulse' : 'bg-white/20'
            }`}>
              <Clock className="w-5 h-5" />
              <span className="font-mono font-bold">{formatTime(timeRemaining)}</span>
            </div>
          </div>
          
          {/* Warning */}
          {warningShown && (
            <div className="bg-yellow-400 text-yellow-900 px-4 py-2 rounded-lg mb-4 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" />
              <span className="font-semibold">Less than 5 minutes remaining!</span>
            </div>
          )}
          
          {/* Progress Bar */}
          <div className="w-full bg-white/30 rounded-full h-3">
            <div 
              className="bg-white h-3 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between mt-2 text-sm text-red-100">
            <span>Question {currentQuestionIndex + 1} of {realTotalQuestions}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>

          {/* Warning / Violations Message */}
          {warningMessage && (
            <div className="bg-red-800 text-white px-4 py-3 rounded-lg mt-4 flex items-center gap-2 border border-red-400">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span className="font-semibold">{warningMessage} ({violations}/3 violations)</span>
            </div>
          )}
          
          {/* Exam Rules */}
          <div className="bg-white/10 rounded-lg p-4 mt-4">
            <h3 className="font-bold mb-2 flex items-center gap-2">
              <Lock className="w-4 h-4" />
              Exam Rules
            </h3>
            <ul className="text-sm space-y-1 text-red-100">
              <li>• No going back to previous questions</li>
              <li>• No feedback during the exam</li>
              <li>• Timer cannot be paused</li>
              <li>• Results shown only after completion</li>
              <li>• No external resources allowed</li>
            </ul>
          </div>
        </div>

        {/* Exam Start Screen */}
        {!examStarted ? (
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <div className="mb-6">
              <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <FileText className="w-10 h-10 text-red-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-900 mb-2">Ready to Start Real Exam</h2>
              <p className="text-gray-600 mb-6">
                This is an official exam simulation. Make sure you are ready as you will not be able to pause or go back once started.
              </p>
              <div className="bg-gray-50 rounded-lg p-4 mb-6">
                <h3 className="font-semibold text-gray-900 mb-2">Exam Details</h3>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-600">Duration:</span>
                    <span className="font-semibold">{exam.duration} minutes</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Questions:</span>
                    <span className="font-semibold">{realTotalQuestions}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Category:</span>
                    <span className="font-semibold">{exam.category}</span>
                  </div>
                  <div>
                    <span className="text-gray-600">Topic:</span>
                    <span className="font-semibold">{exam.topic}</span>
                  </div>
                </div>
              </div>
              <button
                onClick={handleStartExam}
                className="px-8 py-4 bg-red-600 text-white rounded-xl font-bold text-lg hover:bg-red-700 transition-all transform hover:scale-105"
              >
                Start Real Exam
              </button>
            </div>
          </div>
        ) : (
          <>
            {/* Question */}
            <div className="bg-white rounded-xl shadow-sm p-6 mb-6 select-none">
              <div className="mb-6">
                <div className="flex items-start gap-3 mb-4">
                  <div className="w-8 h-8 bg-red-600 text-white rounded-full flex items-center justify-center font-semibold">
                    {currentQuestionIndex + 1}
                  </div>
                  <div className="flex-1">
                    <h3 className="text-lg font-semibold text-gray-900 mb-2">
                      {currentQuestion?.question}
                    </h3>
                    <p className="text-sm text-gray-600">Points: {currentQuestion?.points || 1}</p>
                  </div>
                </div>

                {/* Answer Options */}
                {currentQuestion?.type === 'multiple_choice' && currentQuestion.options && (
                  <div className="space-y-3 ml-11">
                    {currentQuestion.options.map((option, index) => (
                      <label 
                        key={index}
                        className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          answers[currentQuestion.id] === option.toString()
                            ? 'border-red-600 bg-red-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value={option}
                          checked={answers[currentQuestion.id] === option.toString()}
                          onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                          className="mr-3"
                        />
                        <span className="text-gray-900">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {currentQuestion?.type === 'true_false' && (
                  <div className="space-y-3 ml-11">
                    {['true', 'false'].map((option) => (
                      <label 
                        key={option}
                        className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                          answers[currentQuestion.id] === option
                            ? 'border-red-600 bg-red-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                      >
                        <input
                          type="radio"
                          name={`question-${currentQuestion.id}`}
                          value={option}
                          checked={answers[currentQuestion.id] === option}
                          onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                          className="mr-3"
                        />
                        <span className="text-gray-900 capitalize">{option}</span>
                      </label>
                    ))}
                  </div>
                )}

                {currentQuestion?.type === 'essay' && (
                  <div className="ml-11">
                    <textarea
                      value={answers[currentQuestion.id] || ''}
                      onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                      className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-red-600 focus:outline-none"
                      rows={6}
                      placeholder="Write your answer here..."
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Navigation */}
            <div className="flex items-center justify-between">
              <div className="text-gray-400 text-sm">
                No going back in real exam mode
              </div>

              <div className="flex gap-2 flex-wrap justify-center">
                {Array.from({ length: realTotalQuestions }, (_, index) => {
                  const isLocked = isGuestLimited && index >= guestQuestionLimit;
                  return (
                    <button
                      key={index}
                      disabled={index < currentQuestionIndex && !isLocked}
                      onClick={() => (isLocked ? setShowLoginModal(true) : undefined)}
                      title={isLocked ? "Locked - login to access all questions" : undefined}
                      className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                        isLocked
                          ? 'bg-gray-100 text-gray-400 opacity-60 cursor-not-allowed'
                          : index === currentQuestionIndex
                          ? 'bg-red-600 text-white'
                          : answers[index + 1]
                          ? 'bg-green-100 text-green-700'
                          : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                      }`}
                    >
                      {index + 1}
                      {isLocked && <Lock className="w-3 h-3 ml-0.5 inline" />}
                    </button>
                  );
                })}
              </div>

              {currentQuestionIndex === questions.length - 1 ? (
                <button
                  onClick={handleSubmitExam}
                  disabled={submitting}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  {submitting ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      Submitting...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-5 h-5" />
                      Submit Exam
                    </>
                  )}
                </button>
              ) : (
                <button
                  onClick={handleNextQuestion}
                  className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                >
                  Next Question
                </button>
              )}
            </div>
          </>
        )}
      </div>

      {/* Locked Question Modal - guests are capped at question_limit */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowLoginModal(false)}></div>
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full relative z-10 text-center">
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h3 className="text-xl font-bold text-gray-800 mb-3">Login to get the rest of the questions!</h3>
            <p className="text-gray-600 mb-6">
              You're viewing {questions.length} of {realTotalQuestions} questions. Create a free account to unlock all of them.
            </p>
            <div className="flex gap-4 justify-center">
              <Link href="/login" className="flex-1 py-3 bg-primary text-white font-bold rounded-lg transition hover:bg-primary/90">
                Login Now
              </Link>
              <Link href="/register" className="flex-1 py-3 bg-gray-100 text-gray-700 font-bold rounded-lg transition hover:bg-gray-200">
                Create Free Account
              </Link>
            </div>
            <button
              onClick={() => setShowLoginModal(false)}
              className="mt-4 text-sm text-gray-500 hover:text-gray-700 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </StudentLayout>
  );
};

export default RealExamMode;
