"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Clock, AlertTriangle, CheckCircle, Lock } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  clearExamAutosave,
  submitRejectionMessage,
  countUnanswered,
  hasTimeLimit,
  loadExamAutosave,
  resolveExamDeadline,
  restoreAnswers,
} from '@shared/lib/examAutosave';
import { browserStorage, formatClock, useAutosaveWriter, useDeadlineCountdown, useServerAnswerSync } from '@apps/exams/hooks/useExamSession';
import { toSyncAnswers } from '@shared/lib/answerSync';
import AnswerSyncStatus from '@apps/exams/components/AnswerSyncStatus';
import FinishExamDialog from '@apps/exams/components/FinishExamDialog';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import LazyMathText from '@apps/exams/components/LazyMathText';

const AUTOSAVE_MODE = 'real-mode';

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
  /** Epoch ms when time runs out; null = no time limit / not resolved yet. */
  const [deadline, setDeadline] = useState<number | null>(null);
  const submittingRef = useRef(false);
  /** Attempt submitted successfully — stops the timer and the autosave. */
  const [completed, setCompleted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  /** Local autosave restored (or nothing to restore) — writing may start. */
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [restoredCount, setRestoredCount] = useState(0);
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [violations, setViolations] = useState(0);
  const violationsRef = useRef(0);
  /** Always the latest submit handler (sees the latest answers). */
  const submitRef = useRef<() => Promise<void>>(async () => {});
  const [warningMessage, setWarningMessage] = useState('');
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const examContainerRef = useRef<HTMLDivElement>(null);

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
          // Fetch questions first: the timer only starts once they are loaded
          // (see the restore effect), so an expired attempt can never
          // auto-submit an empty question list.
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          setQuestions((questionsRes.data as Question[]) || []);
          setLimitInfo((questionsRes as any)?.limit_info || null);

          setAttempt(resumed);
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

  // Once the attempt, its questions and the signed-in user are known:
  // restore answers saved on this device for THIS attempt, then arm the
  // timer. The server's expires_at is authoritative — resetting to a full
  // duration handed back every second already spent. Duration 0/missing
  // means no time limit (no countdown, no auto-submit).
  useEffect(() => {
    if (autosaveReady || authLoading || !attempt || !exam || questions.length === 0) return;
    const saved = loadExamAutosave(
      browserStorage(),
      { examId, mode: AUTOSAVE_MODE, userId, attemptId: attempt.id },
      Date.now(),
    );
    if (saved) {
      const restored = restoreAnswers<string>(saved.answers, questions.map((q) => q.id));
      const restoredN = Object.keys(restored).length;
      if (restoredN > 0) {
        setAnswers(restored);
        setRestoredCount(restoredN);
      }
      setCurrentQuestionIndex(Math.min(saved.currentIndex, questions.length - 1));
    }
    setDeadline(
      resolveExamDeadline({
        durationMinutes: exam.duration,
        serverExpiresAt: attempt.expires_at,
        savedDeadline: saved?.deadline ?? null,
        now: Date.now(),
      }),
    );
    setAutosaveReady(true);
  }, [autosaveReady, authLoading, attempt, exam, questions, examId, userId]);

  useAutosaveWriter(
    autosaveReady && !completed && !!attempt,
    attempt ? { examId, mode: AUTOSAVE_MODE, userId, attemptId: attempt.id } : null,
    { answers, currentIndex: currentQuestionIndex, deadline },
  );

  // Also save the answers to the server while the student works (the
  // device copy above stays the fallback; the submit below still sends all).
  const syncAnswers = useMemo(() => toSyncAnswers(questions, answers), [questions, answers]);
  const syncStatus = useServerAnswerSync({
    attemptId: attempt?.id,
    answers: syncAnswers,
    enabled: autosaveReady && examStarted && !completed && !submitting && !!attempt && userId !== null,
  });

  // Time-up auto-submit goes through a ref inside the hook, so it always
  // submits the LATEST answers.
  const secondsLeft = useDeadlineCountdown(deadline, autosaveReady && !completed, () => {
    void handleSubmitExam();
  });
  const warningShown = secondsLeft !== null && secondsLeft > 0 && secondsLeft < 300;

  useEffect(() => {
    // Prevent navigation away from exam
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (examStarted && attempt?.status === 'started' && !completed) {
        e.preventDefault();
        e.returnValue = 'You are in the middle of a real exam. Are you sure you want to leave?';
      }
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [examStarted, attempt, completed]);

  // Anti-cheat detection
  useEffect(() => {
    if (!examStarted || attempt?.status !== 'started' || completed) return;
    
    const registerViolation = (reason: string) => {
      // Count in a ref (no side effects inside a state updater) and submit
      // through submitRef: the handler captured when this effect ran holds
      // the answers from exam start, which made the forced submit send an
      // empty/old answer set.
      const newCount = violationsRef.current + 1;
      violationsRef.current = newCount;
      setViolations(newCount);
      if (newCount === 1) {
        setWarningMessage('Warning: ' + reason + '. Please stay focused on the exam.');
      } else if (newCount === 2) {
        setWarningMessage('Final warning: ' + reason + '. One more violation will auto-submit your exam.');
      } else if (newCount === 3) {
        setWarningMessage('Exam will be submitted due to multiple violations.');
        setTimeout(() => { void submitRef.current(); }, 2000);
      }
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
  }, [examStarted, attempt, completed]);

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

  const elapsedSeconds = (): number => {
    if (deadline !== null && secondsLeft !== null && exam?.duration) {
      return Math.max(0, exam.duration * 60 - secondsLeft);
    }
    const startedMs = Date.parse(String(attempt?.start_time ?? ''));
    return Number.isFinite(startedMs) ? Math.max(0, Math.round((Date.now() - startedMs) / 1000)) : 0;
  };

  const handleSubmitExam = async () => {
    if (!attempt || submittingRef.current || completed) return;
    // Never submit before the questions exist (that sent an empty set).
    if (questions.length === 0) return;
    submittingRef.current = true;
    
    try {
      setSubmitting(true);
      setSubmitError(null);
      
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
      const finishRes = await apiClient.student.finishExamAttempt(attempt.id, {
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
        time_taken: elapsedSeconds(),
      });
      const rejection = submitRejectionMessage(finishRes);
      if (rejection) throw new Error(rejection);
      setCompleted(true);
      setShowFinishDialog(false);
      clearExamAutosave(browserStorage(), { examId, mode: AUTOSAVE_MODE, userId });
      
      // Redirect to results
      router.push(`/student/exam/${examId}/results`);
    } catch (err) {
      // Keep every answer (in memory and in the local autosave) so the
      // student can retry — a failed submit used to be silent.
      const detail = err instanceof Error && err.message ? err.message : 'Please check your connection and try again.';
      setSubmitError(detail);
      setShowFinishDialog(false);
      toast.error('Your exam was not submitted', {
        description: `${detail} Your answers are saved on this device — press Submit to try again.`,
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  useEffect(() => {
    submitRef.current = handleSubmitExam;
  });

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

  if (!exam || !attempt || questions.length === 0) {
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
  const unansweredCount = countUnanswered(questions.map((q) => q.id), answers);
  const answeredCount = questions.length - unansweredCount;

  return (
    <StudentLayout>
      <div ref={examContainerRef} className="max-w-4xl mx-auto px-4 py-8">
        {/* Real Exam Header */}
        <div className="bg-gradient-to-r from-red-600 to-orange-600 rounded-xl shadow-lg p-6 mb-6 text-white">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div>
              <h1 className="text-2xl font-bold mb-1">{exam.name}</h1>
              <p className="text-red-100">Real Exam Mode - Official Conditions</p>
            </div>
            <div
              role="timer"
              aria-label="Time remaining"
              className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
                warningShown ? 'bg-red-700 animate-pulse' : 'bg-white/20'
              }`}
            >
              <Clock className="w-5 h-5" aria-hidden="true" />
              <span className="font-mono font-bold">
                {secondsLeft !== null ? formatClock(secondsLeft) : deadline === null && autosaveReady ? 'No time limit' : '--:--'}
              </span>
            </div>
            <TimerAnnouncer secondsLeft={secondsLeft} />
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
                    <span className="font-semibold">{hasTimeLimit(exam.duration) ? `${exam.duration} minutes` : 'No time limit'}</span>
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
                {restoredCount > 0 ? 'Resume Real Exam' : 'Start Real Exam'}
              </button>
              {restoredCount > 0 && (
                <p className="mt-4 text-sm text-green-700" role="status">
                  We restored {restoredCount} answer{restoredCount === 1 ? '' : 's'} saved on this device.
                </p>
              )}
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
                    <LazyMathText as="h3" id={`real-question-${currentQuestion?.id}`} className="text-lg font-semibold text-gray-900 mb-2 block">
                      {currentQuestion?.question}
                    </LazyMathText>
                    <p className="text-sm text-gray-600">Points: {currentQuestion?.points || 1}</p>
                  </div>
                </div>

                {/* Answer Options */}
                {currentQuestion?.type === 'multiple_choice' && currentQuestion.options && (
                  <div className="space-y-3 sm:ml-11" role="radiogroup" aria-labelledby={`real-question-${currentQuestion.id}`}>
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
                        <LazyMathText className="text-gray-900">{option}</LazyMathText>
                      </label>
                    ))}
                  </div>
                )}

                {currentQuestion?.type === 'true_false' && (
                  <div className="space-y-3 sm:ml-11" role="radiogroup" aria-labelledby={`real-question-${currentQuestion.id}`}>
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
                  <div className="sm:ml-11">
                    <textarea
                      aria-labelledby={`real-question-${currentQuestion.id}`}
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

            {submitError && !completed && (
              <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-4 flex flex-wrap items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
                <div className="flex-1 min-w-[12rem] text-sm">
                  <p className="font-semibold text-red-800">Your exam was not submitted.</p>
                  <p className="text-red-700 mt-1">{submitError} Your answers are still here and saved on this device.</p>
                </div>
                <button
                  type="button"
                  onClick={() => void handleSubmitExam()}
                  disabled={submitting}
                  className="shrink-0 px-4 py-2 bg-red-600 hover:bg-red-700 text-white text-sm font-bold rounded-lg transition disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Try again'}
                </button>
              </div>
            )}

            {/* Navigation: the palette wraps in a scrollable box (up to 150
                questions), so the action buttons below always stay visible. */}
            <div className="space-y-4">
              <nav
                aria-label="Question navigator"
                className="max-h-40 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3"
              >
                <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
                  {Array.from({ length: realTotalQuestions }, (_, index) => {
                    const isLocked = isGuestLimited && index >= guestQuestionLimit;
                    const qId = questions[index]?.id;
                    const isAnswered = qId !== undefined && !!answers[qId];
                    return (
                      <button
                        key={index}
                        type="button"
                        disabled={index < currentQuestionIndex && !isLocked}
                        onClick={() => (isLocked ? setShowLoginModal(true) : undefined)}
                        title={isLocked ? "Locked - login to access all questions" : undefined}
                        aria-label={`Question ${index + 1}${isLocked ? ', locked' : isAnswered ? ', answered' : ''}`}
                        aria-current={index === currentQuestionIndex ? 'step' : undefined}
                        className={`h-10 rounded-lg text-sm font-medium transition-colors ${
                          isLocked
                            ? 'bg-gray-100 text-gray-400 opacity-60 cursor-not-allowed'
                            : index === currentQuestionIndex
                            ? 'bg-red-600 text-white'
                            : isAnswered
                            ? 'bg-green-100 text-green-700'
                            : 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        }`}
                      >
                        {index + 1}
                        {isLocked && <Lock className="w-3 h-3 ml-0.5 inline" aria-hidden="true" />}
                      </button>
                    );
                  })}
                </div>
              </nav>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-gray-500 text-sm">
                    No going back in real exam mode · {answeredCount} of {questions.length} answered
                  </div>
                  <AnswerSyncStatus status={syncStatus} className="mt-1" />
                </div>

                <div className="flex flex-wrap gap-2">
                  {currentQuestionIndex < questions.length - 1 && (
                    <>
                      {/* Finish is reachable from any question, not only the last. */}
                      <button
                        type="button"
                        onClick={() => setShowFinishDialog(true)}
                        disabled={submitting || completed}
                        className="px-4 py-3 border-2 border-red-600 text-red-700 rounded-lg font-semibold hover:bg-red-50 disabled:opacity-50 transition-colors"
                      >
                        Finish exam
                      </button>
                      <button
                        type="button"
                        onClick={handleNextQuestion}
                        className="px-6 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
                      >
                        Next Question
                      </button>
                    </>
                  )}
                  {currentQuestionIndex >= questions.length - 1 && (
                    <button
                      type="button"
                      onClick={() => setShowFinishDialog(true)}
                      disabled={submitting || completed}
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
                  )}
                </div>
              </div>
            </div>
          </>
        )}
      </div>

      <FinishExamDialog
        open={showFinishDialog && !completed}
        totalQuestions={questions.length}
        unansweredCount={unansweredCount}
        submitting={submitting}
        onConfirm={() => void handleSubmitExam()}
        onCancel={() => setShowFinishDialog(false)}
      />

      {/* Locked Question Modal - guests are capped at question_limit */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" aria-hidden="true" onClick={() => setShowLoginModal(false)}></div>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="locked-question-title"
            onKeyDown={(e) => { if (e.key === 'Escape') setShowLoginModal(false); }}
            className="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full relative z-10 text-center"
          >
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Lock className="w-7 h-7 text-primary" />
            </div>
            <h3 id="locked-question-title" className="text-xl font-bold text-gray-800 mb-3">Login to get the rest of the questions!</h3>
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
              autoFocus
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
