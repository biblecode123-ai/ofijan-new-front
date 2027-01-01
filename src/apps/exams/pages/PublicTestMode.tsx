"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import type { ReactNode } from 'react';
import { toast } from 'sonner';
import Link from 'next/link';
import { Clock, CheckCircle, XCircle, Flag, AlertCircle, BookOpen, X, AlertTriangle, Crown, Lock, Gauge, ArrowLeft, GraduationCap } from 'lucide-react';
import { useRouter, usePathname, useParams, useSearchParams } from 'next/navigation';
import { apiClient, aiAPI } from '@shared/lib/apiClient';
import { trackExamComplete, trackExamStart } from '@shared/lib/analytics';
import { useAuth } from '@shared/contexts/AuthContext';
import PremiumUpgradeModal from '@/shared/components/premium/PremiumUpgradeModal';
import ProtectedContent from '@shared/components/ProtectedContent';
import MathText from '@shared/components/MathText';
import RichMathContent from '@shared/components/RichMathContent';
import { resolveQuestionMediaUrl } from '@shared/lib/questionContent';
import { QuizChart } from '@shared/components/quiz/QuizChart';
import { QuizTable } from '@shared/components/quiz/QuizTable';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import QuestionDiscussion from '@shared/components/QuestionDiscussion';
import { parseCorrectAnswerIndex, extractQuestionsArray } from '@shared/lib/answerKey';
import { ACCESS_MESSAGES, premiumUnavailableMessage, type AccessDenial } from '@shared/lib/accessRules';
import { usePremiumAvailability } from '@shared/hooks/usePremiumAvailability';
import DepartmentRestrictionCard from '@shared/components/DepartmentRestrictionCard';
import {
  clearExamAutosave,
  submitRejectionMessage,
  countUnanswered,
  hasTimeLimit,
  loadExamAutosave,
  restoreAnswers,
  secondsUntil,
} from '@shared/lib/examAutosave';
import { browserStorage, useAutosaveWriter } from '@apps/exams/hooks/useExamSession';
import FinishExamDialog from '@apps/exams/components/FinishExamDialog';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import { normalizeExamDurationMinutes } from '@shared/lib/examDuration';
import { withReturnParam } from '@shared/lib/authRedirect';
import { applyPremiumPreview, type LimitInfo } from '@shared/lib/premiumPreview';

interface PublicTestModeProps {
  examId?: string;
  /** Shown until the exam and the student's account have loaded. */
  loading?: ReactNode;
  /** Public exam metadata already fetched and cached by the server page. */
  initialExam?: { id: string; title: string; departmentId: string | null; departmentName: string | null; durationMinutes: number | null; isPremium: boolean; hasPassword: boolean };
}

/** Read attempt IDs from Laravel/API proxy response envelopes without
 *  ever reusing a different exam or mode's window-global attempt. */
function extractAttemptId(value: any, depth = 0): number | null {
  if (!value || typeof value !== 'object' || depth > 6 || value.success === false || value.error_code) return null;
  if (value.active_mode && String(value.active_mode).toLowerCase().replace(/[ -]/g, '_') !== 'study') return null;
  for (const key of ['attempt', 'existing_attempt']) {
    const candidate = value[key];
    const candidateMode = candidate?.exam_mode?.name ?? candidate?.mode;
    if (candidateMode && String(candidateMode).toLowerCase().replace(/[ -]/g, '_') !== 'study') continue;
    const id = Number(candidate?.id ?? candidate?.attempt_id ?? 0);
    if (id > 0) return id;
  }
  const directId = Number(value.attempt_id ?? 0);
  if (directId > 0) return directId;
  for (const key of ['data', 'result']) {
    const nested = extractAttemptId(value[key], depth + 1);
    if (nested) return nested;
  }
  return null;
}

/** Remounts when ?mode= changes, so "Study" from the start card gets a clean
 *  session instead of inheriting the timed test's timer and answers. */
export default function PublicTestMode(props: PublicTestModeProps) {
  const mode = useSearchParams()?.get?.('mode') || '';
  return <PublicTestSession key={`${mode}:${props.examId ?? ''}`} {...props} />;
}

