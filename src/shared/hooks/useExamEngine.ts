/**
 * useExamEngine — Shared exam state machine
 *
 * Owns: exam data, questions, attempt lifecycle, answer tracking, timer, navigation.
 * Each mode (Test, Gaming, Study) owns only its presentation and mode-specific behavior.
 *
 * Data flow:
 *   apiClient → useExamEngine → mode component (UI only)
 *
 * State ownership:
 *   - exam, questions, attemptId, answers, currentQuestionIndex, timeLeft, flagged → useExamEngine
 *   - showResults, score, streak, isGameOver → mode component (mode-specific)
 */

'use client';

import { useState, useEffect, useCallback, useRef } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import type { Exam } from '@shared/lib/apiTypes';

// --- Types ---------------------------------------------------------------

/**
 * The engine's normalized question shape. Options are flattened to strings,
 * correctAnswer is the option index (from is_correct), and id is the real
 * question id (numeric). Mode components render from this shape only.
 */
export interface EngineQuestion {
  id: number;
  question: string;
  question_text: string;
  options: string[];
  type: string;
  correctAnswer?: number;
  explanation?: string;
  points: number;
  topic?: { id: number; topic_name: string } | null;
}

export interface ExamEngineState {
  /** The exam metadata */
  exam: Exam | null;
  /** Normalized questions for this exam */
  questions: EngineQuestion[];
  /** Whether data is still loading */
  isLoading: boolean;
  /** Error message if loading failed */
  error: string | null;
  /** The current attempt ID (set after startExamAttempt) */
  attemptId: string | number | null;
  /** Current question index (0-based) */
  currentQuestionIndex: number;
  /** Map of questionId → selected answer (option index or text) */
  answers: Record<number, number | string>;
  /** Seconds remaining on the timer (0 = no timer) */
  timeLeft: number;
  /** Map of questionId → flagged */
  flagged: Record<number, boolean>;
  /** Whether the attempt was submitted */
  isSubmitted: boolean;
  /** Whether the limit was exceeded (free users) */
  limitExceeded: boolean;
}

export interface ExamEngineActions {
  /** Start the exam: set phase to 'active' */
  startExam: () => void;
  /** Select an answer for a question */
  selectAnswer: (questionId: number, answer: number | string) => void;
  /** Move to the next question */
  nextQuestion: () => void;
  /** Move to the previous question */
  prevQuestion: () => void;
  /** Jump to a specific question index */
  jumpToQuestion: (index: number) => void;
  /** Toggle flag on the current question */
  toggleFlag: () => void;
  /** Clear answers, navigation, and submitted state ("Try Again") */
  resetProgress: () => void;
  /** Submit the exam (called by timer or user) */
  submitExam: () => Promise<any>;
}

export interface UseExamEngineReturn extends ExamEngineState, ExamEngineActions {
  /** The current question object */
  currentQuestion: EngineQuestion | null;
  /** Progress percentage (0-100) */
  progress: number;
  /** Number of answered questions */
  answeredCount: number;
  /** Number of flagged questions */
  flaggedCount: number;
}

export interface UseExamEngineOptions {
  /** Exam ID from the URL */
  examId: string | number;
  /** Exam mode: 'study' | 'test' | 'gaming' */
  mode: string;
  /** Timer duration in seconds. 0 = no timer. Default: exam.duration * 60 */
  timerDuration?: number;
  /** Whether to auto-submit when timer reaches 0. Default: true */
  autoSubmitOnTimeout?: boolean;
}

// --- Hook --------------------------------------------------------------------

