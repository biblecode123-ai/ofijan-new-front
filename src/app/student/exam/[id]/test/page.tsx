"use client";

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Clock, FileText, AlertCircle, CheckCircle, Lock, ChevronLeft, ChevronRight, List, GraduationCap, X } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { trackExamComplete, trackExamStart } from '@shared/lib/analytics';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import { isAttemptLimitError, premiumUnavailableMessage } from '@shared/lib/accessRules';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';
import { useFullscreen } from '@shared/hooks/useFullscreen';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  clearExamAutosave,
  submitRejectionMessage,
  countUnanswered,
  loadExamAutosave,
  resolveExamDeadline,
  restoreAnswers,
} from '@shared/lib/examAutosave';
import { browserStorage, formatClock, useAutosaveWriter, useDeadlineCountdown, useServerAnswerSync, useQuestionActiveTimeTracking } from '@apps/exams/hooks/useExamSession';
import { toSyncAnswers } from '@shared/lib/answerSync';
import AnswerSyncStatus from '@apps/exams/components/AnswerSyncStatus';
import FinishExamDialog from '@apps/exams/components/FinishExamDialog';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import LazyMathText from '@apps/exams/components/LazyMathText';

const AUTOSAVE_MODE = 'test';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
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
  /** Server-side deadline — resume must count down from this, not reset. */
  expires_at?: string | null;
  end_time?: string;
  score?: number;
  status: 'started' | 'completed' | 'expired';
}

const TestMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  /** Epoch ms when time runs out; null = no time limit (or not started yet). */
  const [deadline, setDeadline] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  /** Sync guard: state updates are async, so a double click / timer + click
   *  could otherwise submit twice. */
  const submittingRef = useRef(false);
  /** Attempt submitted successfully — stops the timer and the autosave. */
  const [completed, setCompleted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  /** Local autosave restored (or found nothing) — writing may start. */
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [restoredCount, setRestoredCount] = useState(0);
  const [savedDeadline, setSavedDeadline] = useState<number | null>(null);
  const startedAtRef = useRef<number | null>(null);
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [error, setError] = useState<string | null>(null);
  const [premiumLocked, setPremiumLocked] = useState(false);
  /** Backend department gate (403 + error_code) — surfaced instead of a generic error. */
  const [denial, setDenial] = useState<string | null>(null);
  /** Daily free-attempt quota exhausted (403, no error_code) — a quota, not
   *  a premium/department problem. */
  const [dailyLimit, setDailyLimit] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    showing_questions?: number;
    has_limit?: boolean;
    /** Backend lock reason: 'guest' budget or 'premium' preview (question 11+). */
    lock?: 'guest' | 'premium' | null;
    requires_auth?: boolean;
    requires_upgrade?: boolean;
    /** Authoritative backend wording for the lock. */
    message?: string;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  // Department Premium eligibility — gates the daily-limit upgrade CTA.
  const { availability: premiumAvailability, ineligible: premiumIneligible } = usePremiumAvailability();

  const examContainerRef = useRef<HTMLDivElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const { isFullscreen, isSupported, requestFullscreen, exitFullscreen } = useFullscreen(examContainerRef);
  const [examStarted, setExamStarted] = useState(false);
  const [fullscreenDenied, setFullscreenDenied] = useState(false);

  useEffect(() => {
    const initializeExam = async () => {
      try {
        setLoading(true);
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
            setPremiumLocked(true);
            return;
          }
          // Surface the real failure (rate limit / offline / 5xx) instead of
          // a misleading "Exam not found".
          setError(String((examRes as any).error || 'This exam could not be loaded. It may have been removed.'));
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'test' }) as any;

        if (attemptRes && attemptRes.success === false) {
          const code = String(attemptRes.code || attemptRes.error?.code || '');
          if (isAttemptLimitError(attemptRes.error) || isAttemptLimitError(attemptRes.message)) {
            setDailyLimit(true);
            return;
          }
          if (code === 'DEPARTMENT_REQUIRED' || code === 'DEPARTMENT_MISMATCH') {
            setDenial(code);
            return;
          }
          if (code === 'INSUFFICIENT_ENTITLEMENT' || Number(attemptRes.status) === 403) {
            setPremiumLocked(true);
            return;
          }
          setError(attemptRes.message || 'Failed to start exam attempt');
          return;
        }

        if (attemptRes && attemptRes.attempt) {
          const resumed = attemptRes.attempt as ExamAttempt;
          // Load questions BEFORE arming attempt+timer: an expired resume
          // (remaining=0) auto-submits, which must not race an empty list.
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          if (questionsRes.data && questionsRes.data.length > 0) {
            setQuestions(questionsRes.data as Question[]);
            setLimitInfo((questionsRes as any)?.limit_info || null);
          } else {
            // 200 but no questions — say so plainly instead of a generic failure.
            setError('No questions were returned for this exam. Please try again in a moment.');
            return;
          }
          // The timer's deadline is resolved when the student starts: the
          // server's expires_at wins (resetting to the full duration handed
          // expired/late attempts a fresh timer), then the locally saved one.
          setAttempt(resumed);
        } else {
          setError('Failed to start exam attempt');
        }
      } catch (error) {
        // The backend's 403 carries the exact reason (department/entitlement);
        // a bare "Failed to initialize exam" told the student nothing.
        const code = String((error as any)?.code || '');
        if (isAttemptLimitError(error)) {
          // Daily quota — before the generic 403 branch, which would
          // mislabel it as a premium gate.
          setDailyLimit(true);
        } else if (code === 'DEPARTMENT_REQUIRED' || code === 'DEPARTMENT_MISMATCH') {
          setDenial(code);
        } else if (code === 'INSUFFICIENT_ENTITLEMENT' || (error as any)?.status === 403) {
          setPremiumLocked(true);
        } else {
          setError(String((error as any)?.message || 'Failed to initialize exam. Please try again.'));
        }
      } finally {
        setLoading(false);
      }
    };
    if (examId) initializeExam();
  }, [examId]);

  // Restore answers saved in this browser for THIS attempt (a refresh used
  // to wipe them while the server timer kept running). Runs once, after the
  // questions, the attempt and the signed-in user are known.
  useEffect(() => {
    if (autosaveReady || authLoading || !attempt || questions.length === 0) return;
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
      setSavedDeadline(saved.deadline);
    }
    setAutosaveReady(true);
  }, [autosaveReady, authLoading, attempt, questions, examId, userId]);

  useAutosaveWriter(
    autosaveReady && examStarted && !completed && !!attempt,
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
  // submits the LATEST answers (a stale closure used to submit an old set).
  const secondsLeft = useDeadlineCountdown(deadline, examStarted && !completed, () => {
    void handleSubmitExam();
  });

  /**
   * Enter Test Mode: request browser full-screen from the Start Test button
   * click (a genuine user gesture browsers require), then begin the exam.
   * If full-screen cannot be entered the exam still proceeds so students
   * are never blocked from answering or submitting.
   */
  const handleStartTest = async () => {
    setFullscreenDenied(false);
    if (isSupported) {
      const ok = await requestFullscreen();
      if (!ok) {
        setFullscreenDenied(true);
      }
    } else {
      setFullscreenDenied(true);
    }
    if (startedAtRef.current === null) startedAtRef.current = Date.now();
    // Duration 0/missing = no time limit: no countdown, no auto-submit.
    setDeadline(
      resolveExamDeadline({
        durationMinutes: exam?.duration,
        serverExpiresAt: attempt?.expires_at,
        savedDeadline,
        now: Date.now(),
      }),
    );
    trackExamStart(examId, exam?.name, 'test', attempt?.id);
    setExamStarted(true);
  };

  const handleAnswerSelect = (questionId: number, answer: string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) setCurrentQuestionIndex(prev => prev + 1);
  };

  const handlePreviousQuestion = () => {
    if (currentQuestionIndex > 0) setCurrentQuestionIndex(prev => prev - 1);
  };

  const elapsedSeconds = (): number => {
    if (deadline !== null && secondsLeft !== null && exam?.duration) {
      return Math.max(0, exam.duration * 60 - secondsLeft);
    }
    const startedMs = Date.parse(String(attempt?.start_time ?? ''));
    const from = Number.isFinite(startedMs) ? startedMs : startedAtRef.current;
    return from ? Math.max(0, Math.round((Date.now() - from) / 1000)) : 0;
  };

  const handleSubmitExam = async () => {
    if (!attempt || submittingRef.current || completed) return;
    // Never submit before the questions exist (that sent an empty set).
    if (questions.length === 0) return;
    submittingRef.current = true;
    try {
      setSubmitting(true);
      setSubmitError(null);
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
      const finishRes = await apiClient.student.finishExamAttempt(attempt.id, {
        answers: answerData,
        time_taken: elapsedSeconds(),
      });
      const rejection = submitRejectionMessage(finishRes);
      if (rejection) throw new Error(rejection);
      trackExamComplete(examId, undefined, questions.length, undefined, attempt.id);
      setCompleted(true);
      setShowFinishDialog(false);
      clearExamAutosave(browserStorage(), { examId, mode: AUTOSAVE_MODE, userId });
      setShowFeedback(true);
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

  const resultsHref = attempt ? `/exam/${attempt.id}/results` : '/student/exam';
  const activeQuestionForTiming = questions[currentQuestionIndex];
  useQuestionActiveTimeTracking({
    attemptId: attempt?.id,
    questionId: activeQuestionForTiming?.id,
    enabled: examStarted && !completed && !submitting && !!attempt,
  });

  if (loading) return <StudentLayout><div className="flex justify-center items-center min-h-96"><Loader /></div></StudentLayout>;
  if (denial) return (
    <StudentLayout>
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <GraduationCap className="mx-auto h-10 w-10 text-primary" />
        <h2 className="mt-3 text-xl font-bold text-gray-900">
          {denial === 'DEPARTMENT_MISMATCH' ? "Another department's exam" : 'Select your department'}
        </h2>
        <p className="mt-2 text-gray-600">
          {denial === 'DEPARTMENT_MISMATCH'
            ? 'This exam is for another department.'
            : 'Select your department to continue.'}
        </p>
        <Link
          href={denial === 'DEPARTMENT_REQUIRED' ? '/student/profile?focus=academic' : '/student/exam'}
          className="mt-6 inline-block px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition"
        >
          {denial === 'DEPARTMENT_REQUIRED' ? 'Choose Department' : 'Back to Exams'}
        </Link>
      </div>
    </StudentLayout>
  );
  if (dailyLimit) return (
    <StudentLayout>
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-xl font-bold text-gray-900">Daily practice limit reached</h2>
        <p className="mt-2 text-gray-600">
          You have used all your free exam attempts for today — they reset tomorrow. Go Premium for unlimited attempts.
        </p>
        <div className="mt-6 flex flex-col gap-3">
          {premiumIneligible ? (
            <p className="text-sm text-gray-600">
              {premiumAvailability?.message ||
                premiumUnavailableMessage(premiumAvailability?.min_questions)}
            </p>
          ) : (
            <Link href="/student/premium" className="px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition">
              Upgrade to Premium
            </Link>
          )}
          <Link href="/student/exam" className="inline-block px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-xl transition">
            Back to Exams
          </Link>
        </div>
      </div>
    </StudentLayout>
  );
  if (premiumLocked) return <PremiumExamGate examName={exam?.name} isStudent backHref="/student/exam" />;
  if (error) return (
    <StudentLayout>
      <div className="max-w-md mx-auto px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-3 text-xl font-bold text-gray-900">This exam could not be started</h2>
        <p className="mt-2 text-gray-600">{error}</p>
        <div className="mt-6 flex flex-col gap-3">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition"
          >
            Try Again
          </button>
          <Link href="/student/exam" className="inline-block px-6 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium rounded-xl transition">
            Back to Exams
          </Link>
        </div>
      </div>
    </StudentLayout>
  );
  if (!exam || !attempt) return <StudentLayout><div className="text-center py-12">Exam not available</div></StudentLayout>;

  const currentQuestion = questions[currentQuestionIndex];
  const realTotalQuestions = Number(limitInfo?.total_questions) > 0 ? Number(limitInfo?.total_questions) : questions.length;
  const guestQuestionLimit = Number(limitInfo?.question_limit) > 0 ? Number(limitInfo?.question_limit) : 10;
  const isGuestLimited = realTotalQuestions > questions.length;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;
  const answeredCount = questions.length - countUnanswered(questions.map((q) => q.id), answers);
  const unansweredCount = questions.length - answeredCount;
  const hasLimit = deadline !== null;

  const handleExitFullscreen = async () => {
    await exitFullscreen();
  };

  // ── Start Screen: request fullscreen before beginning the exam ──
  if (!examStarted) {
    return (
      <StudentLayout>
        <div className="flex flex-col bg-gray-50 flex-1 min-h-screen pt-16">
          <div className="flex-1 flex items-center justify-center px-4 py-12">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-3xl w-full">
              <h2 className="text-2xl font-bold text-center text-gray-900 mb-8">{exam.name}</h2>

              <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden mb-8">
                <div className="bg-gray-100 py-4 px-6 border-b border-gray-200 text-center font-semibold text-gray-700">
                  Number of Questions
                </div>
                <div className="py-8 text-center text-3xl font-bold text-gray-900">
                  {realTotalQuestions}
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg overflow-hidden mb-8">
                <div className="bg-gray-100 py-4 px-6 border-b border-gray-200 text-center font-semibold text-gray-700">
                  Duration
                </div>
                <div className="py-8 text-center text-3xl font-bold text-gray-900">
                  {exam.duration ? `${exam.duration} minutes` : 'No time limit'}
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
                <h3 className="font-semibold text-blue-900 mb-2 flex items-center gap-2">
                  <Clock className="w-4 h-4" />
                  Test Mode
                </h3>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• Timed exam — the timer starts when you begin</li>
                  <li>• You can navigate between questions using Previous/Next</li>
                  <li>• Review and change your answers before submitting</li>
                  <li>• Results are shown immediately after submission</li>
                </ul>
              </div>

              {restoredCount > 0 && (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-6 flex items-start gap-3" role="status">
                  <CheckCircle className="w-5 h-5 text-green-600 shrink-0 mt-0.5" />
                  <p className="text-sm text-green-800">
                    We restored {restoredCount} answer{restoredCount === 1 ? '' : 's'} saved on this device. Continue where you left off.
                  </p>
                </div>
              )}

              {fullscreenDenied && (
                <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-6 flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold text-amber-800 mb-1">Full-screen mode unavailable</p>
                    <p className="text-sm text-amber-700">
                      Your browser blocked the full-screen request (or it is unsupported). The exam will
                      proceed normally — to enter full-screen manually, press{' '}
                      <kbd className="px-1.5 py-0.5 bg-amber-100 rounded text-xs font-mono">F11</kbd>
                      {' '}or use your browser's full-screen option.
                    </p>
                  </div>
                </div>
              )}

              <div className="flex gap-3">
                <Link
                  href="/student/exam"
                  className="flex-1 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 font-bold rounded-lg transition text-center"
                >
                  Cancel
                </Link>
                <button
                  ref={startButtonRef}
                  onClick={handleStartTest}
                  className="flex-1 py-4 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition text-lg"
                >
                  {restoredCount > 0 ? 'Resume Test' : 'Start Test'}
                </button>
              </div>
            </div>
          </div>
        </div>
      </StudentLayout>
    );
  }

  const examBody = (
    <div className="max-w-7xl mx-auto px-4 py-6">
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h1 className="text-2xl font-bold">{exam.name}</h1>
                <p className="text-gray-600">Test Mode</p>
              </div>
              <div className="flex flex-wrap items-center justify-end gap-3">
                <div className="flex items-center gap-2" role="timer" aria-label="Time remaining">
                  <Clock className="w-5 h-5 text-gray-500" aria-hidden="true" />
                  <span className={`font-mono font-bold text-lg ${secondsLeft !== null && secondsLeft <= 300 ? 'text-red-600' : ''}`}>
                    {hasLimit && secondsLeft !== null ? formatClock(secondsLeft) : 'No time limit'}
                  </span>
                </div>
                <TimerAnnouncer secondsLeft={hasLimit ? secondsLeft : null} />
                <button
                  type="button"
                  onClick={() => setShowFinishDialog(true)}
                  disabled={submitting || completed}
                  className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white text-sm font-bold rounded-lg transition disabled:opacity-50"
                >
                  Finish exam
                </button>
                {isFullscreen && (
                  <button
                    onClick={handleExitFullscreen}
                    className="flex items-center gap-1 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-100 rounded-lg transition"
                    title="Exit full screen"
                  >
                    <X className="w-4 h-4" />
                    <span>Exit Full Screen</span>
                  </button>
                )}
              </div>
            </div>
            <div className="flex flex-wrap justify-between gap-2 text-sm text-gray-600">
                <span>Question {currentQuestionIndex + 1} of {questions.length} · {answeredCount} answered</span>
                <span>{Math.round(progress)}% Complete</span>
            </div>
            <AnswerSyncStatus status={syncStatus} className="mt-2" />
          </div>
        {submitError && !completed && (
          <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 flex flex-wrap items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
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
        {/* Backend access banner — the API capped this attempt's questions
            (Premium preview) and told us via limit_info; we only render it. */}
        {limitInfo?.has_limit && (
          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 mb-6 flex items-start gap-3">
            <Lock className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="flex-1 text-sm">
              <p className="font-semibold text-amber-800">
                Showing {limitInfo.showing_questions ?? questions.length} of {limitInfo.total_questions} questions
                {limitInfo.lock === 'premium' ? ' — the rest are locked.' : ''}
              </p>
              <p className="text-amber-700 mt-1">
                {limitInfo.message ||
                  (limitInfo.lock === 'premium'
                    ? 'Upgrade to Premium to access all questions.'
                    : 'Register or log in to access all questions.')}
              </p>
            </div>
            {limitInfo.lock === 'premium' && (
              premiumIneligible ? (
                <span className="text-xs text-amber-700 max-w-xs">
                  {premiumAvailability?.message || premiumUnavailableMessage(premiumAvailability?.min_questions)}
                </span>
              ) : (
                <Link href="/student/premium" className="shrink-0 px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg transition">
                  Upgrade
                </Link>
              )
            )}
            {limitInfo.lock === 'guest' && (
              <Link href="/login" className="shrink-0 px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg transition">
                Login
              </Link>
            )}
          </div>
        )}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <LazyMathText as="h3" id={`test-question-${currentQuestion?.id}`} className="text-lg font-semibold mb-4">{currentQuestion?.question}</LazyMathText>
          <div className="space-y-3" role="radiogroup" aria-labelledby={`test-question-${currentQuestion?.id}`}>
              {currentQuestion?.options?.map((option, index) => (
                <label key={index} className={`flex items-center p-4 rounded-lg border-2 cursor-pointer ${answers[currentQuestion.id] === option.toString() ? 'border-primary bg-primary/5' : 'border-gray-200'}`}>
                  <input
                    type="radio"
                    name={`question-${currentQuestion.id}`}
                    value={option.toString()}
                    checked={answers[currentQuestion.id] === option.toString()}
                    onChange={() => handleAnswerSelect(currentQuestion.id, option.toString())}
                    className="mr-3"
                  />
                  <LazyMathText>{option}</LazyMathText>
                </label>
              ))}
          </div>
        </div>
        <div className="flex justify-between items-center">
            <button onClick={handlePreviousQuestion} disabled={currentQuestionIndex === 0} className="px-6 py-3 border rounded-lg disabled:opacity-50">Previous</button>
            <button onClick={handleNextQuestion} disabled={currentQuestionIndex === questions.length - 1} className="px-6 py-3 bg-primary text-white rounded-lg disabled:opacity-50">
                Next
            </button>
        </div>
        {currentQuestionIndex === questions.length - 1 && (
          <div className="mt-6 text-center">
            <button onClick={() => setShowFinishDialog(true)} disabled={submitting || completed} className="px-8 py-3 bg-green-600 hover:bg-green-700 text-white font-bold rounded-lg transition disabled:opacity-50">
              {submitting ? 'Submitting...' : 'Submit Exam'}
            </button>
          </div>
        )}
        <FinishExamDialog
          open={showFinishDialog && !completed}
          totalQuestions={questions.length}
          unansweredCount={unansweredCount}
          submitting={submitting}
          onConfirm={() => void handleSubmitExam()}
          onCancel={() => setShowFinishDialog(false)}
        />
        {/* Results were promised on the start screen — send the student to
            this attempt's results page, not back to the exam list. */}
        {showFeedback && <ExamFeedbackModal examId={examId} examTitle={exam?.name} attemptId={attempt?.id} onClose={() => router.push(resultsHref)} onSubmitted={() => router.push(resultsHref)} />}
      </div>
    );

  // When the exam has started, render without StudentLayout (no navbar/footer
  // chrome) so the layout is suitable for full-screen focus. The fullscreen
  // container fills the viewport when in full-screen mode; otherwise it falls
  // back to the full viewport height so no site chrome leaks through.
  return (
    <div
      ref={examContainerRef}
      className={`relative ${isFullscreen ? 'h-dvh w-dvw overflow-y-auto' : 'min-h-screen'} bg-gray-50`}
    >
      {isFullscreen && (
        <style jsx global>{`
          html:fullscreen,
          body:fullscreen,
          :global(html.fullscreen) body {
            overflow: hidden;
          }
          :global(:root:fullscreen) {
            background: #f9fafb;
          }
        `}</style>
      )}
      {examBody}
    </div>
  );
};
export default TestMode;