function PublicTestSession({ examId = "", loading, initialExam }: PublicTestModeProps) {
  const propExamId = examId;
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const mode = searchParams?.get?.('mode') || '';
  const isStudyMode = mode === 'study';

  const { user, isLoading: authLoading } = useAuth();

  const isStudent = pathname.startsWith("/student") || user?.role === 'student';
  const basePath = isStudent ? "/student/exam" : "/exams";
  
  const [exam, setExam] = useState<any>(() => initialExam ? {
    id: Number(initialExam.id),
    name: initialExam.title,
    exam_title: initialExam.title,
    duration: initialExam.durationMinutes ?? undefined,
    total_time: initialExam.durationMinutes ?? undefined,
    departmentId: initialExam.departmentId,
    department_name: initialExam.departmentName,
    isPremium: initialExam.isPremium,
    is_premium: initialExam.isPremium,
    audience: initialExam.isPremium ? "premium" : "public",
    has_password: initialExam.hasPassword,
  } : null);
  /** Exactly what the API sent; render from `questions` below, which is capped. */
  const [loadedQuestions, setQuestions] = useState<any[]>([]);
  const [generalInstructions, setGeneralInstructions] = useState<string | null>(null);
  const [examSections, setExamSections] = useState<any[]>([]);
  const [questionGroups, setQuestionGroups] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [examMissing, setExamMissing] = useState(false);
  const [authRequired, setAuthRequired] = useState(false);
  /** Backend department gate (403 + error_code) — never a generic empty state. */
  const [accessDenial, setAccessDenial] = useState<AccessDenial | null>(null);

  const params = useParams() as any;
  const routerExamId = params?.id || params?.examId;
  const resolvedExamId = routerExamId || propExamId;



  // Restriction check
  useEffect(() => {
    if (exam && isStudent && user?.department_id && exam.departmentId && String(exam.departmentId) !== String(user.department_id)) {
      setAccessDenial('DEPARTMENT_ACCESS_DENIED');
    }
  }, [exam, isStudent, user?.department_id]);

  // Department Premium eligibility — gates every upgrade CTA on this screen
  // so an ineligible department never sees a live "Upgrade to Premium" button.
  const { availability: premiumAvailability, ineligible: premiumIneligible } = usePremiumAvailability();
  /** 403 INSUFFICIENT_ENTITLEMENT straight from the questions endpoint. */
  const [entitlementDenied, setEntitlementDenied] = useState(false);
  /** Any other questions-fetch failure — shown instead of a misleading empty state. */
  const [questionsError, setQuestionsError] = useState<string | null>(null);
  /** Exam-detail fetch failure (5xx / network / rate limit). Without this, a
   *  failed detail fetch left `exam` null and the empty state claimed "No
   *  questions available for this exam yet." even when questions HAD loaded. */
  const [examError, setExamError] = useState<string | null>(null);
  const [limitExceeded, setLimitExceeded] = useState(false);
  const [apiLimitInfo, setLimitInfo] = useState<LimitInfo | null>(null);

  const isPremiumUser = user?.is_premium === true || user?.is_tutorial === true;
  /** Premium exam without Premium: open the free questions, lock the rest. */
  const isPreview = (exam?.audience === 'premium' || exam?.is_premium === true) && !isPremiumUser;
  const { questions, limitInfo } = useMemo(
    () => applyPremiumPreview({
      questions: loadedQuestions,
      limitInfo: apiLimitInfo,
      isPremiumExam: isPreview,
      hasPremium: isPremiumUser,
      examQuestionCount: exam?.questions_count ?? exam?.totalQuestions,
    }),
    [loadedQuestions, apiLimitInfo, isPreview, isPremiumUser, exam?.questions_count, exam?.totalQuestions],
  );
  const [showFeedback, setShowFeedback] = useState(false);

  const [examState, setExamState] = useState<'details' | 'testing' | 'results'>(
    mode === 'test' || mode === 'study' || mode === 'game'
      ? 'testing'
      : 'details'
  );
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const questionTimeSecondsRef = useRef<Record<number, number>>({});
  const activeQuestionTimerRef = useRef<{ questionId: number; startedAt: number | null } | null>(null);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  const [matchingAnswers, setMatchingAnswers] = useState<Record<number, Record<number, string>>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<{ [key: number]: boolean }>({});
  /** The answer each submission verdict was issued for — lets students change
   *  their mind mid-way: editing afterwards marks the question dirty (stale
   *  verdict hidden) and re-submitting re-checks the new choice. */
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [showLoginModal, setShowLoginModal] = useState(false);
  /** Backend said GUEST_LIMIT_REACHED (403) — the free 10-question budget is spent. */
  const [guestLimitReached, setGuestLimitReached] = useState(false);
  const [questionStats, setQuestionStats] = useState<any>(null);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [premiumPlans, setPremiumPlans] = useState<any[]>([]);
  const [premiumAccounts, setPremiumAccounts] = useState<any[]>([]);
  const [premiumLoading, setPremiumLoading] = useState(false);
  const [showAdModal, setShowAdModal] = useState(false);
  /** Server-side grading state: the questions payload NEVER carries answer
   *  keys, so study verdicts come from the per-answer endpoint and final
   *  results from the attempt-result endpoint (null = not available). */
  const [studyFeedback, setStudyFeedback] = useState<{ [key: number]: { correct: boolean | null; correctIndex: number; correct_answer?: string; explanation?: string } }>({});
  const [serverResult, setServerResult] = useState<any>(null);
  const [isSubmittingResult, setIsSubmittingResult] = useState(false);
  /** Sync double-submit guard (state updates are async). */
  const submittingRef = useRef(false);
  const attemptIdRef = useRef<number | null>(null);
  const [submittingAnswer, setSubmittingAnswer] = useState(false);
  // Event guards prevent duplicate GA4 conversions across rerenders and retries.
  const examStartTrackedRef = useRef(false);
  const examCompleteTrackedRef = useRef(false);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  /** The exam has a real time limit. Duration 0/missing = untimed: the old
   *  check auto-submitted instantly because timeLeft stayed at 0. */
  const [timeLimited, setTimeLimited] = useState(false);
  /** Epoch ms when the timed attempt runs out (saved with the autosave). */
  const [deadlineAt, setDeadlineAt] = useState<number | null>(null);
  /** Local autosave restored (or nothing to restore) — writing may start. */
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [restoredCount, setRestoredCount] = useState(0);

  // Measure time while a question is visible. Hidden tabs pause the timer;
  // revisiting a question accumulates its displayed time across visits.
  const accumulateQuestionTimer = useCallback((timer: { questionId: number; startedAt: number | null }) => {
    if (timer.startedAt === null) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000));
    if (elapsed > 0) {
      questionTimeSecondsRef.current[timer.questionId] =
        (questionTimeSecondsRef.current[timer.questionId] || 0) + elapsed;
    }
    timer.startedAt = null;
  }, []);

  useEffect(() => {
    const question = questions[currentQuestionIndex];
    if (examState !== 'testing' || !question?.id) {
      activeQuestionTimerRef.current = null;
      return;
    }

    const timer = {
      questionId: Number(question.id),
      startedAt: typeof document !== 'undefined' && document.visibilityState === 'hidden' ? null : Date.now(),
    };
    activeQuestionTimerRef.current = timer;

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'hidden') {
        accumulateQuestionTimer(timer);
      } else if (activeQuestionTimerRef.current === timer && timer.startedAt === null) {
        timer.startedAt = Date.now();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      accumulateQuestionTimer(timer);
      if (activeQuestionTimerRef.current === timer) activeQuestionTimerRef.current = null;
    };
  }, [currentQuestionIndex, examState, questions, accumulateQuestionTimer]);

  const snapshotQuestionTimes = () => {
    const totals = { ...questionTimeSecondsRef.current };
    const active = activeQuestionTimerRef.current;
    if (active?.startedAt !== null && active?.startedAt !== undefined) {
      const elapsed = Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000));
      totals[active.questionId] = (totals[active.questionId] || 0) + elapsed;
    }
    return totals;
  };

  const QUESTION_LIMIT = 10;
  const LOGGED_IN_QUESTION_LIMIT = 100;

  // Fetch question stats when question changes (only for authenticated users)
  useEffect(() => {
    setQuestionStats(null);
    // Supporting statistics should not compete with the initial question load.
    // Fetch them only after the student reveals feedback for an answer.
    if (isStudent && showFeedback && questions[currentQuestionIndex]) {
      const q = questions[currentQuestionIndex];
      apiClient.student.getQuestionStats(q.id)
        .then(setQuestionStats)
        .catch(() => setQuestionStats(null));
    }
  }, [currentQuestionIndex, isStudent, questions, showFeedback]);

  useEffect(() => {
    const fetchExamData = async () => {
      if (!resolvedExamId) return;
      try {
        setIsLoading(true);
        setExamMissing(false);
        setAccessDenial(null);
        setEntitlementDenied(false);
        setGuestLimitReached(false);
        setLimitExceeded(false);
        setQuestionsError(null);
        setExamError(null);

        // /exam/[id] already fetched public metadata on the server. Reuse it
        // instead of repeating the exam-detail and Premium-status requests.
        const initialExamData = initialExam ? {
          id: Number(initialExam.id),
          name: initialExam.title,
          exam_title: initialExam.title,
          duration: initialExam.durationMinutes ?? undefined,
          total_time: initialExam.durationMinutes ?? undefined,
          departmentId: initialExam.departmentId,
          department_name: initialExam.departmentName,
          is_premium: initialExam.isPremium,
          audience: initialExam.isPremium ? "premium" : "public",
          has_password: initialExam.hasPassword,
        } : null;
        const examPromise = initialExamData
          ? Promise.resolve(initialExamData)
          : apiClient.exam.getById(resolvedExamId);
        const premiumPromise = initialExamData
          ? Promise.resolve({ data: initialExamData })
          : apiClient.student.getExam(resolvedExamId);

        // Study mode reveals answers only while an active study attempt
        // exists, so the question payload must still wait for this attempt.
        if (isStudyMode && isStudent && resolvedExamId) {
          const existingAttempt = Number(attemptIdRef.current || 0);
          if (!existingAttempt) {
            try {
              const attemptRes: any = await apiClient.student.startExamAttempt(resolvedExamId, {
                exam_id: Number(resolvedExamId),
                mode: 'study',
              });
              const attemptId = attemptRes?.attempt?.id ?? attemptRes?.data?.attempt?.id;
              if (attemptId) (window as any)._currentAttemptId = Number(attemptId);
            } catch (error: any) {
              // Never silently continue when Study mode could not obtain an
              // authorized attempt: answer submission and server-side feedback
              // depend on this attempt. The API message distinguishes a real
              // active Test attempt from a transient start failure.
              const message = error?.message || 'Could not start your Study attempt. Please refresh and try again.';
              toast.error(message, { duration: 7000 });
            }
          }
        }

        const questionsPromise = apiClient.exam.getQuestions(
          resolvedExamId,
          isStudyMode ? 'study' : undefined,
        );
        const [examRes, questionsRes, premiumRes] = await Promise.allSettled([
          examPromise,
          questionsPromise,
          // Full exam payload — unlike the public detail endpoint, /exams/{id}
          // includes is_premium, so we can lock premium exams for non-premium users.
          premiumPromise,
        ]);

        if (examRes.status === 'rejected' && (examRes.reason as any)?.status === 404) {
          setExamMissing(true);
        }
        if (examRes.status === 'rejected') {
          // The public detail endpoint is entitlement-gated for premium
          // audiences — surface that instead of an empty "no questions" state.
          const examErr = (examRes as PromiseRejectedResult).reason as any;
          if (examErr?.code === 'INSUFFICIENT_ENTITLEMENT' || examErr?.status === 403) {
            setEntitlementDenied(true);
          } else if (examErr?.status === 401) {
            setAuthRequired(true);
          } else {
            // 429 / 5xx / network — the old silent fall-through made the empty
            // state blame the question bank instead of the failed request.
            setExamError(String(examErr?.message || 'Could not load this exam right now. Please try again.'));
          }
        }
        if (examRes.status === 'fulfilled') {
          const examData = (examRes.value as any)?.exam || (examRes.value as any)?.data || examRes.value;
          const premiumData = premiumRes.status === 'fulfilled' ? (premiumRes.value as any)?.data : null;
          const premium = Boolean(premiumData?.isPremium ?? examData?.is_premium);
          const audience = premiumData?.audience ?? examData?.audience ?? 'public';
          // API records have historically mixed minutes and seconds. Normalize
          // implausibly large minute values (for example, 7,200 seconds) before
          // initializing the countdown and storing the exam used for submission.
          const durationMinutes = normalizeExamDurationMinutes(examData?.duration ?? examData?.total_time);
          setExam(examData ? {
            ...examData,
            ...(durationMinutes != null
              ? { duration: durationMinutes, total_time: durationMinutes }
              : {}),
            isPremium: premium,
            is_premium: premium,
            audience,
          } : examData);
          if (!isStudyMode && hasTimeLimit(durationMinutes)) {
            setTimeLeft(Number(durationMinutes) * 60);
            setDeadlineAt(Date.now() + Number(durationMinutes) * 60_000);
            setTimeLimited(true);
          } else if (isStudyMode) {
            setTimeLeft(9999);
          }
        }

        if (questionsRes.status === 'fulfilled') {
          const qValue = questionsRes.value as any;
          // Carry the guest preview limit through every possible envelope shape.
          setLimitInfo(qValue?.limit_info || qValue?.data?.limit_info || null);
          setGeneralInstructions(qValue?.general_instructions || qValue?.data?.general_instructions || null);
          setExamSections(qValue?.sections || qValue?.data?.sections || []);
          setQuestionGroups(qValue?.question_groups || qValue?.data?.question_groups || []);
          // Use the shared helper to safely unwrap questions from any backend
          // response shape (public mirror, unversioned, v1 authenticated, etc.).
          const questionsData = extractQuestionsArray(qValue);

          if (Array.isArray(questionsData) && questionsData.length > 0) {
            const mappedQuestions = questionsData.map((qItem: any, index: number) => {
              // `question` is a nested record on some routes and the plain text on others.
              const q = qItem.question && typeof qItem.question === 'object' ? qItem.question : qItem;
              const rawOptions = q.options || qItem.options || [];
              const normalizedOptions = Array.isArray(rawOptions)
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : ['Option A', 'Option B', 'Option C', 'Option D'];

              // Study mode with an active study attempt receives the answer
              // key and explanation. Test mode stays keyless so the public
              // runner never shows or scores with a key before submission.
              const rawInstructions = q.merged_instructions || q.instructions || qItem.merged_instructions || qItem.instructions || [];
              const normalizedInstructions = Array.isArray(rawInstructions)
                ? rawInstructions.map((item: any) => typeof item === "string" ? item : String(item?.content || item?.instruction || "")).filter(Boolean).join("\n")
                : typeof rawInstructions === "string" ? rawInstructions : "";

              return {
                id: q.id || qItem.id || index,
                question: typeof q.question_text === 'string' ? q.question_text : (typeof q.question === 'string' ? q.question : 'No question text provided'),
                question_type: q.question_type || q.type || qItem.question_type || 'multiple_choice',
                question_image: q.question_image || q.image_url || qItem.question_image || null,
                question_image_url: q.question_image_url || q.image_url || qItem.question_image_url || null,
                images: Array.isArray(q.images) ? q.images : (Array.isArray(qItem.images) ? qItem.images : []),
                passage: q.passage || qItem.passage || null,
                instructions: normalizedInstructions,
                merged_instructions: q.merged_instructions || qItem.merged_instructions || [],
                visualization_type: q.visualization_type || null,
                visualization_data: q.visualization_data || qItem.visualization_data || null,
                options: normalizedOptions,
                optionImages: Array.isArray(rawOptions) ? rawOptions.map((option: any) =>
                  typeof option === "object" ? (option.option_image || option.image_url || null) : null
                ) : [],
                // Real option ids aligned by index — submission must never
                // send an array index where the backend expects an option id.
                optionIds: Array.isArray(rawOptions) && rawOptions.every((opt: any) => opt && typeof opt === 'object' && Number.isFinite(Number(opt.id)))
                  ? rawOptions.map((opt: any) => Number(opt.id))
                  : undefined,
                // -1 = answer key unknown (test mode / no study attempt).
                correctAnswer: -1,
                multiple_correct: false,
                explanation: '',
                points: Number(q.points || qItem.points || 1),
                topic: q.topic || qItem.question?.topic || null,
                topic_name: q.topic?.topic_name || qItem.question?.topic?.topic_name || null,
                media: q.media || qItem.media || null,
                matching_data: q.matching_data || qItem.matching_data || null,
                group: q.group || qItem.group || null
              };
            });

            setQuestions(mappedQuestions);
            // The exam record can be Premium-only while its free questions are
            // served: show the preview instead of the upgrade screen.
            if (examRes.status === 'rejected' && Number((examRes.reason as any)?.status) === 403) {
              const record = premiumRes.status === 'fulfilled' ? (premiumRes.value as any)?.data : null;
              setExam({
                ...record,
                id: Number(resolvedExamId),
                name: record?.name || qValue?.exam_title || qValue?.data?.exam_title || 'Premium exam',
                audience: 'premium',
                isPremium: true,
                is_premium: true,
              });
              setEntitlementDenied(false);
            }
          }

          if (qValue?.error) {
            const errorStr = String(qValue.error).toLowerCase();
            if (errorStr.includes('unauthenticated')) {
              setAuthRequired(true);
            } else if (errorStr.includes('limit') || errorStr.includes('403') || errorStr.includes('payment') || errorStr.includes('forbidden')) {
              setLimitExceeded(true);
            }
          }
        } else if (questionsRes.status === 'rejected') {
          // The questions endpoint is the authoritative access check (auth +
          // department + entitlement middleware). Its 403 used to be swallowed
          // by Promise.allSettled, so a wrong-department student saw the bare
          // "No questions available for this exam yet." instead of the reason.
          const err = (questionsRes as PromiseRejectedResult).reason as any;
          const code = String(err?.code || '');
          const status = Number(err?.status || 0);
          if (code === 'DEPARTMENT_REQUIRED') {
            setAccessDenial('DEPARTMENT_REQUIRED');
          } else if (code === 'DEPARTMENT_MISMATCH') {
            setAccessDenial('WRONG_DEPARTMENT');
          } else if (code === 'INSUFFICIENT_ENTITLEMENT') {
            setEntitlementDenied(true);
          } else if (status === 401) {
            setAuthRequired(true);
          } else if (code === 'GUEST_LIMIT_REACHED') {
            // The free 10-question budget is spent — Login/Register required,
            // NOT a daily limit and not a Premium gate.
            setGuestLimitReached(true);
          } else if (status === 404) {
            setExamMissing(true);
          } else if (status === 403) {
            setLimitExceeded(true);
          } else if (status === 429) {
            setQuestionsError('The server is busy right now. Please wait a moment and try again.');
          } else {
            // 5xx, offline, etc.
            setQuestionsError(String(err?.message || 'Could not load the questions for this exam. Please try again.'));
          }
        }
      } catch (error: any) {
        // Unexpected outer error — surface something rather than blank screen.
        const msg = String((error as any)?.message || '');
        if (msg) setQuestionsError(msg);

      } finally {
        setIsLoading(false);
      }
    };
    fetchExamData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resolvedExamId]);

  const isPremiumExam = !!(exam && (exam.audience === 'premium' || exam.audience === 'tutorial' || exam.isPremium === true || exam.is_premium === true));
  
  const isGuestLimited = (limitInfo?.has_limit === true) || limitExceeded;
  /** The API capped this Premium exam at its free preview . */
  const premiumPreviewLimited = limitInfo?.lock === 'premium';
  const realTotalQuestions =
    Number(limitInfo?.total_questions) > 0
      ? Number(limitInfo?.total_questions)
      : questions.length;
  // The served-question cap comes from the backend (limit_info) for BOTH
  // guests and signed-in students — a non-Premium student on a Premium exam
  // is capped at 10 by the API, so their palette must lock at the same place.
  const guestQuestionLimit = isGuestLimited
    ? Number(limitInfo?.question_limit) > 0
      ? Number(limitInfo?.question_limit)
      : QUESTION_LIMIT
    : isStudent
      ? Math.max(realTotalQuestions, LOGGED_IN_QUESTION_LIMIT)
      : realTotalQuestions;

  const premiumHref = isStudent ? '/student/premium' : '/pricing';

  const navigateToQuestion = (targetIndex: number) => {
    if (isGuestLimited && targetIndex >= guestQuestionLimit) {
      setShowLoginModal(true);
      return;
    }
    if (targetIndex < 0 || targetIndex >= questions.length) return;
    setCurrentQuestionIndex(targetIndex);
    // Reveal feedback only for questions the student has already submitted.
    if (isStudyMode) setShowFeedback(Boolean(submittedQuestions[targetIndex]));
  };

  /** The exam screen (and handleSubmit) is actually rendered — mirrors the
   *  early returns below, so the timer can never fire into a gate screen. */
  const examRunnable =
    !isLoading &&
    !!exam &&
    questions.length > 0 &&
    !entitlementDenied &&
    accessDenial !== 'WRONG_DEPARTMENT' &&
    accessDenial !== 'DEPARTMENT_ACCESS_DENIED';
  const timerRunning = examState === 'testing' && !isStudyMode && timeLimited && examRunnable;

  // Count a start only once the real exam UI is runnable, not on a card or mode click.
  useEffect(() => {
    if (examState !== 'testing' || !examRunnable || !exam?.id || examStartTrackedRef.current) return;
    examStartTrackedRef.current = true;
    trackExamStart(exam.id, exam.name || exam.exam_title || undefined, isStudyMode ? 'study' : 'test', Number((window as any)._currentAttemptId || 0) || undefined);
  }, [examState, examRunnable, exam?.id, exam?.name, exam?.exam_title, isStudyMode]);

  // Each step replaces the screen, so start it at the top: finishing used to
  // leave students scrolled past their score.
  const previousStateRef = useRef(examState);
  useEffect(() => {
    if (previousStateRef.current === examState) return;
    previousStateRef.current = examState;
    window.scrollTo(0, 0);
  }, [examState]);

  // Results state is reached only after the local practice is finished or the server accepts submission.
  useEffect(() => {
    if (examState !== 'results' || !exam?.id || examCompleteTrackedRef.current) return;
    examCompleteTrackedRef.current = true;
    trackExamComplete(exam.id, undefined, questions.length, undefined, Number((window as any)._currentAttemptId || 0) || undefined);
  }, [examState, exam?.id, questions.length]);

  useEffect(() => {
    if (timerRunning && timeLeft > 0) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timerRunning && timeLeft === 0) {
      // This effect re-runs every tick, so handleSubmit here is the current
      // render's — it sees the latest answers.
      handleSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [timeLeft, timerRunning]);

  // Autosave (test mode only — study mode reveals answers as you go): keyed
  // by exam + user, answers by question index. Restored once questions load.
  const autosaveIdentity = { examId: String(resolvedExamId), mode: 'public-test', userId: user?.id ?? null };
  useEffect(() => {
    if (autosaveReady || isStudyMode || authLoading || !examRunnable) return;
    const saved = loadExamAutosave(browserStorage(), autosaveIdentity, Date.now());
    if (saved) {
      const restored = restoreAnswers(saved.answers, questions.map((_, i) => i));
      const restoredN = Object.keys(restored).length;
      if (restoredN > 0) {
        setAnswers(restored);
        setRestoredCount(restoredN);
      }
      setCurrentQuestionIndex(Math.min(saved.currentIndex, questions.length - 1));
      if (timeLimited && saved.deadline !== null) {
        // Continue the saved countdown instead of handing back a full timer.
        const capped = Math.min(saved.deadline, deadlineAt ?? saved.deadline);
        setDeadlineAt(capped);
        setTimeLeft(secondsUntil(capped, Date.now()));
      }
    }
    setAutosaveReady(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autosaveReady, isStudyMode, authLoading, examRunnable]);

  useAutosaveWriter(
    autosaveReady && !isStudyMode && examState === 'testing',
    autosaveIdentity,
    { answers, currentIndex: currentQuestionIndex, deadline: timeLimited ? deadlineAt : null },
  );

  // Wait for the account too, so a Premium student never sees the free preview.
  if (isLoading || authLoading) {
    if (loading) return <>{loading}</>;
    return (
      <div className="flex flex-col bg-gray-50 flex-1 min-h-screen pt-16">
        <div className="flex-1 flex items-center justify-center py-20">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mb-4 mx-auto"></div>
          <p className="text-xl text-gray-500 font-medium text-center">Loading Exam...</p>
        </div>
      </div>
    );
  }

  // Access check order: restriction first, then premium, then general failure
  if ((accessDenial === 'WRONG_DEPARTMENT' || accessDenial === 'DEPARTMENT_ACCESS_DENIED')) {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen">
        <div className="flex-1 flex items-center justify-center">
          <DepartmentRestrictionCard
            studentDepartmentName={user?.department?.name || 'your department'}
            examDepartmentName={exam?.departmentName || 'the exam department'}
            onReturn={() => router.push(basePath)}
          />
        </div>
      </div>
    );
  }

  // The API refused even the free questions. Say so here: the upgrade modal
  // sends guests to the sign-in page without telling them why.
  if (entitlementDenied && !user) {
    return (
      <div className="bg-mist px-4 py-8 text-ink sm:py-14">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 ring-1 ring-line sm:p-8">
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">
            {exam?.name || exam?.exam_title || 'This exam is Premium'}
          </h1>
          <p className="mt-2 text-lg text-ink-soft">
            You need Premium to open this exam. Already have it? Sign in to continue.
          </p>
          <div className="mt-6 grid gap-3">
            <Link href="/pricing" className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-6 text-lg font-bold text-white hover:bg-primary-dark">
              See Premium
            </Link>
            <Link
              href={withReturnParam('/login', `/exam/${resolvedExamId}`)}
              className="flex min-h-14 items-center justify-center rounded-xl border-2 border-line px-6 text-lg font-bold hover:border-primary"
            >
              Sign in
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (entitlementDenied) {
    return (
      <div className="flex flex-col bg-gray-50 min-h-screen py-10 px-4 sm:px-6">
        <PremiumUpgradeModal
          isOpen={true}
          onClose={() => router.push(basePath)}
          examName={exam?.name || exam?.exam_title}
          variant="inline"
        />
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="flex flex-col bg-gray-50">
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center max-w-2xl mx-auto p-4">
            {guestLimitReached ? (
              <>
                <div className="text-primary mb-4 inline-flex justify-center p-3 rounded-full bg-primary/10">
                  <Lock className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Free 10-question limit reached</h2>
                <p className="text-xl text-gray-600 mb-6">
                  You have used all 10 free questions. Register or log in to continue studying with Ofijan.
                </p>
                <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
                  <Link href="/register" className="px-8 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition shadow-lg">
                    Create Free Account
                  </Link>
                  <Link href="/login" className="px-8 py-3 bg-white border-2 border-primary text-primary hover:bg-gray-50 font-bold rounded-xl transition">
                    Login
                  </Link>
                </div>
              </>
            ) : limitExceeded ? (
              <>
                <div className="text-red-500 mb-4 inline-flex justify-center p-3 rounded-full bg-red-100">
                  <AlertCircle className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">Daily Limit Reached</h2>
                <p className="text-xl text-gray-600 mb-6">
                  {isStudent
                    ? "You have reached your daily practice limit. Upgrade to Premium for unlimited access!"
                    : "You have exceeded your daily practice limit of 3 exams per day."}
                </p>
                <div className="bg-primary/10 border border-primary/20 rounded-xl p-6 mb-6">
                  <h3 className="font-bold text-primary mb-2">Want to take unlimited exams?</h3>
                  {isStudent && premiumIneligible ? (
                    <p className="text-primary text-sm">
                      {premiumAvailability?.message ||
                        premiumUnavailableMessage(premiumAvailability?.min_questions)}
                    </p>
                  ) : (
                    <>
                      <p className="text-primary text-sm mb-4">Upgrade to Premium to get unlimited access to all exams and features!</p>
                      <Link href="/student/premium" className="inline-block px-6 py-3 bg-primary text-white font-bold rounded-lg transition hover:bg-primary-dark shadow-md">
                        Upgrade to Premium
                      </Link>
                    </>
                  )}
                </div>
              </>
            ) : accessDenial === 'DEPARTMENT_REQUIRED' ? (
              <>
                <div className="text-primary mb-4 inline-flex justify-center p-3 rounded-full bg-primary/10">
                  <GraduationCap className="w-8 h-8" />
                </div>
                <h2 className="text-2xl font-bold text-gray-800 mb-2">
                  Select your department
                </h2>
                <p className="text-xl text-gray-600 mb-6">
                  {ACCESS_MESSAGES.DEPARTMENT_REQUIRED}
                </p>
                <div className="flex flex-col items-center gap-4 mb-8">
                  <Link
                    href={'/student/profile?focus=academic'}
                    className="px-8 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-xl transition shadow-lg"
                  >
                    Choose Department
                  </Link>
                </div>
              </>
            ) : (
              <>
                <p className="text-xl text-gray-600 mb-6">
                  {examMissing
                    ? 'This exam is no longer available.'
                    : authRequired
                      ? 'A free account is required to access these questions.'
                      : (questionsError || examError || 'No questions available for this exam yet.')}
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
                {(questionsError || examError) && !authRequired && !examMissing && (
                  <button
                    type="button"
                    onClick={() => window.location.reload()}
                    className="mb-6 px-6 py-3 bg-primary hover:bg-primary-dark text-white font-bold rounded-lg transition shadow-md"
                  >
                    Try Again
                  </button>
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
  const activeSection = currentQuestion
    ? examSections.find((section) => Array.isArray(section.question_ids) && section.question_ids.map(Number).includes(Number(currentQuestion.id)))
    : null;
  const activeQuestionGroup = currentQuestion
    ? questionGroups.find((group) => Array.isArray(group.question_ids) && group.question_ids.map(Number).includes(Number(currentQuestion.id)))
    : null;

  const handleMultipleAnswerDraft = (optionId: number, checked: boolean) => {
    if (submittedQuestions[currentQuestionIndex]) return;
    let selected: number[] = [];
    const raw = answers[currentQuestionIndex];
    if (typeof raw === "string") {
      try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) selected = parsed.map(Number); } catch { /* no previous selection */ }
    } else if (typeof raw === "number") {
      const realId = questions[currentQuestionIndex]?.optionIds?.[raw];
      if (realId) selected = [realId];
    }
    const next = checked ? [...new Set([...selected, optionId])] : selected.filter((id) => id !== optionId);
    setAnswers((prev) => ({ ...prev, [currentQuestionIndex]: JSON.stringify(next) }));
  };

  const handleTextDraft = (answer: string) => {
    if (submittedQuestions[currentQuestionIndex]) return;
    setAnswers((prev) => ({ ...prev, [currentQuestionIndex]: answer }));
  };

  const handleAnswer = (answer: string | number) => {
    if (submittedQuestions[currentQuestionIndex]) return;
    setAnswers(prev => ({ ...prev, [currentQuestionIndex]: answer }));
    // Selecting an option is only a draft. Do not grade or reveal feedback
    // until the student explicitly presses Check Answer / Submit Answer.
  };

  const handleMatchingAnswer = (leftId: number, rightText: string) => {
    const next = { ...(matchingAnswers[currentQuestionIndex] || {}), [leftId]: rightText };
    setMatchingAnswers((prev) => ({ ...prev, [currentQuestionIndex]: next }));
    const question = questions[currentQuestionIndex];
    const answerMap: Record<string, string> = {};
    (question?.matching_data?.left_items || []).forEach((item: any) => {
      const selected = next[item.id];
      if (selected) answerMap[item.text] = selected;
    });
    // Matching is a multi-row response: do not auto-submit after the first
    // select change. The existing Submit Answer / Show Answer action submits
    // the completed mapping once the student is ready.
    setAnswers((prev) => ({ ...prev, [currentQuestionIndex]: JSON.stringify(answerMap) }));
  };

  const handleSubmitAnswer = async () => {
    const answer = answers[currentQuestionIndex];
    if (answer === undefined || answer === null) return;

    const q = questions[currentQuestionIndex];
    if (!q) return;

    if (!isStudyMode) return;
    if (!isStudent) {
      toast.error('Sign in to submit answers and see explanations.');
      return;
    }

    if (submittingAnswer) return;
    setSubmittingAnswer(true);
    setShowFeedback(false);
    try {
      const attempt = await ensureAttempt();
      if (!attempt) throw new Error('Could not start your study attempt. Please sign in and try again.');

      const optIndex = typeof answer === 'number' ? answer : -1;
      const selectedOptionId =
        optIndex >= 0 && Array.isArray(q.optionIds) ? q.optionIds[optIndex] : undefined;
      const res: any = await apiClient.student.submitAnswer({
        attempt_id: attempt,
        question_id: Number(q.id),
        ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
        ...(optIndex >= 0 ? { selected_option: q.options?.[optIndex] } : {}),
        answer_text: typeof answer === 'string' ? answer : undefined,
      });

      // Laravel success responses can be returned directly or wrapped in
      // one or more { data: ... } envelopes by the API/proxy layer. Resolve
      // the actual feedback object without treating a successful answer save
      // as a failed submission just because the envelope differs.
      const findFeedback = (value: any, depth = 0): any => {
        if (!value || typeof value !== 'object' || depth > 5) return null;
        if (value.feedback && typeof value.feedback === 'object') return value.feedback;
        if (value.data) {
          const nested = findFeedback(value.data, depth + 1);
          if (nested) return nested;
        }
        if (value.result) {
          const nested = findFeedback(value.result, depth + 1);
          if (nested) return nested;
        }
        return null;
      };
      const findFeedbackPayload = (value: any, depth = 0): any => {
        if (!value || typeof value !== 'object' || depth > 5) return null;
        if (
          Object.prototype.hasOwnProperty.call(value, 'is_correct') ||
          Object.prototype.hasOwnProperty.call(value, 'correct_answer') ||
          Object.prototype.hasOwnProperty.call(value, 'explanation')
        ) return value;
        for (const key of ['data', 'result', 'feedback', 'answer']) {
          const nested = findFeedbackPayload(value[key], depth + 1);
          if (nested) return nested;
        }
        return null;
      };
      const fb = findFeedback(res) || findFeedbackPayload(res);
      if (!fb) {
        throw new Error(
          res?.message ||
          res?.data?.message ||
          'Your answer may have been saved, but the Study Mode feedback was not returned. Please retry this question.'
        );
      }

      const correctText = Array.isArray(fb.correct_answer)
        ? fb.correct_answer.join(', ')
        : (typeof fb.correct_answer === 'string'
          ? fb.correct_answer
          : (typeof fb.correct_answer?.option_text === 'string' ? fb.correct_answer.option_text : undefined));
      setSubmittedQuestions(prev => ({ ...prev, [currentQuestionIndex]: true }));
      setStudyFeedback(prev => ({
        ...prev,
        [currentQuestionIndex]: {
          correct: fb.is_correct === true ? true : fb.is_correct === false ? false : null,
          correctIndex: correctText ? parseCorrectAnswerIndex(correctText, q.options || []) : -1,
          correct_answer: correctText,
          explanation: fb.explanation || undefined,
        },
      }));
      setShowFeedback(true);
    } catch (error: any) {
      setSubmittedQuestions(prev => {
        const next = { ...prev };
        delete next[currentQuestionIndex];
        return next;
      });
      toast.error('Could not submit this answer', {
        description: String(error?.message || 'Check your connection and try again.'),
      });
    } finally {
      setSubmittingAnswer(false);
    }
  };

  const toggleFlag = () => {
    setFlagged({ ...flagged, [currentQuestionIndex]: !flagged[currentQuestionIndex] });
  };

  const handleSubmit = async () => {
    if (isSubmittingResult || submittingRef.current) return;
    submittingRef.current = true;

    if (isStudent && exam?.id) {
      setIsSubmittingResult(true);
      try {
        const questionTimes = snapshotQuestionTimes();
        const formattedAnswers = Object.entries(answers)
          .filter(([, value]) => value !== undefined && value !== null)
          .map(([index, value]) => {
          const question = questions[parseInt(index)];
          // `value` is the selected option's array index (0-based) or a text
          // answer. Resolve the index to the option's REAL id — the backend
          // validates selected_option_id against question_options.id.
          const optIndex = typeof value === 'number' ? value : -1;
          const selectedOptionId =
            optIndex >= 0 && Array.isArray(question?.optionIds)
              ? question.optionIds[optIndex]
              : undefined;
          return {
            question_id: question.id,
            selected_option_id: selectedOptionId,
            answer_text: typeof value === 'string' ? value : undefined,
            time_taken_seconds: questionTimes[Number(question.id)] ?? 0
          };
        });

        const attempt = await ensureAttempt();
        if (attempt) {
          const submissionPayload = {
            answers: formattedAnswers,
            time_taken: Math.max(0, (exam.duration || 60) * 60 - timeLeft)
          };

          try {
            const finishRes = await apiClient.student.finishExamAttempt(attempt, submissionPayload);
            const rejection = submitRejectionMessage(finishRes);
            if (rejection) throw new Error(rejection);
          } catch (submitErr) {
            // The attempt was NOT submitted: say so and keep every answer
            // (in memory and on this device) so the student can retry,
            // instead of a results screen that implies it went through.
            const detail = submitErr instanceof Error && submitErr.message ? submitErr.message : 'Please check your connection and try again.';
            setShowFinishDialog(false);
            toast.error('Your exam was not submitted', {
              description: `${detail} Your answers are saved on this device — press Finish Exam to try again.`,
            });
            return;
          }
          // Scoring happens on the server: the questions payload never
          // carries answer keys, so results must come from the attempt
          // result endpoint instead of a client-side calculation.
          try {
            const res: any = await apiClient.student.getAttemptResult(attempt);
            if (res?.success && res?.data) {
              setServerResult(res.data);
            }
          } catch {
            // Graded results unavailable: the results screen degrades to an
            // honest "not graded" state instead of a fabricated score.
          }
        }
      } finally {
        submittingRef.current = false;
        setIsSubmittingResult(false);
      }
    }
    submittingRef.current = false;

    setShowFinishDialog(false);
    if (!isStudyMode) clearExamAutosave(browserStorage(), autosaveIdentity);
    setExamState('results');

    setTimeout(() => {
      // Department eligibility gate — never push the plan picker at a student
      // whose department can't buy Premium yet (the backend would reject it).
      if (isStudent && premiumIneligible) return;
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

  /** Study verdicts and graded results require an attempt. Reuse the one
   *  started on the details screen when present; otherwise start one. */
  const ensureAttempt = async (): Promise<number | null> => {
    const existing = Number((window as any)._currentAttemptId || 0);
    if (existing > 0) return existing;
    if (!isStudent || !exam?.id) return null;
    try {
      const res: any = await apiClient.student.startExamAttempt(exam.id, {
        exam_id: Number(exam.id),
        mode: isStudyMode ? 'study' : 'test',
      });
      const id = extractAttemptId(res);
      if (id) {
        attemptIdRef.current = id;
        (window as any)._currentAttemptId = id;
        return id;
      }
    } catch {
      // Entitlement/attempt-limit blocks simply mean no server verdict here.
    }
    return null;
  };

  /** true = correct, false = wrong, null = cannot grade (no answer key and
   *  no server data for this question). Unknown is never treated as option A. */
  const serverReview: any[] = serverResult?.question_review || [];
  const serverById = new Map<number, any>(serverReview.map((qr: any) => [Number(qr.question_id), qr]));
  const hasServerResult = Boolean(serverResult && (serverReview.length > 0 || serverResult.attempt));

  const verdictFor = (q: any, answer: any): boolean | null => {
    const qr = serverById.get(Number(q?.id));
    if (qr) {
      const status = qr.student_answer?.answer_status;
      return status === 'incorrect' || status === 'unanswered' ? false : status === 'correct';
    }
    if (q && q.correctAnswer >= 0) {
      if (answer === undefined || answer === null) return false;
      return typeof q.correctAnswer === 'number'
        ? answer === q.correctAnswer
        : String(answer) === String(q.correctAnswer);
    }
    return null;
  };

  const gradedQuestionCount = questions.filter((q) => serverById.has(Number(q.id)) || q.correctAnswer >= 0).length;
  const hasGrading = hasServerResult || gradedQuestionCount > 0;

  // Questions whose key never arrived (and the public mirror couldn't fill)
  // stay ungraded: never scored, never reported as missed.
  const ungradedCount = questions.filter((q) => q.correctAnswer < 0).length;

  const totalPoints = hasServerResult
    ? serverReview.reduce((sum, qr) => sum + (Number(qr.points) || 1), 0)
    : questions.filter((q) => q.correctAnswer >= 0).reduce((sum, q) => sum + (q.points || 1), 0);
  const score = hasServerResult
    ? serverReview.reduce((sum, qr) => sum + (qr.student_answer?.is_correct ? (Number(qr.points) || 1) : 0), 0)
    : questions.reduce((sum, q, index) => (verdictFor(q, answers[index]) === true ? sum + (q.points || 1) : sum), 0);
  const percentage = hasServerResult
    ? Math.round(serverResult?.performance?.percentage ?? (totalPoints > 0 ? (score / totalPoints) * 100 : 0))
    : totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const currentFeedback = studyFeedback[currentQuestionIndex];
  const studyCorrectAnswerText = isStudyMode && currentQuestion && currentQuestion.correctAnswer >= 0
    ? currentQuestion.options?.[currentQuestion.correctAnswer]
    : undefined;

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m}:${s.toString().padStart(2, '0')}`;
  };

  if (examState === 'details') {
    return (
      <div className="bg-mist px-4 py-8 text-ink sm:py-14">
        <div className="mx-auto max-w-xl rounded-2xl bg-white p-6 ring-1 ring-line sm:p-8">
          <h1 className="font-display text-2xl font-bold leading-tight sm:text-3xl">{exam.name || exam.exam_title}</h1>
          <p className="mt-2 text-lg text-ink-soft">
            {premiumPreviewLimited
              ? `Try ${questions.length} of ${realTotalQuestions} questions free. Premium opens the rest.`
              : `${realTotalQuestions} question${realTotalQuestions === 1 ? '' : 's'}`}
          </p>
          <div className="mt-6 grid gap-3">
            <button
              type="button"
              onClick={() => router.push(`${pathname}?mode=study`)}
              className="min-h-16 rounded-xl bg-primary px-5 py-3 text-left text-white hover:bg-primary-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span className="block text-xl font-bold">Study</span>
              <span className="block">See the answer after each question</span>
            </button>
            <button
              type="button"
              onClick={async () => {
                // The countdown starts now, so the saved deadline does too.
                if (timeLimited) setDeadlineAt(Date.now() + timeLeft * 1000);
                questionTimeSecondsRef.current = {};
                activeQuestionTimerRef.current = null;
                setExamState('testing');
                if (isStudent && exam?.id) {
                  try {
                    const attemptRes = await apiClient.student.startExamAttempt(exam.id, { mode: 'test' });
                    if (attemptRes?.attempt?.id) {
                      (window as any)._currentAttemptId = attemptRes.attempt.id;
                    }
                  } catch {
                    // Official attempt tracker failed to start
                  }
                }
              }}
              className="min-h-16 rounded-xl border-2 border-primary px-5 py-3 text-left hover:bg-mist focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
            >
              <span className="block text-xl font-bold text-primary">Test myself</span>
              <span className="block text-ink-soft">
                {timeLimited ? `${Math.round(timeLeft / 60)} minutes, score at the end` : 'No time limit, score at the end'}
              </span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (examState === 'results') {
    // Only questions the server (or a real answer key) can grade are listed
    // as wrong - ungraded answers are never reported as incorrect.
    const wrongAnswers = questions
      .map((q, i) => ({ q, i, answer: answers[i] }))
      .filter(({ q, answer }) => verdictFor(q, answer) === false);

    const topicGroups: Record<string, { count: number; questions: typeof wrongAnswers }> = {};
    for (const item of wrongAnswers) {
      const topicName = item.q.topic?.topic_name || item.q.topic_name || 'General';
      if (!topicGroups[topicName]) topicGroups[topicName] = { count: 0, questions: [] };
      topicGroups[topicName].count++;
      topicGroups[topicName].questions.push(item);
    }
    const sortedTopics = Object.entries(topicGroups).sort((a, b) => b[1].count - a[1].count);

    const getOptionLabel = (q: any, answer: any): string => {
      if (answer === undefined || answer === null) return 'No answer';
      if (typeof answer === 'number' && answer < 0) return 'Not available';
      if (q.type === 'true-false' || q.type === 'true_false') return String(answer);
      if (typeof answer === 'number' && q.options?.[answer] !== undefined) return String(q.options[answer]);
      return String(answer);
    };

    /** The real correct answer text for a question, or null when unknown. */
    const correctLabel = (q: any): string | null => {
      const qr = serverById.get(Number(q.id));
      if (qr) {
        const text = qr.correct_answer?.option_text;
        return text ? String(text) : null;
      }
      if (q.correctAnswer >= 0) return getOptionLabel(q, q.correctAnswer);
      return null;
    };

    const correctCount = hasServerResult
      ? (serverResult?.performance?.correct_count ?? serverResult?.attempt?.correct_answers ?? 0)
      : questions.filter((q, i) => verdictFor(q, answers[i]) === true).length;
    const gradedCount = hasServerResult
      ? (serverResult?.attempt?.total_questions ?? serverReview.length)
      : gradedQuestionCount;
    const answeredTotal = Object.values(answers).filter((v) => v !== undefined && v !== null).length;

    const passed = percentage >= 60;

    return (
      <div className="flex flex-col bg-gray-50 min-h-screen">
        <div className="flex-1 max-w-4xl mx-auto w-full px-4 py-12">
          {/* Score Card */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 text-center mb-8">
            {hasGrading ? (
              <>
                <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${passed ? 'bg-green-100' : 'bg-red-100'}`}>
                  {passed
                    ? <CheckCircle className="w-10 h-10 text-green-600" />
                    : <XCircle className="w-10 h-10 text-red-600" />}
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">
                  {passed ? 'Great job!' : 'Keep practicing!'}
                </h2>
                <p className="text-gray-500 mb-6">
                  {passed ? 'You answered most questions correctly.' : 'Review the topics below to improve your score.'}
                </p>
                <div className="flex justify-center gap-10 mb-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Score</p>
                    <p className="text-2xl font-bold text-primary">{score} / {totalPoints}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Percentage</p>
                    <p className={`text-2xl font-bold ${passed ? 'text-green-600' : 'text-red-600'}`}>{percentage}%</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Correct</p>
                    <p className="text-2xl font-bold text-gray-900">{correctCount} / {gradedCount}</p>
                  </div>
                </div>
              </>
            ) : (
              <>
                <div className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 bg-gray-100">
                  <AlertCircle className="w-10 h-10 text-gray-500" />
                </div>
                <h2 className="text-3xl font-bold text-gray-900 mb-2">Exam completed</h2>
                <p className="text-gray-500 mb-6">
                  {isStudent
                    ? "Your score and the correct answers could not be loaded for this attempt - check your attempt history for graded results."
                    : 'Scores and correct answers are revealed on graded attempts. Sign in to take one.'}
                </p>
                <div className="flex justify-center gap-10 mb-6">
                  <div>
                    <p className="text-sm text-gray-500 mb-1">Answered</p>
                    <p className="text-2xl font-bold text-gray-900">{answeredTotal} / {questions.length}</p>
                  </div>
                </div>
              </>
            )}
            <div className="flex justify-center gap-4">
              <Link href={basePath} className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition">
                Back to Exams
              </Link>
              <button onClick={() => {
                // A fresh try gets a fresh timer: re-entering with timeLeft at
                // 0 used to auto-submit the new attempt instantly.
                if (timeLimited) {
                  const fullSeconds = Number(exam.duration || exam.total_time) * 60;
                  setTimeLeft(fullSeconds);
                  setDeadlineAt(Date.now() + fullSeconds * 1000);
                }
                examStartTrackedRef.current = false;
                examCompleteTrackedRef.current = false;
                questionTimeSecondsRef.current = {};
                activeQuestionTimerRef.current = null;
                setExamState('testing'); setCurrentQuestionIndex(0); setAnswers({}); setRestoredCount(0);
              }} className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-semibold transition">
                Try Again
              </button>
            </div>
          </div>

          {ungradedCount > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-center mb-8">
              <p className="text-sm font-semibold text-amber-800">
                {ungradedCount} of {questions.length} question{ungradedCount === 1 ? '' : 's'} had no answer
                key available, so {ungradedCount === 1 ? 'it was' : 'they were'} not graded.
              </p>
            </div>
          )}

          {/* Next step for guests */}
          {!isStudent && (
            <div className="mb-8 rounded-2xl bg-white p-6 text-ink ring-1 ring-line">
              <h3 className="font-display text-xl font-semibold">
                {premiumPreviewLimited ? `Want all ${realTotalQuestions} questions?` : 'Save your progress'}
              </h3>
              <p className="mt-1 text-lg text-ink-soft">
                {premiumPreviewLimited
                  ? `You finished the ${questions.length} free questions. Premium opens the rest of this exam.`
                  : 'Create a free account to keep your scores and see what to study next.'}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link
                  href={premiumPreviewLimited ? premiumHref : '/register'}
                  className="inline-flex min-h-12 items-center rounded-xl bg-primary px-6 font-bold text-white hover:bg-primary-dark"
                >
                  {premiumPreviewLimited ? 'See Premium' : 'Create free account'}
                </Link>
                <Link href="/login" className="inline-flex min-h-12 items-center rounded-xl border-2 border-line px-6 font-bold hover:border-primary">
                  Sign in
                </Link>
              </div>
            </div>
          )}

          {isStudent && !(user?.is_premium === true) && questions.length < realTotalQuestions && (
            <div className="bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-6 mb-8">
              {premiumIneligible ? (
                <>
                  <div className="flex items-center gap-3 mb-3">
                    <Crown className="w-6 h-6 text-amber-500" />
                    <h3 className="font-bold text-gray-900">Premium coming soon</h3>
                  </div>
                  <p className="text-gray-600 text-sm">
                    {premiumAvailability?.message ||
                      premiumUnavailableMessage(premiumAvailability?.min_questions)}
                  </p>
                </>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-3">
                    <Crown className="w-6 h-6 text-amber-500" />
                    <h3 className="font-bold text-gray-900">Want all {realTotalQuestions} questions?</h3>
                  </div>
                  <p className="text-gray-600 text-sm mb-4">
                    You answered {questions.length} questions. Upgrade to Premium to access all questions with no limits.
                  </p>
                  <Link href="/student/premium" className="inline-block px-5 py-2.5 bg-amber-500 text-white font-bold rounded-lg text-sm hover:bg-amber-600 transition">
                    Upgrade to Premium
                  </Link>
                </>
              )}
            </div>
          )}

          {/* Weak Points */}
          {wrongAnswers.length > 0 && (
            <div className="mb-8">
              <div className="flex items-center gap-2 mb-4">
                <AlertTriangle className="w-5 h-5 text-amber-500" />
                <h3 className="text-xl font-bold text-gray-900">Questions You Missed</h3>
              </div>
              <p className="text-gray-500 mb-4">Review these topics to improve your score.</p>

              <div className="space-y-6">
                {sortedTopics.map(([topicName, data]) => (
                  <div key={topicName} className="bg-white rounded-xl border border-gray-200 p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h4 className="font-bold text-gray-900 text-lg">{topicName}</h4>
                      <span className="text-sm font-medium text-red-600 bg-red-50 px-3 py-1 rounded-full">
                        {data.count} wrong {data.count === 1 ? 'question' : 'questions'}
                      </span>
                    </div>
                    <div className="space-y-4">
                      {data.questions.map(({ q, i, answer }) => (
                        <div key={i} className="bg-gray-50 rounded-lg p-4">
                          <p className="font-medium text-gray-900 mb-2">
                            <span className="text-gray-400 mr-2">Q{i + 1}.</span>
                            {q.question}
                          </p>
                          <div className="flex flex-col gap-1 text-sm">
                            <p className="text-red-600">
                              <span className="font-medium">Your answer:</span> {getOptionLabel(q, answer)}
                            </p>
                            {correctLabel(q) !== null && (
                              <p className="text-green-600">
                                <span className="font-medium">Correct answer:</span> {correctLabel(q)}
                              </p>
                            )}
                          </div>
                          {q.explanation && q.explanation !== 'No explanation provided.' && (
                            <p className="mt-2 text-sm text-gray-500 italic">{q.explanation}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {hasGrading && wrongAnswers.length === 0 && ungradedCount === 0 && (
            <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center mb-8">
              <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
              <p className="font-semibold text-green-800">Perfect score! You got all questions correct.</p>
            </div>
          )}

          {isStudent && questions.length > 0 && (
            <section className="mt-8 rounded-xl border border-gray-200 bg-white p-5">
              <div className="mb-4">
                <h3 className="text-lg font-bold text-gray-900">Discuss questions from this exam</h3>
                <p className="mt-1 text-sm text-gray-500">Join the discussion at any time. Choose a question to see its comments.</p>
              </div>
              <label htmlFor="completed-discussion-question" className="mb-2 block text-sm font-medium text-gray-700">Choose a question</label>
              <select
                id="completed-discussion-question"
                value={currentQuestionIndex}
                onChange={(event) => setCurrentQuestionIndex(Number(event.target.value))}
                className="mb-2 w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
              >
                {questions.map((question: any, index: number) => (
                  <option key={question.id || index} value={index}>Question {index + 1}</option>
                ))}
              </select>
              {questions[currentQuestionIndex]?.id && (
                <QuestionDiscussion key={questions[currentQuestionIndex].id} examId={Number(resolvedExamId)} questionId={Number(questions[currentQuestionIndex].id)} canParticipate={isStudent} />
              )}
            </section>
          )}
        </div>
      </div>
    );
  }

  return (
    <ProtectedContent
      watermarkText="OFIJAN PRACTICE EXAM"
      viewerLabel={user?.name || 'guest'}
      onViolation={(type) => {
        // Practice mode: audit-only deterrence. No server violation channel
        // here — blocking the interaction is the enforcement.
        if (process.env.NODE_ENV !== 'production') console.debug('[protected]', type);
      }}
    >
    <div className="bg-white flex flex-col min-h-screen relative">
      {/* Exam header: name + back navigation */}
      <div className="bg-primary/5 border-b border-primary/10">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center gap-3">
          <Link
            href={`${isStudent ? '/student/exam' : '/exam'}/${resolvedExamId}/select-mode`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-gray-200 rounded-lg text-sm font-semibold text-gray-700 hover:border-primary hover:text-primary transition-colors shrink-0"
          >
            <ArrowLeft className="w-4 h-4" />
            Back
          </Link>
          <div className="flex-1 min-w-0">
            <h1 className="text-lg sm:text-xl font-bold text-gray-900 truncate">
              {exam?.name || exam?.exam_title || `Exam #${resolvedExamId}`}
            </h1>
            {isPremiumExam && (
              <span className="inline-flex items-center gap-1 text-amber-600 text-xs font-semibold bg-amber-50 px-2 py-0.5 rounded">
                <Lock className="w-3 h-3" />
                Premium
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Access banner — the API capped this payload (guest budget or
          Premium preview) and told us so via limit_info; we only render it. */}
      {limitInfo?.has_limit && (
        <div className="bg-amber-50 border-b border-amber-200">
          <div className="max-w-7xl mx-auto px-4 py-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-sm">
            <Lock className="w-4 h-4 text-amber-600 shrink-0" />
            <span className="font-semibold text-amber-800">
              Showing {limitInfo.showing_questions ?? questions.length} of {limitInfo.total_questions} questions
            </span>
            <span className="text-amber-700">
              {limitInfo.lock === 'premium'
                ? '— questions after this point are locked.'
                : '— you have reached the free 10-question limit.'}
            </span>
            <span className="text-amber-700 sm:ml-auto">
              {limitInfo.lock === 'premium'
                ? premiumIneligible
                  ? (premiumAvailability?.message || premiumUnavailableMessage(premiumAvailability?.min_questions))
                  : (
                    <Link href={isStudent ? '/student/premium' : '/pricing'} className="font-bold text-primary hover:underline">
                      Upgrade to Premium
                    </Link>
                  )
                : (
                  <span>
                    <Link href="/login" className="font-bold text-primary hover:underline">Login</Link>
                    {' or '}
                    <Link href="/register" className="font-bold text-primary hover:underline">Register</Link>
                    {' to continue.'}
                  </span>
                )}
            </span>
          </div>
        </div>
      )}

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

      {/* A locked question was tapped */}
      {showLoginModal && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center p-4 sm:items-center">
          <div className="absolute inset-0 bg-black/60" onClick={() => setShowLoginModal(false)}></div>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="locked-question-title"
            onKeyDown={(e) => { if (e.key === 'Escape') setShowLoginModal(false); }}
            className="relative z-10 w-full max-w-md rounded-2xl bg-white p-6 text-ink sm:p-8"
          >
            <h2 id="locked-question-title" className="font-display text-2xl font-semibold">
              {premiumPreviewLimited ? 'This question is Premium' : isStudent ? 'This question is locked' : 'Sign in to continue'}
            </h2>
            <p className="mt-2 text-lg leading-relaxed text-ink-soft">
              {isStudent && premiumIneligible
                ? (premiumAvailability?.message || premiumUnavailableMessage(premiumAvailability?.min_questions))
                : premiumPreviewLimited
                  ? `The first ${guestQuestionLimit} questions are free. Premium opens all ${realTotalQuestions}.`
                  : isStudent
                    ? 'Premium opens every question.'
                    : 'Sign in to open the rest of the questions.'}
            </p>
            <div className="mt-6 grid gap-3">
              {!(isStudent && premiumIneligible) && (
                <Link
                  href={premiumPreviewLimited || isStudent ? premiumHref : '/login'}
                  className="flex min-h-14 items-center justify-center rounded-xl bg-primary px-6 text-lg font-bold text-white hover:bg-primary-dark focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
                >
                  {premiumPreviewLimited || isStudent ? 'See Premium' : 'Sign in'}
                </Link>
              )}
              <button
                type="button"
                autoFocus
                onClick={() => setShowLoginModal(false)}
                className="min-h-14 rounded-xl border-2 border-line px-6 text-lg font-bold hover:border-primary focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold"
              >
                {premiumPreviewLimited ? 'Keep practising' : 'Not now'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Ad Modal */}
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

      {/* Top Notice Text - only for guests */}
      {!isStudent && (
        <div className="text-center mb-2">
          <Link href="/login" className="text-xs text-indigo-900 hover:underline">
            Login for better experience
          </Link>
        </div>
      )}

      {/* Timer Bar styled with the exact red box border layout */}
      {!isStudyMode && (
        <div className="flex flex-wrap items-center justify-center gap-3 mb-2 mt-3 px-4">
          <div
            role="timer"
            aria-label="Time remaining"
            className="inline-flex items-center gap-2 border border-red-500 rounded px-4 py-1.5 text-red-600 font-medium bg-white shadow-sm"
          >
            <Clock className="w-4 h-4 text-red-600" aria-hidden="true" />
            {timeLimited ? `Time left ${formatTime(timeLeft)}` : 'No time limit'}
          </div>
          <TimerAnnouncer secondsLeft={timeLimited ? timeLeft : null} />
          {/* Finish is reachable from any question, not only the last. */}
          <button
            type="button"
            onClick={() => setShowFinishDialog(true)}
            disabled={isSubmittingResult}
            className="px-4 py-1.5 rounded font-bold bg-[#5c4b99] hover:bg-[#4b4276] text-white text-sm transition shadow-sm disabled:opacity-60"
          >
            {isSubmittingResult ? 'Submitting...' : 'Finish Exam'}
          </button>
        </div>
      )}

      {!isStudyMode && restoredCount > 0 && (
        <div role="status" className="max-w-3xl mx-auto mb-2 px-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-green-200 bg-green-50 px-4 py-2 text-sm text-green-800">
            <span>We restored {restoredCount} answer{restoredCount === 1 ? '' : 's'} saved on this device.</span>
            <button
              type="button"
              onClick={() => { setAnswers({}); setCurrentQuestionIndex(0); setRestoredCount(0); }}
              className="font-semibold underline hover:text-green-900"
            >
              Start over
            </button>
          </div>
        </div>
      )}

      <FinishExamDialog
        open={showFinishDialog}
        totalQuestions={questions.length}
        unansweredCount={countUnanswered(questions.map((_: unknown, i: number) => i), answers)}
        submitting={isSubmittingResult}
        onConfirm={() => void handleSubmit()}
        onCancel={() => setShowFinishDialog(false)}
      />

      <div className="flex-1 max-w-7xl mx-auto w-full px-4 py-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* Left Col - Question Info with solid light grey card background */}
        <div className="lg:col-span-2 bg-[#e5e7eb] p-6 shadow-sm border border-gray-300">
          <h2 className="text-xl font-bold text-gray-700 mb-2">Question<br />{currentQuestionIndex + 1}/{realTotalQuestions}</h2>
          <button onClick={toggleFlag} className="text-blue-700 hover:text-blue-900 font-medium text-sm flex items-center gap-1 mb-3 mt-4">
            <Flag className="w-4 h-4" />
            {flagged[currentQuestionIndex] ? 'Unflag Question' : 'Flag Question'}
          </button>
          {currentQuestion && (
            <QuestionFeedbackButton
              questionId={Number(currentQuestion.id)}
              variant="link"
              label="Report question"
              onRequireLogin={() => setShowLoginModal(true)}
            />
          )}
        </div>

        {/* Middle Col - Question Content with card styling matching Study Mode */}
        <div className="lg:col-span-7 bg-white p-6 rounded-xl shadow-sm border border-gray-200 min-h-[500px] flex flex-col justify-between">
          {currentQuestion ? (
            <div>
              {isStudent && isStudyMode && questionStats && questionStats.success_rate !== undefined && (
                <div className="flex items-center gap-2 mb-3 flex-wrap text-xs">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-semibold ${
                    questionStats.difficulty === 'very easy' ? 'bg-green-100 text-green-700' :
                    questionStats.difficulty === 'easy' ? 'bg-emerald-100 text-emerald-700' :
                    questionStats.difficulty === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                    questionStats.difficulty === 'hard' ? 'bg-orange-100 text-orange-700' :
                    'bg-red-100 text-red-700'
                  }`}>
                    <Gauge className="w-3.5 h-3.5" />
                    {questionStats.difficulty || 'Unknown'}
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 text-green-700 font-medium">
                    <CheckCircle className="w-3.5 h-3.5" />
                    {questionStats.success_rate}% correct
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 font-medium">
                    <XCircle className="w-3.5 h-3.5" />
                    {100 - questionStats.success_rate}% wrong
                  </span>
                  {questionStats.your_attempts > 0 && (
                    <span className="text-gray-400">
                      Your attempts: {questionStats.your_attempts}
                    </span>
                  )}
                </div>
              )}
              {activeQuestionGroup && (
                <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4" aria-label="Question group">
                  {activeQuestionGroup.title && <h4 className="font-semibold text-slate-900">{activeQuestionGroup.title}</h4>}
                  {Array.isArray(activeQuestionGroup.instructions) && activeQuestionGroup.instructions.length > 0 && (
                    <div className="mt-2 space-y-2 text-sm text-slate-800">
                      {activeQuestionGroup.instructions.map((instruction: any, instructionIndex: number) => (
                        <RichMathContent key={instructionIndex}>{typeof instruction === "string" ? instruction : instruction?.content || ""}</RichMathContent>
                      ))}
                    </div>
                  )}
                  {activeQuestionGroup.passage_content && <RichMathContent className="mt-2 text-sm text-slate-800">{String(activeQuestionGroup.passage_content)}</RichMathContent>}
                </section>
              )}
              {activeSection && (
                <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4" aria-label="Section instructions">
                  {activeSection.formatted_heading && <h4 className="font-semibold text-slate-900">{activeSection.formatted_heading}</h4>}
                  {activeSection.title && <h4 className="font-semibold text-slate-900">{activeSection.title}</h4>}
                  {activeSection.instructions && <RichMathContent className="mt-2 text-sm text-slate-700">{String(activeSection.instructions)}</RichMathContent>}
                  {activeSection.shared_material_content && <RichMathContent className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-800">{String(activeSection.shared_material_content)}</RichMathContent>}
                  {activeSection.media_references?.map((media: any, mediaIndex: number) => {
                    const mediaUrl = resolveQuestionMediaUrl(media.url || media.path);
                    if (!mediaUrl) return null;
                    const isPdf = media.mime === "application/pdf" || /\.pdf(?:$|\?)/i.test(mediaUrl);
                    return isPdf ? (
                      <a key={media.url || mediaIndex} href={mediaUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-medium text-blue-700 underline">
                        Open shared document: {media.name || "PDF"}
                      </a>
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img key={media.url || mediaIndex} src={mediaUrl} alt={media.name || "Shared exam illustration"} loading="lazy" className="mt-3 max-h-80 max-w-full rounded-lg border border-slate-200 object-contain" />
                    );
                  })}
                </section>
              )}
              {generalInstructions && (
                <section className="mb-5 rounded-lg border border-blue-200 bg-blue-50 p-4" aria-label="Exam instructions">
                  <h4 className="mb-2 font-semibold text-blue-950">Exam Instructions</h4>
                  <RichMathContent className="text-sm text-blue-900">{generalInstructions}</RichMathContent>
                </section>
              )}
              {!activeQuestionGroup && (currentQuestion.group?.description || currentQuestion.group?.passage_content) && (
                <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-800">
                  {currentQuestion.group.description && <RichMathContent>{currentQuestion.group.description}</RichMathContent>}
                  {currentQuestion.group.passage_content && <RichMathContent className="mt-3">{currentQuestion.group.passage_content}</RichMathContent>}
                </section>
              )}
              {currentQuestion.passage && (
                <section className="mb-6 rounded-lg border border-blue-200 bg-blue-50/60 p-4" aria-label="Reading passage">
                  {currentQuestion.passage.title && <h4 className="font-semibold text-gray-900 mb-2">{currentQuestion.passage.title}</h4>}
                  <RichMathContent className="text-gray-800 leading-relaxed">{String(currentQuestion.passage.content || '')}</RichMathContent>
                  {Array.isArray(currentQuestion.passage.instructions) && currentQuestion.passage.instructions.length > 0 && (
                    <div className="mt-3 border-t border-blue-200 pt-3 space-y-2">
                      {currentQuestion.passage.instructions.map((instruction: any, instructionIndex: number) => (
                        <RichMathContent key={instructionIndex} className="text-sm text-blue-950">
                          {typeof instruction === "string" ? instruction : instruction?.content || instruction?.text || ""}
                        </RichMathContent>
                      ))}
                    </div>
                  )}
                </section>
              )}
              {typeof currentQuestion.instructions === 'string' && currentQuestion.instructions.trim() !== '' && (
                <section className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4" aria-label="Question instructions">
                  <RichMathContent>{currentQuestion.instructions}</RichMathContent>
                </section>
              )}
              <div id={`public-question-${currentQuestionIndex}`} className="text-xl text-gray-800 mb-8 font-normal whitespace-pre-wrap">
                {currentQuestion.question && <RichMathContent>{String(currentQuestion.question)}</RichMathContent>}
                {currentQuestion.question_image && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={resolveQuestionMediaUrl(currentQuestion.question_image) || undefined}
                    alt="Question illustration"
                    loading="lazy"
                    className="mt-4 max-w-full h-auto rounded-lg"
                  />
                )}
                {Array.isArray(currentQuestion.images) && currentQuestion.images.map((image: any, imageIndex: number) => {
                  const imageUrl = resolveQuestionMediaUrl(image.url || image.image_url);
                  if (!imageUrl || imageUrl === currentQuestion.question_image) return null;
                  // eslint-disable-next-line @next/next/no-img-element
                  return <img key={image.id || imageIndex} src={imageUrl} alt={image.alt || `Question illustration ${imageIndex + 1}`} loading="lazy" className="mt-4 max-w-full h-auto rounded-lg" />;
                })}
                <QuizChart chart={currentQuestion.visualization_data?.chart} className="mt-5 rounded-lg border border-gray-200 bg-white p-3" />
                <QuizTable table={currentQuestion.visualization_data?.table} className="mt-5 rounded-lg border border-gray-200 bg-white p-3" />
              </div>

                {currentQuestion.question_type === 'matching' && currentQuestion.matching_data ? (
                  <div className="space-y-3 max-w-2xl" aria-label="Matching answers">
                    {currentQuestion.matching_data.left_items.map((item: any) => (
                      <label key={item.id} className="grid gap-2 rounded-lg border border-gray-200 bg-white p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)] sm:items-center">
                        <span className="text-sm font-medium text-gray-800"><MathText>{item.text}</MathText></span>
                        <select
                          value={matchingAnswers[currentQuestionIndex]?.[item.id] || ''}
                          onChange={(event) => handleMatchingAnswer(item.id, event.target.value)}
                          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
                          aria-label={`Match for ${item.text}`}
                        >
                          <option value="">Choose a match…</option>
                          {currentQuestion.matching_data.right_options.map((option: any) => (
                            <option key={option.id} value={option.text}>{option.text}</option>
                          ))}
                        </select>
                      </label>
                    ))}
                  </div>
                ) : currentQuestion.multiple_correct ? (
                  <div className="space-y-2 max-w-2xl" role="group" aria-label="Select all correct answers">
                    {currentQuestion.options.map((option: any, index: number) => {
                      const optionId = currentQuestion.optionIds?.[index];
                      if (!optionId) return null;
                      let selected: number[] = [];
                      const raw = answers[currentQuestionIndex];
                      if (typeof raw === "string") { try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) selected = parsed.map(Number); } catch { /* empty */ } }
                      const checked = selected.includes(optionId);
                      return (
                        <label key={optionId} className={`flex items-center gap-3 rounded-lg border-2 p-4 ${checked ? "border-primary bg-primary/5" : "border-gray-200 hover:border-gray-300"}`}>
                          <input type="checkbox" checked={checked} disabled={!!submittedQuestions[currentQuestionIndex]} onChange={(event) => handleMultipleAnswerDraft(optionId, event.target.checked)} />
                          <span className="font-bold text-gray-800">{String.fromCharCode(65 + index)}.</span>
                          <div className="flex-1 text-gray-800"><RichMathContent>{String(option)}</RichMathContent></div>
                        </label>
                      );
                    })}
                  </div>
                ) : currentQuestion.question_type === 'blank' ? (
                  <input
                    type="text"
                    value={typeof answers[currentQuestionIndex] === 'string' ? answers[currentQuestionIndex] as string : ''}
                    onChange={(event) => handleTextDraft(event.target.value)}
                    disabled={!!submittedQuestions[currentQuestionIndex]}
                    className="w-full max-w-2xl rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm"
                    placeholder="Type your answer"
                  />
                ) : currentQuestion.question_type === 'essay' ? (
                  <textarea
                    value={typeof answers[currentQuestionIndex] === 'string' ? answers[currentQuestionIndex] as string : ''}
                    onChange={(event) => handleTextDraft(event.target.value)}
                    disabled={!!submittedQuestions[currentQuestionIndex]}
                    rows={7}
                    className="w-full max-w-2xl rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm"
                    placeholder="Write your answer…"
                  />
                ) : currentQuestion.question_type !== 'image' && (
                  <div className="space-y-1 max-w-2xl" role="radiogroup" aria-labelledby={`public-question-${currentQuestionIndex}`}>
                    {Array.isArray(currentQuestion.options) && currentQuestion.options.map((option: any, index: number) => {
                      const letter = String.fromCharCode(65 + index);
                      const isSelected = answers[currentQuestionIndex] === index || answers[currentQuestionIndex] === letter;
                      // Verdict: server feedback first, else a real answer key
                      // (-1 = unknown, so no mark is shown - never assume A).
                      const correctIndex = currentFeedback
                        ? currentFeedback.correctIndex
                        : currentQuestion.correctAnswer >= 0 ? currentQuestion.correctAnswer : -1;
                      const isCorrect = correctIndex >= 0 && index === correctIndex;
                      const showCheck = isCorrect || (currentFeedback?.correct === true && correctIndex < 0 && isSelected);
                      const showX = isSelected && (currentFeedback
                        ? currentFeedback.correct === false
                        : (currentQuestion.correctAnswer >= 0 && !isCorrect));
                      
                      return (
                        <label key={index} className={`flex items-center p-4 rounded-lg border-2 cursor-pointer ${isSelected ? 'border-primary bg-primary/5' : 'border-gray-200 hover:border-gray-300'}`}>
                          <input
                            type="radio"
                            name={`question-${currentQuestionIndex}`}
                            value={index}
                            checked={isSelected}
                            onChange={() => handleAnswer(index)}
                            className="mr-3"
                          />
                          <span className="font-bold text-gray-800 mr-2">{letter}.</span>
                          <div className="flex-1 text-gray-800">
                            <RichMathContent>{String(option)}</RichMathContent>
                            {currentQuestion.optionImages?.[index] && (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img
                                src={resolveQuestionMediaUrl(currentQuestion.optionImages[index]) || undefined}
                                alt={`Option ${letter} illustration`}
                                loading="lazy"
                                className="mt-2 max-h-48 max-w-full rounded-md object-contain"
                              />
                            )}
                          </div>
                          {showFeedback && isStudyMode && showCheck && <CheckCircle className="w-5 h-5 text-green-500 flex-shrink-0" />}
                          {showFeedback && isStudyMode && showX && <XCircle className="w-5 h-5 text-red-500 flex-shrink-0" />}
                        </label>
                      );
                    })}
                  </div>
                )}


              {/* Correct answer: shown on open from the study payload, or
                  from the per-answer verdict after submission. */}
              {isStudyMode && showFeedback && (currentFeedback?.correct_answer || studyCorrectAnswerText) && (
                <div className="mt-6 bg-green-50 border border-green-200 p-4 rounded-xl">
                  <p className="text-sm font-medium text-green-800">
                    Correct answer: <MathText as="span">{currentFeedback?.correct_answer || studyCorrectAnswerText}</MathText>
                  </p>
                </div>
              )}

              {/* No verdict available: be honest instead of highlighting a
                  fabricated answer as correct. */}
              {isStudyMode && showFeedback && !currentFeedback && currentQuestion.correctAnswer < 0 && (
                <div className="mt-6 bg-white/80 border border-amber-200 p-4 rounded-xl">
                  <p className="text-sm text-amber-800 font-medium">
                    {isStudent
                      ? "Your answer was recorded - the correct answer will appear in this attempt's results."
                      : 'Sign in to see the correct answer and explanation for this question.'}
                  </p>
                </div>
              )}

              {/* Explanation is revealed only after the backend has graded
                  the submitted Study answer. Do not expose question payload
                  explanations before submission. */}
              {isStudyMode && submittedQuestions[currentQuestionIndex] && currentFeedback && (
                <div className="mt-8 animate-in fade-in slide-in-from-top-4 duration-500">
                  <div className="bg-white/80 border-l-4 border-blue-500 p-6 rounded-r-xl shadow-sm">
                    <div className="flex items-center gap-2 mb-3 text-blue-800">
                      <BookOpen className="w-5 h-5" />
                      <h4 className="font-bold text-lg">Explanation</h4>
                    </div>
                    {currentFeedback.explanation ? (
                      <div className="text-blue-900 leading-relaxed text-lg">
                        <RichMathContent>{currentFeedback.explanation}</RichMathContent>
                      </div>
                    ) : (
                      <p className="text-gray-600 text-sm">
                        No explanation is available for this question yet.
                      </p>
                    )}
                  </div>
                </div>
              )}



              {/* Option Selection Stats - show after answer revealed */}
              {isStudyMode && showFeedback && questionStats?.option_breakdown && questionStats.option_breakdown.length > 0 && (
                <div className="mt-6 bg-white/80 border border-gray-200 rounded-xl p-5">
                  <h4 className="font-bold text-gray-800 mb-3 text-sm">How other students answered:</h4>
                  <div className="space-y-2">
                    {currentQuestion.options?.map((opt: string, idx: number) => {
                      const letter = String.fromCharCode(65 + idx);
                      const optStat = questionStats.option_breakdown.find((o: any) => String(o.option) === String(idx) || String(o.option) === letter || String(o.option) === opt);
                      const count = optStat?.count || 0;
                      const total = questionStats.option_breakdown.reduce((sum: number, o: any) => sum + (o.count || 0), 0);
                      const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                      const isCorrectOpt = currentQuestion.correctAnswer >= 0 && idx === currentQuestion.correctAnswer;
                      return (
                        <div key={idx} className="flex items-center gap-3">
                          <span className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold ${
                            isCorrectOpt ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                          }`}>{letter}</span>
                          <div className="flex-1">
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-sm text-gray-700 truncate max-w-[250px]">{opt}</span>
                              <span className="text-xs font-medium text-gray-500">{count} ({pct}%)</span>
                            </div>
                            <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                              <div
                                className={`h-full rounded-full transition-all ${isCorrectOpt ? 'bg-green-500' : 'bg-gray-300'}`}
                                style={{ width: `${pct}%` }}
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-64 text-gray-500">
              <AlertCircle className="w-12 h-12 mb-4 opacity-20" />
              <p>Question content is unavailable.</p>
            </div>
          )}

          {/* Premium preview ends here: the API served the free preview only and
              every further question is locked behind the upgrade. */}
          {premiumPreviewLimited &&
            currentQuestionIndex === questions.length - 1 && (
              <div className="mx-2 mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-center">
                <div className="inline-flex justify-center p-3 rounded-full bg-amber-100 text-amber-600 mb-3">
                  <Lock className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 mb-1">
                  Premium Content Locked
                </h3>
                <p className="text-sm text-gray-600 max-w-md mx-auto">
                  You have completed the {limitInfo?.showing_questions ?? questions.length}-question
                  free preview. Upgrade to Ofijan Premium to access all questions in
                  this examination.
                </p>
                <Link
                  href={isStudent ? '/student/premium' : '/pricing'}
                  className="inline-block mt-4 px-6 py-2.5 bg-primary hover:bg-primary-dark text-white text-sm font-bold rounded-lg transition"
                >
                  Upgrade to Premium
                </Link>
              </div>
            )}

          {/* Action Links & Footer Navigation Buttons */}
          <div>
            <div className="flex justify-between text-sm text-gray-500 mb-6 px-2 font-medium">
              {answers[currentQuestionIndex] !== undefined && !submittedQuestions[currentQuestionIndex] && (
                <button
                  onClick={() => setAnswers({ ...answers, [currentQuestionIndex]: undefined as any })}
                  className="rounded-md px-2 py-1 text-xs font-medium text-gray-500 transition hover:bg-gray-100 hover:text-gray-800"
                >
                  Clear selected answer
                </button>
              )}
            </div>

            <div className="flex justify-between items-center pt-4 border-t border-teal-200/40">
              <button
                onClick={() => navigateToQuestion(Math.max(0, currentQuestionIndex - 1))}
                disabled={currentQuestionIndex === 0}
                className="px-6 py-2.5 rounded-lg font-bold bg-[#d1d5db] hover:bg-[#9ca3af] text-gray-800 disabled:opacity-50 transition shadow-sm"
              >
                Previous
              </button>

              <div className="flex items-center gap-2">
                {isStudyMode && !submittedQuestions[currentQuestionIndex] && (
                  <button
                    onClick={handleSubmitAnswer}
                    disabled={submittingAnswer || answers[currentQuestionIndex] === undefined || answers[currentQuestionIndex] === null}
                    className="px-5 py-2.5 rounded-lg font-bold bg-[#5c4b99] hover:bg-[#4b4276] text-white transition shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {submittingAnswer ? 'Submitting...' : 'Submit Answer'}
                  </button>
                )}
                {currentQuestionIndex === questions.length - 1 ? (
                  <button onClick={() => setShowFinishDialog(true)} disabled={isSubmittingResult} className="px-6 py-2.5 rounded-lg font-bold bg-[#5c4b99] hover:bg-[#4b4276] text-white transition shadow-md disabled:opacity-60">
                    {isSubmittingResult ? 'Submitting...' : 'Finish Exam'}
                  </button>
                ) : (
                  <button
                    onClick={() => navigateToQuestion(Math.min(questions.length - 1, currentQuestionIndex + 1))}
                    className="px-6 py-2.5 rounded-lg font-bold bg-[#5c4b99] hover:bg-[#4b4276] text-white transition shadow-md"
                  >
                    Next
                  </button>
                )}
              </div>
            </div>
          </div>
          {isStudent && currentQuestion?.id && (
            <div className="mt-6 border-t border-gray-200 pt-5">
              <QuestionDiscussion
                examId={Number(resolvedExamId)}
                questionId={Number(currentQuestion.id)}
                canParticipate={isStudent}
              />
            </div>
          )}
        </div>

        {/* Right Col - Exam Navigation Grid Panel */}
        <div className="lg:col-span-3 bg-[#e5e7eb] border border-gray-300 shadow-sm">
          <div className="bg-[#d1d5db] py-2.5 text-center border-b border-gray-300 font-bold text-gray-800 text-sm">
            Exam Navigation
          </div>
          <div className="p-3 grid grid-cols-7 gap-2 bg-[#e5e7eb]">
            {Array.from({ length: realTotalQuestions }, (_, idx) => {
              const isLocked = isGuestLimited && idx >= guestQuestionLimit;
              const isActive = currentQuestionIndex === idx;
              const isAnswered = answers[idx] !== undefined;
              const isFlagged = flagged[idx];

              let btnClass = "w-full aspect-[3/4] flex flex-col font-normal text-xs border relative transition-all overflow-hidden ";

              if (isLocked) {
                btnClass += "border-gray-300 bg-gray-100 text-gray-400 opacity-60 cursor-not-allowed justify-center items-center";
              } else if (isActive) {
                btnClass += "bg-[#e5e7eb] text-black border-2 border-gray-600 font-bold z-20 shadow-sm justify-center items-center";
              } else if (isAnswered) {
                btnClass += "border-gray-400 bg-gray-300 justify-center items-center";
              } else {
                btnClass += "bg-[#e5e7eb] text-black border-gray-300 hover:bg-gray-300 justify-center items-center";
              }

              return (
                <button
                  key={idx}
                  onClick={() =>
                    isLocked
                      ? setShowLoginModal(true)
                      : navigateToQuestion(idx)
                  }
                  className={btnClass}
                  title={
                    isLocked
                      ? premiumPreviewLimited
                        ? "Locked - upgrade to Premium to unlock all questions"
                        : "Locked - login to access all questions"
                      : undefined
                  }
                >
                  {isFlagged && (
                    <span className="absolute top-0 left-0 w-0 h-0 border-t-[8px] border-t-red-600 border-r-[8px] border-r-transparent z-30"></span>
                  )}
                  {isAnswered && !isLocked ? (
                    <>
                      <div className={`h-1/2 w-full flex items-center justify-center ${isActive ? 'bg-[#e5e7eb] text-black font-bold' : 'bg-[#e5e7eb] text-black'}`}>
                        {idx + 1}
                      </div>
                      <div className="h-1/2 w-full bg-[#6b7280]"></div>
                    </>
                  ) : (
                    <div className={`w-full h-full flex items-center justify-center ${isActive ? 'font-bold text-gray-900' : ''}`}>
                      {idx + 1}
                      {isLocked && <Lock className="w-2 h-2 ml-0.5 inline" />}
                    </div>
                  )}
                </button>
              );
            })}
          </div>
        </div>

      </div>
    </div>
    </ProtectedContent>
  );
}