export function useExamEngine(options: UseExamEngineOptions): UseExamEngineReturn {
  const { examId, mode, timerDuration, autoSubmitOnTimeout = true } = options;

  // -- State --
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<EngineQuestion[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [attemptId, setAttemptId] = useState<string | number | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number | string>>({});
  const [timeLeft, setTimeLeft] = useState(0);
  const [flagged, setFlagged] = useState<Record<number, boolean>>({});
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [limitExceeded, setLimitExceeded] = useState(false);

  // Ref for submit to avoid stale closures in timer
  const submitRef = useRef<() => Promise<any>>(() => Promise.resolve(null));
  const isSubmittedRef = useRef(false);

  // Keep ref in sync
  useEffect(() => {
    isSubmittedRef.current = isSubmitted;
  }, [isSubmitted]);

  // -- Data Fetching --
  useEffect(() => {
    if (!examId || !mode) return;

    const fetchExamData = async () => {
      try {
        setIsLoading(true);
        setError(null);

        // Fetch exam + questions in parallel
        const [examRes, questionsRes] = await Promise.allSettled([
          apiClient.student.getExam(examId as string),
          apiClient.student.getExamQuestions(examId as string),
        ]);

        // Handle exam
        if (examRes.status === 'fulfilled') {
          const raw = (examRes.value as any)?.data || (examRes.value as any)?.exam || examRes.value;
          const mapped: Exam = {
            ...raw,
            id: raw?.id || examId,
            name: raw?.name || raw?.exam_title || 'Unknown Exam',
            hasGamingMode: raw?.hasGamingMode ?? true,
          } as Exam;
          setExam(mapped);
        } else {
          setError(`Exam with ID ${examId} not found`);
          return;
        }

        // Handle questions
        if (questionsRes.status === 'fulfilled') {
          const qVal = (questionsRes.value as any);
          if (qVal?.error && String(qVal.error).toLowerCase().includes('limit exceeded')) {
            setLimitExceeded(true);
          }
          const rawQuestions = qVal?.data || qVal?.questions || (Array.isArray(qVal) ? qVal : []);
          if (Array.isArray(rawQuestions)) {
            const normalized = rawQuestions.map((qItem: any, index: number) => {
              const q = qItem.question || qItem;
              const rawOptions = q.options || qItem.options || [];
              const normalizedOptions = Array.isArray(rawOptions)
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : [];
              
              let correctIndex = -1;
              if (Array.isArray(rawOptions)) {
                correctIndex = rawOptions.findIndex((opt: any) =>
                  opt && typeof opt === 'object' &&
                  (opt.is_correct === true || opt.is_correct === 1 || opt.is_correct === '1' ||
                   String(opt.is_correct).toLowerCase() === 'true'));
              }

              return {
                id: Number(q.id || qItem.id || index + 1),
                question_text: String(q.question_text || q.question || 'No question text'),
                question: String(q.question_text || q.question || 'No question text'),
                options: normalizedOptions,
                type: q.question_type || q.type || 'multiple-choice',
                correctAnswer: correctIndex >= 0
                  ? correctIndex
                  : (q.correct_answer !== undefined ? q.correct_answer : (q.correctAnswer ?? undefined)),
                explanation: q.explanation || qItem.explanation || undefined,
                points: Number(q.points || 1),
                topic: q.topic || qItem.question?.topic || undefined,
              };
            });
            setQuestions(normalized);
          }
        }

        // Start attempt
        try {
          const attemptRes = await apiClient.student.startExamAttempt(examId as string, { mode: mode as any });
          const rawAttempt = (attemptRes as any)?.data ?? (attemptRes as any);
          if (rawAttempt) setAttemptId(String(rawAttempt));
        } catch {
          // Some modes don't require starting an attempt separately
        }
      } catch {
        setError('Failed to load exam data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchExamData();
  }, [examId, mode]);

  // -- Timer --
  useEffect(() => {
    if (!autoSubmitOnTimeout || timeLeft <= 0 || isSubmitted) return;

    const timer = setTimeout(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          // Auto-submit on timeout
          submitRef.current();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearTimeout(timer);
  }, [timeLeft, isSubmitted, autoSubmitOnTimeout]);

  // -- Initialize timer when exam is active --
  const startExam = useCallback(() => {
    const duration = timerDuration ?? (exam?.duration ? exam.duration * 60 : 0);
    if (duration > 0) {
      setTimeLeft(duration);
    }
  }, [timerDuration, exam]);

  // -- Navigation --
  const nextQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) => Math.min(prev + 1, questions.length - 1));
  }, [questions.length]);

  const prevQuestion = useCallback(() => {
    setCurrentQuestionIndex((prev) => Math.max(prev - 1, 0));
  }, []);

  const jumpToQuestion = useCallback((index: number) => {
    if (index >= 0 && index < questions.length) {
      setCurrentQuestionIndex(index);
    }
  }, [questions.length]);

  // -- Answer Selection --
  const selectAnswer = useCallback((questionId: number, answer: number | string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answer }));
  }, []);

  // -- Flag --
  const toggleFlag = useCallback(() => {
    const q = questions[currentQuestionIndex];
    if (q) {
      setFlagged((prev) => ({ ...prev, [q.id]: !prev[q.id] }));
    }
  }, [questions, currentQuestionIndex]);

  // -- Reset ("Try Again") --
  const resetProgress = useCallback(() => {
    setAnswers({});
    setCurrentQuestionIndex(0);
    setFlagged({});
    setIsSubmitted(false);
    isSubmittedRef.current = false;
  }, []);

  // -- Submit --
  const submitExam = useCallback(async () => {
    if (isSubmittedRef.current) return null;
    setIsSubmitted(true);
    isSubmittedRef.current = true;

    if (!attemptId) return null;

    try {
      const answerPayload = Object.entries(answers).map(([qId, ans]) => ({
        question_id: Number(qId),
        selected_option_id: typeof ans === 'number' ? ans : undefined,
        answer_text: typeof ans === 'string' ? ans : undefined,
      }));

      const result = await apiClient.student.submitAnswers(attemptId as string, {
        answers: answerPayload,
        time_taken: exam?.duration ? exam.duration * 60 - timeLeft : 0,
      });
      return result;
    } catch {
      return null;
    }
  }, [attemptId, answers, exam, timeLeft, isSubmitted]);

  // Keep submitRef current
  useEffect(() => {
    submitRef.current = submitExam;
  }, [submitExam]);

  // -- Derived --
  const currentQuestion = questions[currentQuestionIndex] ?? null;
  const progress = questions.length > 0 ? ((currentQuestionIndex + 1) / questions.length) * 100 : 0;
  const answeredCount = Object.keys(answers).length;
  const flaggedCount = Object.values(flagged).filter(Boolean).length;

  return {
    // State
    exam,
    questions,
    isLoading,
    error,
    attemptId,
    currentQuestionIndex,
    answers,
    timeLeft,
    flagged,
    isSubmitted,
    limitExceeded,
    // Actions
    startExam,
    selectAnswer,
    nextQuestion,
    prevQuestion,
    jumpToQuestion,
    toggleFlag,
    resetProgress,
    submitExam,
    // Derived
    currentQuestion,
    progress,
    answeredCount,
    flaggedCount,
  };
}
