"use client";

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, CheckCircle, AlertCircle, Lock, GraduationCap } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { trackExamComplete, trackExamStart } from '@shared/lib/analytics';
import ExamQuestionCard from '@shared/components/ExamQuestionCard';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import MathText from '@shared/components/MathText';
import { parseCorrectAnswerIndex, optionText } from '@shared/lib/answerKey';
import { isAttemptLimitError, premiumUnavailableMessage } from '@shared/lib/accessRules';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';
import { queueStudentAnswer, removeQueuedStudentAnswer, type StudentAnswerPayload, type StudentAnswerQueue } from '@shared/lib/studentAnswerQueue';

// Premium Modal Component
const PremiumModal = ({ onClose }: { onClose: () => void }) => (
  <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm">
    <div className="bg-white bg-opacity-80 backdrop-filter backdrop-blur-lg rounded-xl p-8 shadow-lg max-w-md mx-4">
      <h2 className="text-2xl font-bold mb-4 text-gray-800">Upgrade to Premium</h2>
      <p className="text-gray-700 mb-6">
        Unlock advanced features, more practice questions, and personalized tutoring. Get a 7‑day free trial now!
      </p>
      <button
        onClick={onClose}
        className="w-full px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
      >
        Continue
      </button>
    </div>
  </div>
);

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  optionIds?: number[];
  correctIndex?: number;
  correct_answer?: string;
  explanation?: string;
  points: number;
  instructions?: { id: number; content: string; type?: string; order_index?: number }[];
  passage?: {
    id: number;
    title?: string | null;
    content: string;
    instructions?: { id: number; content: string; type?: string; order_index?: number }[];
  } | null;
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
  end_time?: string;
  score?: number;
  status: 'started' | 'completed' | 'expired';
}

type PendingStudyQueueRef = { current: StudentAnswerQueue };

function studyQueueKey(attemptId: number): string {
  return `ofijan:exam-study:pending:${attemptId}`;
}

