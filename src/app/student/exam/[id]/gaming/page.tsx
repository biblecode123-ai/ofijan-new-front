"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import { apiClient } from '@shared/lib/apiClient';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import StudentLayout from '@shared/components/StudentLayout';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  clearExamAutosave,
  submitRejectionMessage,
  loadExamAutosave,
  resolveExamDeadline,
  restoreAnswers,
} from '@shared/lib/examAutosave';
import {
  attemptCheckMissing,
  correctOptionText,
  gradeAgainstServerKey,
  parseGamingAnswerCheck,
  parseServerAnswerCheck,
  scoreGamingAnswer,
  type GamingPoints,
  type GamingVerdict,
} from '@shared/lib/gamingScore';
import { toSyncAnswers } from '@shared/lib/answerSync';
import { browserStorage, useAutosaveWriter, useDeadlineCountdown, useServerAnswerSync } from '@apps/exams/hooks/useExamSession';
import GameScreen, { GameScreenSkeleton, GameUnavailable } from '@apps/exams/components/gaming/GameScreen';

const AUTOSAVE_MODE = 'gaming';

/** The verdict + points recorded for one answered question. */
type ScoredAnswer = GamingPoints & {
  verdict: GamingVerdict;
  /** The correct option's text from the server's check (when it gave one). */
  correctAnswer?: string | null;
  explanation?: string | null;
};

/** Give up on the server's verdict after this long and say "Answer recorded". */
const CHECK_TIMEOUT_MS = 10_000;

const optionsFor = (q: { type: string; options?: string[] }): string[] =>
  q.type === 'true_false' ? ['true', 'false'] : (q.options ?? []);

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

interface GameState {
  score: number;
  streak: number;
  level: number;
  timeBonus: number;
  achievements: string[];
}

const GamingMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;

  /**
   * A completed quiz blocks re-entry (backend QUIZ_ALREADY_COMPLETED /
   * once-only quiz guard). Instead of dumping the student back on the exam
   * list, send them to their existing attempt's result page — the same place
   * the /quizzes list's "View Result" button lands.
   */
  const redirectToQuizResult = async () => {
    try {
      const attemptsRes = (await apiClient.student.getExamAttempts()) as any;
      const attempts: any[] = attemptsRes?.data || attemptsRes || [];
      const target = attempts
        .filter((a) => Number(a.exam_id) === Number(examId) && a.status === 'completed')
        .sort((a, b) => Number(b.id) - Number(a.id))[0];
      if (target?.id) {
        router.push(`/attempts/${target.id}/result`);
        return;
      }
    } catch {
      // No attempt found / fetch failed — fall through to the quiz list.
    }
    router.push('/quizzes');
  };
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    streak: 0,
    level: 1,
    timeBonus: 0,
    achievements: []
  });
  /** Epoch ms when time runs out; null = no time limit / not resolved yet. */
  const [deadline, setDeadline] = useState<number | null>(null);
  /** Length of the attempt's time window in SECONDS (time-bonus baseline). */
  const [totalSeconds, setTotalSeconds] = useState(0);
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  /** Verdict + points per answered question id (so a refresh can't re-score). */
  const [scored, setScored] = useState<Record<number, ScoredAnswer>>({});
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [completing, setCompleting] = useState(false);
  const completingRef = useRef(false);
  /** Waiting for the server's verdict on the current answer. */
  const [checking, setChecking] = useState(false);
  const checkingRef = useRef(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);

  useEffect(() => {
    const initializeGamingExam = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // A plan-gated exam surfaces here as an error message from the
          // (both-gated) detail endpoints — show the upgrade gate, not a
          // silent redirect.
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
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
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'gaming' }) as any;
        if (attemptRes && attemptRes.attempt) {
          // Fetch questions BEFORE arming the attempt/timer: a timer that ran
          // before the questions arrived could auto-submit an empty set. The
          // countdown itself is armed in the restore effect below, anchored to
          // the SERVER's expires_at when available (exam.total_time is
          // unit-ambiguous: minutes for academic exams, seconds for legacy
          // quiz categories).
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          setQuestions((questionsRes.data as Question[]) || []);
          setLimitInfo((questionsRes as any)?.limit_info || null);
          setAttempt(attemptRes.attempt as ExamAttempt);
        } else {
          const startErr = attemptRes?.error;
          const startMsg = startErr instanceof Error ? startErr.message : String(startErr?.message || startErr || '');
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(startMsg)) {
            setPremiumLocked(true);
            return;
          }
          // The quiz isn't open (not started yet, closed or hidden): say so
          // and go back to the quiz list rather than bouncing silently.
          if (attemptRes?.quiz_unavailable) {
            toast.error(String(attemptRes.message || 'This quiz is not open right now.'));
            router.push('/quizzes');
            return;
          }
          // Quiz already completed (or once-only limit reached): route to the
          // recorded attempt's result page, never start a fresh attempt.
          if (attemptRes?.already_completed) {
            const existingId = attemptRes?.existing_attempt?.id;
            if (existingId) {
              router.push(`/attempts/${existingId}/result`);
            } else {
              await redirectToQuizResult();
            }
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
        // Belt & suspenders: if the (fallback) start still surfaces the
        // once-only/completed guard, land on the result page as well.
        if (/already completed this quiz|only attempt this quiz once/i.test(msg)) {
          await redirectToQuizResult();
          return;
        }
        const code = String((error as { code?: string })?.code || '');
        if (['QUIZ_NOT_STARTED', 'QUIZ_EXPIRED', 'QUIZ_NOT_AVAILABLE', 'NO_QUESTIONS'].includes(code)) {
          toast.error(msg || 'This quiz is not open right now.');
          router.push('/quizzes');
          return;
        }
        router.push('/student/exam');
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      initializeGamingExam();
    }
  }, [examId, router]);

  // Restore this attempt's progress saved on this device, then arm the
  // timer — only once the attempt, its questions and the user are known.
  useEffect(() => {
    if (autosaveReady || authLoading || !attempt || !exam || questions.length === 0) return;
    const saved = loadExamAutosave(
      browserStorage(),
      { examId, mode: AUTOSAVE_MODE, userId, attemptId: attempt.id },
      Date.now(),
    );
    if (saved) {
      const ids = questions.map((q) => q.id);
      setAnswers(restoreAnswers<string>(saved.answers, ids));
      setCurrentQuestionIndex(Math.min(saved.currentIndex, questions.length - 1));
      const extra = saved.extra as { gameState?: GameState; scored?: Record<string, ScoredAnswer> } | undefined;
      if (extra?.gameState && typeof extra.gameState.score === 'number') {
        setGameState({ ...extra.gameState, achievements: Array.isArray(extra.gameState.achievements) ? extra.gameState.achievements : [] });
      }
      if (extra?.scored && typeof extra.scored === 'object') {
        const valid = new Set(ids.map(String));
        const restoredScored: Record<number, ScoredAnswer> = {};
        for (const [k, v] of Object.entries(extra.scored)) {
          if (valid.has(k) && v && typeof v === 'object') restoredScored[Number(k)] = v;
        }
        setScored(restoredScored);
      }
    }
    const now = Date.now();
    const nextDeadline = resolveExamDeadline({
      durationMinutes: exam.duration,
      serverExpiresAt: attempt.expires_at,
      savedDeadline: saved?.deadline ?? null,
      now,
    });
    setDeadline(nextDeadline);
    // Time-bonus baseline in seconds: the attempt's server window when known,
    // otherwise the exam duration (minutes) converted to seconds.
    const startMs = Date.parse(String(attempt.start_time ?? ''));
    const endMs = Date.parse(String(attempt.expires_at ?? ''));
    const windowSeconds = Number.isFinite(startMs) && Number.isFinite(endMs) && endMs > startMs
      ? Math.round((endMs - startMs) / 1000)
      : 0;
    setTotalSeconds(nextDeadline === null ? 0 : windowSeconds || Number(exam.duration) * 60);
    setAutosaveReady(true);
  }, [autosaveReady, authLoading, attempt, exam, questions, examId, userId]);

  useAutosaveWriter(
    autosaveReady && !completed && !!attempt,
    attempt ? { examId, mode: AUTOSAVE_MODE, userId, attemptId: attempt.id } : null,
    {
      answers,
      currentIndex: currentQuestionIndex,
      deadline,
      extra: { gameState, scored },
    },
  );

  // Save each locked-in answer to the server while the game runs (the device
  // copy above stays the fallback; the final submit still sends all).
  const syncAnswers = useMemo(
    () => toSyncAnswers(questions.filter((q) => scored[q.id]), answers),
    [questions, scored, answers],
  );
  const syncStatus = useServerAnswerSync({
    attemptId: attempt?.id,
    answers: syncAnswers,
    enabled: autosaveReady && !completed && !completing && !!attempt && userId !== null,
  });

  // Time-up auto-submit goes through a ref inside the hook, so it always
  // submits the LATEST answers.
  const secondsLeft = useDeadlineCountdown(deadline, autosaveReady && !completed, () => {
    void handleCompleteGaming();
  });

  const handleAnswerSelect = (questionId: number, answer: string) => {
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer
    }));
  };

  const currentResult: ScoredAnswer | undefined = questions[currentQuestionIndex]
    ? scored[questions[currentQuestionIndex].id]
    : undefined;
  const showResult = !!currentResult;

  const handleSubmitAnswer = async () => {
    const currentQuestion = questions[currentQuestionIndex];
    if (!currentQuestion || scored[currentQuestion.id] || checkingRef.current) return;
    const answer = answers[currentQuestion.id];
    if (!answer) return;
    checkingRef.current = true;
    setChecking(true);

    // Capture the clock and streak at the moment the answer is locked in.
    const secondsRemaining = secondsLeft ?? 0;
    const streakBefore = gameState.streak;
    const options = optionsFor(currentQuestion);

    // The verdict comes from the server, which grades the answer against
    // this attempt and keeps the first answer to each question. During a
    // quiz it returns only right or wrong; the correct answer shows on the
    // results page after submitting. Any failure (offline, rate limit,
    // timeout) leaves it 'unknown': "Answer recorded", never a fake "Wrong!".
    let verdict: GamingVerdict = 'unknown';
    let correctAnswer: string | null = null;
    let explanation: string | null = null;
    if (userId !== null && attempt) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), CHECK_TIMEOUT_MS);
      const optIndex = options.indexOf(answer);
      const selectedOptionId = optIndex >= 0 ? currentQuestion.optionIds?.[optIndex] : undefined;
      try {
        const res = await apiClient.student.checkGamingAnswer(
          attempt.id,
          {
            question_id: currentQuestion.id,
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : { answer_text: answer }),
          },
          { signal: controller.signal },
        );
        const check = parseGamingAnswerCheck(res);
        verdict = check.verdict;
        explanation = check.explanation;
        correctAnswer = check.correctAnswer ? correctOptionText(check.correctAnswer, options) ?? check.correctAnswer : null;
        // Already answered (another tab or a refresh): show the answer the
        // server kept, not the one picked just now.
        if (check.alreadyAnswered) {
          const keptIndex = check.selectedOptionId !== null
            ? (currentQuestion.optionIds ?? []).indexOf(check.selectedOptionId)
            : -1;
          const kept = keptIndex >= 0 ? options[keptIndex] : check.selectedAnswer;
          if (kept) setAnswers(prev => ({ ...prev, [currentQuestion.id]: kept }));
        }
      } catch (err) {
        // A backend without the attempt check yet answers 404 or 405: use
        // the practice check there (never reached once the backend is updated).
        if (attemptCheckMissing((err as { status?: number })?.status)) {
          try {
            const res = await apiClient.student.checkPracticeAnswer(currentQuestion.id, answer, { signal: controller.signal });
            const check = parseServerAnswerCheck(res);
            verdict = gradeAgainstServerKey(answer, options, check.correctAnswer);
            if (verdict !== 'unknown') {
              correctAnswer = correctOptionText(check.correctAnswer, options);
              explanation = check.explanation;
            }
          } catch {
            verdict = 'unknown';
          }
        } else {
          verdict = 'unknown';
        }
      } finally {
        clearTimeout(timer);
      }
    }

    // Only a correct verdict earns points.
    const points = scoreGamingAnswer({
      verdict,
      points: currentQuestion.points,
      streak: streakBefore,
      secondsRemaining,
      totalSeconds,
    });
    setScored(prev => ({ ...prev, [currentQuestion.id]: { verdict, ...points, correctAnswer, explanation } }));

    setGameState(prev => {
      const newStreak = verdict === 'correct' ? prev.streak + 1 : verdict === 'wrong' ? 0 : prev.streak;
      const newScore = prev.score + points.totalPoints;
      const newLevel = Math.floor(newScore / 100) + 1;

      return {
        ...prev,
        score: newScore,
        streak: newStreak,
        level: newLevel,
        timeBonus: prev.timeBonus + points.timeBonus
      };
    });
    checkingRef.current = false;
    setChecking(false);
  };

  const handleNextQuestion = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(prev => prev + 1);
    } else {
      handleCompleteGaming();
    }
  };

  const handleCompleteGaming = async () => {
    if (!attempt || completingRef.current || completed) return;
    // Never submit before the questions exist (that sent an empty set).
    if (questions.length === 0) return;
    completingRef.current = true;
    setCompleting(true);
    setSubmitError(null);
    
    try {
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
        time_taken: totalSeconds > 0 && secondsLeft !== null
          ? Math.max(0, totalSeconds - secondsLeft)
          : (() => {
              const startedMs = Date.parse(String(attempt.start_time ?? ''));
              return Number.isFinite(startedMs) ? Math.max(0, Math.round((Date.now() - startedMs) / 1000)) : 0;
            })(),
      });
      const rejection = submitRejectionMessage(finishRes);
      if (rejection) throw new Error(rejection);
      setCompleted(true);
      clearExamAutosave(browserStorage(), { examId, mode: AUTOSAVE_MODE, userId });

      // Redirect to results
      router.push(`/student/exam/${examId}/results`);
    } catch (err) {
      // Gaming session completion failed — say so and keep the answers
      // (in memory and on this device) so the student can retry.
      const detail = err instanceof Error && err.message ? err.message : 'Please check your connection and try again.';
      setSubmitError(detail);
      toast.error('Your game was not submitted', {
        description: `${detail} Your answers are saved on this device — press Complete Game to try again.`,
      });
    } finally {
      completingRef.current = false;
      setCompleting(false);
    }
  };

  if (loading) {
    return (
      <StudentLayout>
        <GameScreenSkeleton />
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
        <GameUnavailable />
      </StudentLayout>
    );
  }

  // Guests are limited to the first `question_limit` questions (backend
  // limit_info: "Showing 10 of 51 questions. Register to access all"). Show the
  // real total.
  const realTotalQuestions =
    Number(limitInfo?.total_questions) > 0
      ? Number(limitInfo?.total_questions)
      : questions.length;

  return (
    <StudentLayout>
      <GameScreen
        title={exam.name}
        questions={questions}
        currentIndex={currentQuestionIndex}
        totalQuestions={realTotalQuestions}
        answers={answers}
        scored={scored}
        score={gameState.score}
        streak={gameState.streak}
        timeBonusTotal={gameState.timeBonus}
        secondsLeft={secondsLeft}
        noTimeLimit={deadline === null && autosaveReady}
        totalSeconds={totalSeconds}
        checking={checking}
        completing={completing}
        submitError={completed ? null : submitError}
        syncStatus={syncStatus}
        onSelect={handleAnswerSelect}
        onCheck={() => void handleSubmitAnswer()}
        onNext={handleNextQuestion}
      />
    </StudentLayout>
  );
};

export default GamingMode;
