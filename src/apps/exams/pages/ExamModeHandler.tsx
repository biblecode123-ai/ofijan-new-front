"use client";

import { useAuth } from "@shared/contexts/AuthContext";
import React, { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import { Clock, BookOpen, CheckCircle, XCircle, AlertCircle, Play, RotateCcw, Flag, UserPlus, LogIn } from 'lucide-react';
import { StartAttemptRequest, StartAttemptResponse, ExamAttempt } from "@shared/lib/apiTypes";
import { apiClient } from "@shared/lib/apiClient";
import { trackExamComplete, trackExamStart } from "@shared/lib/analytics";
import StudentLayout from '@shared/components/StudentLayout';
import MathText from '@shared/components/MathText';
import Loader from '@shared/components/Loader';
import DiagnosticDashboard from '@apps/exams/components/DiagnosticDashboard';
import FinishExamDialog from '@apps/exams/components/FinishExamDialog';
import StudyModeMissedQuestionDialog, { type StudyModeMissedQuestion } from '@apps/exams/components/StudyModeMissedQuestionDialog';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import { formatClock, useDeadlineCountdown } from '@apps/exams/hooks/useExamSession';
import { countUnanswered, hasTimeLimit, resolveExamDeadline } from '@shared/lib/examAutosave';

/** Instruction payload — "what the student should do" (student-visible content). */
interface InstructionItem {
  id: number;
  content: string;
  type?: string;
  order_index?: number;
}

interface Question {
  id: number;
  question: string;
  type: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: Array<number | undefined>;
  explanation?: string;
  courseName?: string;
  topicName?: string;
  difficulty?: string;
  bloomLevel?: string;
  points: number;
  /** Question-scoped instructions (optional). */
  instructions?: InstructionItem[];
  /** Passage this question is derived from (same object for every sibling question). */
  passage?: {
    id: number;
    title?: string | null;
    content: string;
    instructions?: InstructionItem[];
  } | null;
  // SECURITY: Student-facing questions NEVER contain answer keys
  // Correctness is determined server-side upon answer submission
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
  description?: string;
}

interface ExamModeHandlerProps {
  examId: string;
  mode: string;
}

/** Universal instruction block — renders only instructions actually defined for this scope. */
const InstructionBlock: React.FC<{ instructions?: InstructionItem[] }> = ({ instructions }) => {
  const items = (instructions ?? []).filter((i) => i && i.content && i.content.trim());
  if (items.length === 0) return null;
  return (
    <div className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-4 space-y-2">
      {items.map((i) => (
        <div key={i.id} className="flex gap-2 text-sm text-blue-900">
          <BookOpen className="w-4 h-4 mt-0.5 shrink-0" />
          <MathText>{i.content}</MathText>
        </div>
      ))}
    </div>
  );
};

/**
 * Passage panel — rendered ONCE above every question derived from it.
 * The same passage object arrives on each sibling question, so this stays
 * collapsible (default expanded) instead of duplicating full text per question.
 */
const PassagePanel: React.FC<{
  passage: NonNullable<Question['passage']>;
  expanded: boolean;
  onToggle: () => void;
}> = ({ passage, expanded, onToggle }) => (
  <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl shadow-sm overflow-hidden">
    <button
      onClick={onToggle}
      className="w-full flex items-center justify-between px-6 py-4 text-left"
    >
      <span className="flex items-center gap-2 text-sm font-semibold text-amber-900">
        <BookOpen className="w-4 h-4" />
        {passage.title ? `Passage: ${passage.title}` : 'Passage'}
      </span>
      <span className="text-xs font-medium text-amber-700">{expanded ? 'Hide passage' : 'Show passage'}</span>
    </button>
    {expanded && (
      <div className="px-6 pb-5 space-y-3">
        {(passage.instructions ?? [])
          .filter((i) => i && i.content && i.content.trim())
          .map((i) => (
            <div key={`pi-${i.id}`} className="text-sm font-medium text-amber-900">
              <MathText>{i.content}</MathText>
            </div>
          ))}
        <MathText as="div" className="text-gray-800 leading-relaxed whitespace-pre-wrap">
          {passage.content}
        </MathText>
      </div>
    )}
  </div>
);

const ExamModeHandler: React.FC<ExamModeHandlerProps> = ({ examId, mode }) => {
  const router = useRouter();
  const { user } = useAuth();
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Exam state
  const [examState, setExamState] = useState<'loading' | 'instructions' | 'active' | 'paused' | 'completed'>('loading');
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<{ [key: number]: number | string }>({});
  /** Epoch ms when time runs out; null = no time limit. */
  const [deadline, setDeadline] = useState<number | null>(null);
  const submittingRef = useRef(false);
  const [submitting, setSubmitting] = useState(false);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  const [flagged, setFlagged] = useState<{ [key: number]: boolean }>({});
  const [showResults, setShowResults] = useState(false);
  const [attemptId, setAttemptId] = useState<string | null>(null);
  // Passage collapse state (undefined = expanded by default)
  const [expandedPassages, setExpandedPassages] = useState<{ [key: number]: boolean }>({});
  // Count distinct incorrect questions in this Study Mode attempt.
  const [missedQuestions, setMissedQuestions] = useState<StudyModeMissedQuestion[]>([]);
  const [showStudyMissDialog, setShowStudyMissDialog] = useState(false);
  const [showStudyMissDetails, setShowStudyMissDetails] = useState(false);
  const [dontShowStudyMissAgain, setDontShowStudyMissAgain] = useState(false);
  const checkedStudyQuestionIds = useRef<Set<number>>(new Set());
  const missedStudyQuestionsRef = useRef<StudyModeMissedQuestion[]>([]);
  const lastStudyMissPromptCount = useRef(0);
  const studyAnswerTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const GUEST_LIMIT = 10;
  const isGuest = !user;
  const hasReachedLimit = isGuest && currentQuestionIndex >= GUEST_LIMIT;

  useEffect(() => {
    const fetchExamData = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          setError(`Exam with ID ${examId} not found`);
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // RESULTS VIEW: /student/exam/{id}/results renders the completed
        // attempt's review. It must NEVER start an attempt — doing so 422s
        // (QUIZ_ALREADY_COMPLETED) and spams the backend. Locate the latest
        // completed attempt for this exam instead.
        if (mode === 'results') {
          const attemptsRes = await apiClient.student.getExamAttempts();
          const attempts = (attemptsRes?.data ?? attemptsRes ?? []) as any[];
          const latestCompleted = attempts
            .filter((a) => String(a.exam_id) === String(examId) && a.status === 'completed')
            .sort((a, b) => new Date(b.end_time ?? 0).getTime() - new Date(a.end_time ?? 0).getTime())[0];
          if (latestCompleted) {
            setAttemptId(String(latestCompleted.id));
            setExamState('completed');
            setShowResults(true);
          } else {
            setError('No completed attempt found for this exam.');
          }
          return;
        }
        
        // Fetch questions for this exam
        const questionsRes = await apiClient.student.getExamQuestions(examId);
        if (questionsRes.data) {
          // Limit to 10 questions for guest users
          const allQuestions = questionsRes.data as unknown as Question[];
          setQuestions(isGuest ? allQuestions.slice(0, GUEST_LIMIT) : allQuestions);
        }
        
        // Start exam attempt
        const attemptRes = await apiClient.student.startExamAttempt(examId, { mode: mode as 'study' | 'test' | 'gaming' });
        if ((attemptRes as any).success && (attemptRes as any).data) {
          setAttemptId(String((attemptRes as any).data));
        }
        
        setExamState('instructions');
        
      } catch (err) {
        setError('Failed to load exam data');
      } finally {
        setLoading(false);
      }
    };

    if (examId && mode) {
      fetchExamData();
    }
  }, [examId, mode]);

  // Timer for timed modes. The deadline is fixed when the exam starts and
  // time-up goes through a ref inside the hook, so the auto-submit always
  // sends the LATEST answers (the old interval captured the answers from the
  // moment the exam started — usually none). Duration 0/missing = no time
  // limit: no countdown and no instant auto-submit.
  const timeLeft = useDeadlineCountdown(
    deadline,
    examState === 'active' && mode !== 'study' && questions.length > 0,
    () => {
      void handleSubmitExam();
    },
  );

  const handleStartExam = () => {
    trackExamStart(examId, exam?.name, mode ?? undefined, attemptId ?? undefined);
    setDeadline(mode === 'study' ? null : resolveExamDeadline({ durationMinutes: exam?.duration, now: Date.now() }));
    setExamState('active');
  };

  const handleAnswerSelect = async (questionId: number, answer: number | string) => {
    setAnswers(prev => ({ ...prev, [questionId]: answer }));
    if (mode !== 'study' || checkedStudyQuestionIds.current.has(questionId)) return;
    checkedStudyQuestionIds.current.add(questionId);
    const question = questions.find((item) => item.id === questionId);
    if (!question) return;
    const selectedAnswer = typeof answer === 'number' ? String(question.options?.[answer] ?? '') : String(answer);
    let shouldPauseForInsight = false;
    try {
      // Existing practice-answer endpoint reveals the key only after the student's answer.
      const response: any = await apiClient.student.checkPracticeAnswer(questionId, selectedAnswer);
      const result = response?.data?.data ?? response?.data ?? response;
      const correctAnswer = String(result?.correctAnswer ?? result?.correct_answer ?? result?.answer ?? '').trim();
      const normalize = (value: unknown) => String(value ?? '').replace(/^\s*[A-D]\s*[-.)]\s*/i, '').replace(/\s+/g, ' ').trim().toLocaleLowerCase();
      const selectedNormalized = normalize(selectedAnswer);
      const correctNormalized = normalize(correctAnswer);
      const optionIndex = typeof answer === 'number' ? answer : -1;
      const selectedLabel = optionIndex >= 0 ? String.fromCharCode(65 + optionIndex) : '';
      const isCorrect = Boolean(correctNormalized) && (
        selectedNormalized === correctNormalized ||
        normalize(selectedLabel) === correctNormalized ||
        normalize(selectedLabel + '. ' + selectedAnswer) === correctNormalized
      );
      if (!isCorrect && correctAnswer && normalize(correctAnswer) !== 'not specified') {
        const missed: StudyModeMissedQuestion = {
          questionId,
          questionText: question.question,
          selectedAnswer,
          correctAnswer,
          explanation: String(result?.explanation ?? ''),
          courseName: question.courseName,
          learningArea: question.topicName || question.courseName,
          bloomLevel: question.bloomLevel,
          difficulty: question.difficulty,
        };
        if (!missedStudyQuestionsRef.current.some((item) => item.questionId === questionId)) {
          const next = [...missedStudyQuestionsRef.current, missed];
          missedStudyQuestionsRef.current = next;
          setMissedQuestions(next);
          if (next.length >= 3 && next.length % 3 === 0 &&
              next.length > lastStudyMissPromptCount.current && !dontShowStudyMissAgain) {
            lastStudyMissPromptCount.current = next.length;
            shouldPauseForInsight = true;
            setShowStudyMissDialog(true);
            setShowStudyMissDetails(false);
          }
        }
      }
    } catch {
      // An unavailable verdict never blocks studying or discards the answer.
    }
    if (studyAnswerTimer.current) clearTimeout(studyAnswerTimer.current);
    if (!shouldPauseForInsight) {
      studyAnswerTimer.current = setTimeout(() => {
        if (!showStudyMissDialog && currentQuestionIndex < questions.length - 1) {
          setCurrentQuestionIndex((previous) => Math.min(previous + 1, questions.length - 1));
        }
      }, 2000);
    }
  };

  const handleContinueAfterStudyInsight = () => {
    setShowStudyMissDialog(false);
    setShowStudyMissDetails(false);
    if (studyAnswerTimer.current) clearTimeout(studyAnswerTimer.current);
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex((previous) => Math.min(previous + 1, questions.length - 1));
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

  const handleFlagQuestion = () => {
    const questionId = questions[currentQuestionIndex]?.id;
    if (questionId) {
      setFlagged(prev => ({
        ...prev,
        [questionId]: !prev[questionId]
      }));
    }
  };

  const handleSubmitExam = async () => {
    if (!attemptId || submittingRef.current) return;
    // Never submit before the questions exist (that sent an empty set).
    if (questions.length === 0) return;
    submittingRef.current = true;
    setSubmitting(true);
    
    try {
      
      // Submit answers — one request per answer with the REAL option id
      // (never an index) plus the option text so the backend can score it.
      const payload = questions
        .map((q) => {
          const answer = answers[q.id];
          if (answer === undefined) return null;
          const optIndex = typeof answer === 'number' ? answer : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            attempt_id: Number(attemptId),
            question_id: q.id,
            selected_option: optIndex >= 0 ? (q.options?.[optIndex] ?? undefined) : undefined,
            answer_text: optIndex >= 0 ? undefined : String(answer),
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
          };
        })
        .filter(Boolean);
      const submitRes = await apiClient.student.submitAnswers(Number(attemptId), payload);
      
      if (submitRes.success) {
        trackExamComplete(examId, undefined, questions.length, undefined, attemptId ?? undefined);
        setShowFinishDialog(false);
        setExamState('completed');
        setShowResults(true);
      } else {
        throw new Error(String(submitRes.error || 'Failed to submit exam'));
      }
    } catch (err) {
      // Stay on the exam with the answers intact so the student can retry.
      setShowFinishDialog(false);
      toast.error('Your exam was not submitted', {
        description: `${err instanceof Error && err.message ? err.message : 'Please check your connection'} — your answers are still here, press Finish exam to try again.`,
      });
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };


  // SECURITY: Scoring is done server-side. The client does NOT calculate correctness.
  // The server returns the score after submission via the attempt result API.

  const renderInstructions = () => (
    <div className="max-w-2xl mx-auto">
      <div className="bg-white rounded-xl shadow-sm p-8">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Exam Instructions</h2>
        
        <div className="space-y-4 text-gray-700 mb-8">
          <div>
            <strong>Mode:</strong> {mode === 'test' ? 'Test Mode' : mode === 'study' ? 'Study Mode' : mode === 'gaming' ? 'Gaming Mode' : 'Real Exam Mode'}
          </div>
          <div>
            <strong>Total Questions:</strong> {questions.length}
          </div>
          <div>
            <strong>Duration:</strong> {hasTimeLimit(exam?.duration) ? `${exam?.duration} minutes` : 'No time limit'}
          </div>
          {mode !== 'study' && hasTimeLimit(exam?.duration) && (
            <div>
              <strong>Time Limit:</strong> Strict timing enforced
            </div>
          )}
          <div>
            <strong>Navigation:</strong> You can navigate between questions
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-8">
          <h3 className="font-semibold text-blue-900 mb-2">Mode Specific Instructions:</h3>
          {mode === 'test' && (
            <p className="text-blue-800">
              Complete all questions within the time limit. You'll see your results immediately after submission.
            </p>
          )}
          {mode === 'study' && (
            <p className="text-blue-800">
              Learn at your own pace without time pressure. You'll get immediate feedback after each answer.
            </p>
          )}
          {mode === 'gaming' && (
            <p className="text-blue-800">
              Enjoy a gamified experience with points and achievements. Have fun while learning!
            </p>
          )}
          {mode === 'real-exam' && (
            <p className="text-blue-800">
              This is an official exam simulation. Strict conditions apply, and you'll only see your score at the end.
            </p>
          )}
        </div>

        <button
          onClick={handleStartExam}
          className="w-full bg-primary text-white py-4 rounded-lg font-semibold hover:bg-primary/90 transition-colors"
        >
          Start Exam
        </button>
      </div>
    </div>
  );

  const renderQuestion = () => {
    if (hasReachedLimit) {
      return (
        <div className="max-w-md mx-auto bg-white rounded-xl shadow-sm p-8 text-center">
          <div className="w-16 h-16 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertCircle className="w-8 h-8" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">You've reached your free guest limit!</h2>
          <p className="text-gray-600 mb-8">
            Create a free Ofijan account to unlock full access to free exams and track your learning progress.
          </p>
          <div className="space-y-3">
            <button
              onClick={() => router.push('/register')}
              className="w-full flex items-center justify-center gap-2 bg-primary text-white py-3 rounded-lg font-semibold hover:bg-primary/90 transition"
            >
              <UserPlus className="w-5 h-5" />
              Create Free Account
            </button>
            <button
              onClick={() => router.push('/login')}
              className="w-full flex items-center justify-center gap-2 bg-white text-primary border-2 border-primary py-3 rounded-lg font-semibold hover:bg-primary/5 transition"
            >
              <LogIn className="w-5 h-5" />
              Login
            </button>
          </div>
        </div>
      );
    }

    const question = questions[currentQuestionIndex];
    if (!question) return null;

    const userAnswer = answers[question.id];
    const isAnswered = userAnswer !== undefined;

    return (
      <div className="max-w-4xl mx-auto">
        {/* Question Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-500">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              {flagged[question.id] && (
                <div className="flex items-center gap-1 text-orange-600">
                  <Flag className="w-4 h-4" />
                  <span className="text-sm">Flagged</span>
                </div>
              )}
            </div>
            
            {mode !== 'study' && (
              <div className="flex items-center gap-2" role="timer" aria-label="Time remaining">
                <Clock className="w-4 h-4 text-gray-500" aria-hidden="true" />
                <span className={`font-mono font-semibold ${timeLeft !== null && timeLeft < 300 ? 'text-red-600' : 'text-gray-700'}`}>
                  {timeLeft !== null ? formatClock(timeLeft) : 'No time limit'}
                </span>
                <TimerAnnouncer secondsLeft={timeLeft} />
              </div>
            )}
          </div>
          
          <div className="w-full bg-gray-200 rounded-full h-2 mb-4">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
              style={{ width: `${((currentQuestionIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Question Content */}
        <div className="bg-white rounded-xl shadow-sm p-8 mb-6">
          {/* Passage: rendered once above questions derived from it (collapsible,
              since the same passage object accompanies every sibling question). */}
          {question.passage && question.passage.content && (
            <PassagePanel
              passage={question.passage}
              expanded={expandedPassages[question.passage.id] !== false}
              onToggle={() =>
                setExpandedPassages((prev) => ({
                  ...prev,
                  [question.passage!.id]: prev[question.passage!.id] === false ? true : false,
                }))
              }
            />
          )}

          {/* Universal instructions: only what's actually defined for this
              question (question-scoped; passage-scoped shows inside the passage). */}
          <InstructionBlock instructions={question.instructions} />

          <MathText as="h3" className="text-xl font-semibold text-gray-900 mb-6">
            {question.question}
          </MathText>

          {question.options && question.options.length > 0 && (
            <div className="space-y-3">
              {question.options.map((option, index) => {
                const optionId = question.optionIds?.[index] ?? index;
                return (
                <button
                  key={optionId}
                  type="button"
                  aria-pressed={userAnswer === index}
                  disabled={mode === 'study' && isAnswered}
                  onClick={() => handleAnswerSelect(question.id, index)}
                  className={`w-full text-left p-4 rounded-lg border-2 transition-all ${
                    userAnswer === index
                      ? 'border-primary bg-primary/10'
                      : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      userAnswer === index
                        ? 'border-primary bg-primary'
                        : 'border-gray-300'
                    }`}>
                      {userAnswer === index && (
                        <div className="w-2 h-2 bg-white rounded-full" />
                      )}
                    </div>
                    <span className="text-gray-800"><MathText>{option}</MathText></span>
                  </div>
                </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Navigation */}
        <div className="bg-white rounded-xl shadow-sm p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-3">
              <button
                onClick={handlePreviousQuestion}
                disabled={currentQuestionIndex === 0}
                className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
              >
                Previous
              </button>
              <button
                onClick={handleNextQuestion}
                disabled={currentQuestionIndex === questions.length - 1}
                className="px-4 py-2 border border-gray-200 rounded-lg disabled:opacity-50 hover:bg-gray-50 transition"
              >
                Next
              </button>
            </div>

            <div className="flex flex-wrap gap-3">
              <button
                onClick={handleFlagQuestion}
                className={`px-4 py-2 rounded-lg transition ${
                  flagged[question.id]
                    ? 'bg-orange-100 text-orange-700 border-orange-200'
                    : 'bg-gray-100 text-gray-700 border-gray-200 hover:bg-gray-200'
                }`}
              >
                <Flag className="w-4 h-4 mr-2" />
                {flagged[question.id] ? 'Unflag' : 'Flag'}
              </button>
              
              {mode === 'study' && isAnswered && (
                <div className="px-4 py-2 bg-green-100 text-green-700 rounded-lg">
                  <CheckCircle className="w-4 h-4 mr-2 inline" />
                  Answer Recorded
                </div>
              )}

              {/* Finish is reachable from any question. */}
              <button
                type="button"
                onClick={() => setShowFinishDialog(true)}
                disabled={submitting || !attemptId}
                className="px-4 py-2 bg-green-600 text-white rounded-lg font-semibold hover:bg-green-700 transition disabled:opacity-50"
              >
                {submitting ? 'Submitting...' : 'Finish exam'}
              </button>
            </div>
          </div>
        </div>

        {mode === 'study' && (
          <StudyModeMissedQuestionDialog
            open={showStudyMissDialog}
            missedQuestions={missedQuestions}
            showDetails={showStudyMissDetails}
            onShowDetails={() => setShowStudyMissDetails(true)}
            onCloseDetails={() => setShowStudyMissDetails(false)}
            onContinue={handleContinueAfterStudyInsight}
            dontShowAgain={dontShowStudyMissAgain}
            onDontShowAgainChange={setDontShowStudyMissAgain}
          />
        )}

        <FinishExamDialog
          open={showFinishDialog}
          totalQuestions={questions.length}
          unansweredCount={countUnanswered(questions.map((q) => q.id), answers)}
          submitting={submitting}
          onConfirm={() => void handleSubmitExam()}
          onCancel={() => setShowFinishDialog(false)}
        />
      </div>
    );
  };

  useEffect(() => () => {
    if (studyAnswerTimer.current) clearTimeout(studyAnswerTimer.current);
  }, []);

  // SECURITY: Results are fetched from the server after submission.
  // Client-side scoring and answer key display are REMOVED.
  const [resultData, setResultData] = useState<any>(null);

  const [loadingResults, setLoadingResults] = useState(false);

  // Fetch results from server after submission
  const fetchResults = async () => {
    if (!attemptId) return;
    setLoadingResults(true);
    try {
      const res = await apiClient.student.getAttemptResult(attemptId);
      if (res.success && res.data) {
        setResultData(res.data);
      }
    } catch (e) {
      console.error('Failed to fetch results:', e);
    } finally {
      setLoadingResults(false);
    }
  };

  // Fetch results when exam is completed
  useEffect(() => {
    if (examState === 'completed' && attemptId && !resultData) {
      fetchResults();
    }
  }, [examState, attemptId]);

  const renderResults = () => {
    if (loadingResults) {
      return (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <Loader />
            <p className="mt-4 text-gray-600">Loading your results...</p>
          </div>
        </div>
      );
    }

    if (!resultData) {
      return (
        <div className="max-w-2xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm p-8 text-center">
            <CheckCircle className="w-12 h-12 text-blue-600 mx-auto mb-4" />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Exam Submitted!</h2>
            <p className="text-gray-600">Your results are being processed. Please check back later.</p>
            <button
              onClick={() => router.push('/student/exam')}
              className="mt-6 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90"
            >
              Back to Exams
            </button>
          </div>
        </div>
      );
    }

    return <DiagnosticDashboard attemptData={resultData} backHref="/student/exam" />;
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

  if (error) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <div className="max-w-md mx-auto">
            <h2 className="text-2xl font-bold text-red-600 mb-4">Error</h2>
            <p className="text-gray-600 mb-6">{error}</p>
            <button
              onClick={() => router.push('/student/exam')}
              className="px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
            >
              Back to Exams
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50 py-8">
        {examState === 'instructions' && renderInstructions()}
        {examState === 'active' && renderQuestion()}
        {examState === 'completed' && showResults && renderResults()}
      </div>
    </StudentLayout>
  );
};

export default ExamModeHandler;