function loadPendingStudyAnswers(attemptId: number): StudentAnswerQueue {
  try {
    const raw = window.localStorage.getItem(studyQueueKey(attemptId));
    const parsed = raw ? JSON.parse(raw) as StudentAnswerQueue : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function persistPendingStudyAnswers(attemptId: number, queue: StudentAnswerQueue): void {
  try {
    const key = studyQueueKey(attemptId);
    if (Object.keys(queue).length === 0) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(queue));
  } catch {
    // A browser storage restriction must not prevent the live request.
  }
}

function clearPendingStudyAnswers(ref: PendingStudyQueueRef, attemptId: number): void {
  ref.current = {};
  try { window.localStorage.removeItem(studyQueueKey(attemptId)); } catch { /* storage may be unavailable */ }
}

const StudyMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const questionElapsedMsRef = useRef<Record<number, number>>({});
  const questionTimerRef = useRef<{ examId: string; index: number | null; startedAt: number | null }>({
    examId: "",
    index: null,
    startedAt: null,
  });
  const elapsedSecondsForIndex = (index: number, at = Date.now()) => {
    const key = String(examId ?? "");
    const prior = questionElapsedMsRef.current[index] ?? 0;
    const active = questionTimerRef.current.examId === key
      && questionTimerRef.current.index === index
      && questionTimerRef.current.startedAt !== null
      ? Math.max(0, at - questionTimerRef.current.startedAt)
      : 0;
    return Math.floor((prior + active) / 1000);
  };

  useEffect(() => {
    const key = String(examId ?? "");
    if (questions.length === 0) {
      questionElapsedMsRef.current = {};
      questionTimerRef.current = { examId: key, index: null, startedAt: null };
      return;
    }
    const now = Date.now();
    const previous = questionTimerRef.current;
    if (previous.examId === key && previous.index !== null && previous.startedAt !== null) {
      questionElapsedMsRef.current[previous.index] =
        (questionElapsedMsRef.current[previous.index] ?? 0) + Math.max(0, now - previous.startedAt);
    } else {
      questionElapsedMsRef.current = {};
    }
    questionTimerRef.current = { examId: key, index: currentQuestionIndex, startedAt: now };
  }, [currentQuestionIndex, questions.length, examId]);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<Record<number, boolean>>({});
  const [answerFeedback, setAnswerFeedback] = useState<Record<number, {
    is_correct?: boolean | null;
    correct_answer?: string | null;
    explanation?: string | null;
    points_earned?: number;
    total_points?: number;
  }>>({});
  const [answerSubmitErrors, setAnswerSubmitErrors] = useState<Record<number, string>>({});
  const pendingStudyAnswersRef = useRef<StudentAnswerQueue>({});
  const activeStudyAttemptRef = useRef<number | null>(null);
  const flushingStudyAnswersRef = useRef(false);
  const [answerSubmitting, setAnswerSubmitting] = useState(false);
  const submitQueuedStudyAnswer = useCallback(async (payload: StudentAnswerPayload) => {
    if (activeStudyAttemptRef.current !== payload.attempt_id) return;
    const response = await apiClient.student.submitAnswer(payload as any);
    if (!response?.success) {
      throw new Error(response?.message || response?.error || 'Answer submission failed.');
    }
    const feedback = response.data?.feedback;
    setAnswerFeedback((previous) => ({ ...previous, [payload.question_id]: feedback || {} }));
    setSubmittedQuestions((previous) => ({ ...previous, [payload.question_id]: true }));
    setAnswerSubmitErrors((previous) => ({ ...previous, [payload.question_id]: '' }));
    const next = removeQueuedStudentAnswer(pendingStudyAnswersRef.current, payload);
    if (next !== pendingStudyAnswersRef.current) {
      pendingStudyAnswersRef.current = next;
      persistPendingStudyAnswers(payload.attempt_id, next);
    }
  }, []);

  const flushPendingStudyAnswers = useCallback(async () => {
    const attemptId = attempt?.id;
    if (!attemptId || typeof window === 'undefined' || !navigator.onLine || flushingStudyAnswersRef.current) return;
    flushingStudyAnswersRef.current = true;
    try {
      const snapshot = Object.values(pendingStudyAnswersRef.current);
      for (const payload of snapshot) {
        if (activeStudyAttemptRef.current !== attemptId) break;
        try {
          await submitQueuedStudyAnswer(payload);
        } catch {
          break;
        }
      }
    } finally {
      flushingStudyAnswersRef.current = false;
    }
  }, [attempt?.id, submitQueuedStudyAnswer]);

  useEffect(() => {
    const attemptId = attempt?.id ?? null;
    activeStudyAttemptRef.current = attemptId;
    if (!attemptId) {
      pendingStudyAnswersRef.current = {};
      return;
    }
    pendingStudyAnswersRef.current = loadPendingStudyAnswers(attemptId);
    const retryWhenOnline = () => { void flushPendingStudyAnswers(); };
    window.addEventListener('online', retryWhenOnline);
    if (navigator.onLine) void flushPendingStudyAnswers();
    return () => window.removeEventListener('online', retryWhenOnline);
  }, [attempt?.id, flushPendingStudyAnswers]);

  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [pendingComplete, setPendingComplete] = useState(false);
  const [expandedPassages, setExpandedPassages] = useState<{ [key: number]: boolean }>({});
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
  const [loading, setLoading] = useState(true);
  const [premiumLocked, setPremiumLocked] = useState(false);
  /** Backend department gate (403 + error_code) — surfaced instead of a redirect. */
  const [denial, setDenial] = useState<string | null>(null);
  /** Daily free-attempt quota exhausted (403, no error_code) — NOT a premium
   *  or department problem; mislabeling it sent students to the wrong fix. */
  const [dailyLimit, setDailyLimit] = useState(false);
  // Department Premium eligibility — gates the daily-limit upgrade CTA.
  const { availability: premiumAvailability, ineligible: premiumIneligible } = usePremiumAvailability();
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const initializeExam = async () => {


      try {
        setLoading(true);
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String((examRes as any).error))) {
            setPremiumLocked(true);
            return;
          }
          // Surface WHY instead of silently bouncing back to the list — the
          // silent redirect made every failed load look like "the exam isn't
          // there" and hid network/CORS/rate-limit failures.
          setError(String((examRes as any).error || 'This exam could not be loaded. It may have been removed.'));
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        const attemptRes: any = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'study' });
        if (attemptRes?.success === false) {
          const code = String(attemptRes.code || attemptRes.error?.code || '');
          if (isAttemptLimitError(attemptRes.error) || isAttemptLimitError(attemptRes.message)) {
            setDailyLimit(true);
          } else if (code === 'INSUFFICIENT_ENTITLEMENT' || Number(attemptRes.status) === 403) {
            setPremiumLocked(true);
          } else if (code === 'DEPARTMENT_REQUIRED' || code === 'DEPARTMENT_MISMATCH') {
            setDenial(code);
          } else {
            setError(attemptRes.message || 'Failed to start this exam');
          }
          return;
        }
        if (attemptRes?.attempt) {
          setAttempt(attemptRes.attempt as ExamAttempt);
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          const loaded = (Array.isArray(questionsRes.data) ? questionsRes.data : []) as Question[];
          // Student question delivery is keyless. Correctness and explanations
          // are supplied by the server only after each answer is submitted.
          const safeQuestions = loaded.map((q) => ({
            ...q,
            options: (Array.isArray(q.options) && q.options.length > 0
              ? q.options
              : q.type === 'true_false'
                ? ['true', 'false']
                : []
            ).map(optionText),
            correctIndex: -1,
            correct_answer: undefined,
            explanation: undefined,
          }));
          setQuestions(safeQuestions);
          if (safeQuestions.length > 0) {
            trackExamStart(examId, examData.name, 'study', attemptRes.attempt.id);
          }
          setLimitInfo((questionsRes as any)?.limit_info || null);
        }
      } catch (error) {
        const msg = (error as Error)?.message || '';
        const code = String((error as any)?.code || '');
        if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(msg) || code === 'INSUFFICIENT_ENTITLEMENT') {
          setPremiumLocked(true);
          return;
        }
        // Daily quota: 403 without an error_code but with limit/remaining —
        // must be checked BEFORE the generic 403 branch below, which would
        // mislabel it as a department mismatch.
        if (isAttemptLimitError(error)) {
          setDailyLimit(true);
          return;
        }
        // Department gate: explain WHY instead of bouncing silently.
        if (code === 'DEPARTMENT_REQUIRED' || code === 'DEPARTMENT_MISMATCH' || (error as any)?.status === 403) {
          setDenial(code || 'DEPARTMENT_MISMATCH');
          return;
        }
        // Everything else (429 rate limit, 5xx, offline/CORS) gets a visible,
        // retryable message — the old silent redirect to /student/exam
        // swallowed the real failure entirely.
        setError(msg || 'Could not load this exam. Please check your connection and try again.');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      initializeExam();
    }
  }, [examId, router]);

  const handleAnswerSelect = (questionId: number, answer: string) => {
    if (submittedQuestions[questionId]) return;
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handleSubmitAnswer = async () => {
    const questionId = currentQuestion.id;
    const answer = answers[questionId];

    if (!answer || answerSubmitting || submittedQuestions[questionId]) return;

    setAnswerSubmitting(true);
    setAnswerSubmitErrors(prev => ({ ...prev, [questionId]: '' }));

    try {
      const optIndex = currentQuestion.options
        ? currentQuestion.options.indexOf(answer)
        : -1;
      const selectedOptionId =
        optIndex >= 0 ? currentQuestion.optionIds?.[optIndex] : undefined;

      const payload: StudentAnswerPayload = {
        attempt_id: Number(attempt!.id),
        question_id: questionId,
        answer_text: answer,
        ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
        time_taken_seconds: elapsedSecondsForIndex(currentQuestionIndex),
      };
      const queued = queueStudentAnswer(pendingStudyAnswersRef.current, payload);
      pendingStudyAnswersRef.current = queued;
      persistPendingStudyAnswers(payload.attempt_id, queued);
      await submitQueuedStudyAnswer(payload);
    } catch (err: any) {
      setAnswerSubmitErrors(prev => ({
        ...prev,
        [questionId]: err?.message || 'Could not submit your answer. Please try again.',
      }));
    } finally {
      setAnswerSubmitting(false);
    }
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

  const handleCompleteStudy = async () => {
    if (!attempt || submitting) return;
    try {
      setSubmitting(true);
      const submitAt = Date.now();
      const answerTimes = questions.map((_, index) => elapsedSecondsForIndex(index, submitAt));
      const finishResult: any = await apiClient.student.finishExamAttempt(attempt.id, {
        answers: questions.map((q, index) => {
          const answer = answers[q.id];
          const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            question_id: q.id,
            answer_text: answer,
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
            time_taken_seconds: answerTimes[index],
          };
        }),
        time_taken: answerTimes.reduce((total, seconds) => total + seconds, 0)
      });
      if (finishResult?.success === false) throw new Error(finishResult.message || 'Could not complete this attempt.');
      clearPendingStudyAnswers(pendingStudyAnswersRef, attempt.id);
      trackExamComplete(examId, undefined, questions.length, undefined, attempt.id);
      setPendingComplete(true);
      setShowPremiumModal(true);
    } catch {
      setSubmitting(false);
    }
  };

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
  if (premiumLocked) return <PremiumExamGate examName={exam?.name} isStudent backHref="/student/exam" />;
  if (!exam || !attempt) return <StudentLayout><div className="text-center py-12">Exam not available</div></StudentLayout>;

  const currentQuestion = questions[currentQuestionIndex];
  const currentFeedback = currentQuestion
    ? answerFeedback[currentQuestion.id]
    : undefined;
  const realTotalQuestions = Number(limitInfo?.total_questions) > 0 ? Number(limitInfo?.total_questions) : questions.length;
  const guestQuestionLimit = Number(limitInfo?.question_limit) > 0 ? Number(limitInfo?.question_limit) : 10;
  const isGuestLimited = realTotalQuestions > questions.length;
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <>
      {showPremiumModal && <PremiumModal onClose={() => { setShowPremiumModal(false); if (pendingComplete) { setPendingComplete(false); router.push(`/student/exam/${examId}/results`); } }} />}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-[2px]" onClick={() => setShowLoginModal(false)}></div>
          <div className="bg-white rounded-xl shadow-2xl p-8 max-w-lg w-full relative z-10 text-center">
            <Lock className="w-10 h-10 text-primary mx-auto mb-4" />
            <h3 className="text-xl font-bold text-gray-800 mb-3">Login to get the rest of the questions!</h3>
            <p className="text-gray-600 mb-6">Create a free account to unlock all of them.</p>
            <div className="flex gap-4 justify-center">
              <Link href="/login" className="px-6 py-2 bg-primary text-white font-bold rounded-lg transition hover:bg-primary/90">Login</Link>
              <Link href="/register" className="px-6 py-2 bg-gray-100 text-gray-700 font-bold rounded-lg transition hover:bg-gray-200">Register</Link>
            </div>
          </div>
        </div>
      )}
      <StudentLayout>
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
            <h1 className="text-2xl font-bold text-gray-900">{exam.name}</h1>
            <p className="text-gray-600">Study Mode</p>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-4">
              <div className="bg-green-500 h-2 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
            </div>
            <div className="flex justify-between mt-2 text-sm text-gray-600">
              <span>Question {currentQuestionIndex + 1} of {realTotalQuestions}</span>
            </div>
          </div>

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
            </div>
          )}

          {currentQuestion && (
            <ExamQuestionCard
              question={currentQuestion as any}
              answers={answers}
              onAnswerSelect={handleAnswerSelect}
              isStudyMode={true}
              feedback={currentFeedback ? {
                correct: currentFeedback.is_correct ?? undefined,
                correct_answer: currentFeedback.correct_answer ?? undefined,
                explanation: currentFeedback.explanation ?? undefined,
              } : undefined}
            />
          )}
          {answerSubmitErrors[currentQuestion?.id] && (
            <div role="alert" className="mt-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
              {answerSubmitErrors[currentQuestion?.id]}
            </div>
          )}

          {submittedQuestions[currentQuestion.id] && (
            <div className={`rounded-xl border p-6 mb-6 ${
              currentFeedback?.is_correct === true
                ? 'border-green-200 bg-green-50'
                : currentFeedback?.is_correct === false
                  ? 'border-red-200 bg-red-50'
                  : 'border-blue-200 bg-blue-50'
            }`}>
              <div className="flex items-center gap-2 mb-3">
                {currentFeedback?.is_correct === true ? (
                  <>
                    <CheckCircle className="w-6 h-6 text-green-600" />
                    <h3 className="text-lg font-bold text-green-800">Correct answer!</h3>
                  </>
                ) : currentFeedback?.is_correct === false ? (
                  <>
                    <AlertCircle className="w-6 h-6 text-red-600" />
                    <h3 className="text-lg font-bold text-red-800">Incorrect answer</h3>
                  </>
                ) : (
                  <>
                    <AlertCircle className="w-6 h-6 text-blue-600" />
                    <h3 className="text-lg font-bold text-blue-800">Answer submitted</h3>
                  </>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <p className="font-semibold text-gray-800">Correct answer</p>
                  <p className="mt-1 text-gray-700">
                    {currentFeedback?.correct_answer || 'Correct answer not provided.'}
                  </p>
                </div>

                <div>
                  <p className="font-semibold text-gray-800">Explanation</p>
                  <p className="mt-1 whitespace-pre-wrap text-gray-700">
                    {currentFeedback?.explanation?.trim() || 'No explanation available.'}
                  </p>
                </div>

                {typeof currentFeedback?.points_earned === 'number' && (
                  <p className="text-sm font-medium text-gray-700">
                    Points: {currentFeedback.points_earned}
                    {typeof currentFeedback.total_points === 'number'
                      ? ` / ${currentFeedback.total_points}`
                      : ''}
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Navigator wraps inside a scrollable box so it can never push the
              Submit/Next buttons off-screen on a phone. */}
          <div className="space-y-4">
            <nav aria-label="Question navigator" className="max-h-40 overflow-y-auto rounded-xl border border-gray-200 bg-white p-3">
              <div className="grid grid-cols-[repeat(auto-fill,minmax(2.5rem,1fr))] gap-2">
                {Array.from({ length: realTotalQuestions }, (_, index) => {
                    // Anything beyond what the backend served is locked — the
                    // palette mirrors the API's cap instead of pretending the
                    // questions are reachable.
                    const isLocked = index >= questions.length;
                    return (
                      <button
                        key={index}
                        onClick={() => {
                          if (isLocked) {
                            if (limitInfo?.lock === 'premium') setShowPremiumModal(true);
                            else setShowLoginModal(true);
                            return;
                          }
                          setCurrentQuestionIndex(index);
                        }}
                        title={isLocked ? 'Locked — upgrade or log in to unlock' : undefined}
                        type="button"
                        aria-label={`Question ${index + 1}${isLocked ? ', locked' : ''}`}
                        aria-current={index === currentQuestionIndex ? 'step' : undefined}
                        className={`h-10 rounded-lg text-sm ${index === currentQuestionIndex ? 'bg-primary text-white' : isLocked ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-gray-100'}`}
                      >{index + 1}{isLocked && <Lock className="w-3 h-3 inline ml-0.5" aria-hidden="true" />}</button>
                    );
                })}
              </div>
            </nav>
            <div className="flex flex-wrap justify-between gap-3">
            <button onClick={handlePreviousQuestion} disabled={currentQuestionIndex === 0} className="px-6 py-3 border rounded-lg disabled:opacity-50">Previous</button>
            {!submittedQuestions[currentQuestion.id] ? (
              <button
                onClick={handleSubmitAnswer}
                disabled={!answers[currentQuestion.id] || answerSubmitting}
                className="px-6 py-3 bg-blue-600 text-white rounded-lg disabled:opacity-50"
              >
                {answerSubmitting ? 'Submitting...' : 'Submit'}
              </button>
            ) : currentQuestionIndex === questions.length - 1 ? (
              <button onClick={handleCompleteStudy} className="px-6 py-3 bg-green-600 text-white rounded-lg">Complete</button>
            ) : (
              <button onClick={handleNextQuestion} className="px-6 py-3 bg-primary text-white rounded-lg">Next</button>
            )}
            </div>
          </div>
        </div>
      </StudentLayout>
    </>
  );
};

export default StudyMode;
