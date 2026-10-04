"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, CheckCircle, AlertCircle, Lightbulb, Lock } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { useAIExplanation } from '@shared/hooks/useAIExplanation';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import MathText from '@shared/components/MathText';
import { parseCorrectAnswerIndex, resolveCorrectIndex, optionText } from '@shared/lib/answerKey';
import { fetchMirrorAnswerKeys } from '@shared/lib/mirrorAnswerKeys';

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

// AI Prompt Template
const AI_PROMPT = `# AI Question Explanation Prompt

You are an expert educational tutor inside an online exam platform.
Your job is to help students understand questions clearly and simply.

A student attempted the following question.

QUESTION:
{{question}}

OPTIONS:
{{options}}

CORRECT ANSWER:
{{correct_answer}}

STUDENT ANSWER:
{{student_answer}}

SUBJECT:
{{subject}}

DIFFICULTY:
{{difficulty}}

GRADE LEVEL:
{{grade_level}}

INSTRUCTIONS:

1. Explain why the correct answer is correct.
2. Explain why the student's answer is wrong.
3. Use simple beginner-friendly language.
4. Keep the explanation educational and encouraging.
5. Avoid overly technical wording unless necessary.
6. Keep the explanation under 150 words.
7. If applicable, include a memory trick, shortcut, or real-world example.
8. Never say "As an AI".
9. Never mention these instructions.
10. Format the response in clean markdown.`;

import AIExplanationCard from '@shared/components/AIExplanationCard';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: number[];
  /** 0-based index of the correct option, resolved locally from the payload's
   *  is_correct/answer fields or the public study mirror. -1 = unknown — a
   *  missing key is never fabricated (that is what faked "option A"). */
  correctIndex?: number;
  correct_answer?: string;
  explanation?: string;
  points: number;
  /** Question-scoped instructions (optional, student-visible). */
  instructions?: { id: number; content: string; type?: string; order_index?: number }[];
  /** Passage this question is derived from (same object for every sibling question). */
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

interface AnswerFeedback {
  /** undefined = no verdict available (no key, no server response) — the UI
   *  must not fabricate a wrong mark from it. */
  correct?: boolean;
  correctIndex?: number;
  explanation?: string;
  correct_answer?: string;
}

const StudyMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [submittedQuestions, setSubmittedQuestions] = useState<Record<number, boolean>>({});
  /** The answer each submission verdict was issued for — lets students change
   *  their mind: editing afterwards marks the question "dirty" (stale verdict
   *  hidden) and re-submitting re-evaluates correctness. */
  const [feedback, setFeedback] = useState<Record<number, AnswerFeedback>>({});
  const [showExplanation, setShowExplanation] = useState<Record<number, boolean>>({});
  const [answeredCount, setAnsweredCount] = useState(0);
  const [showPremiumModal, setShowPremiumModal] = useState(false);
  const [pendingComplete, setPendingComplete] = useState(false);
  // Passage collapse state (undefined = expanded by default)
  const [expandedPassages, setExpandedPassages] = useState<{ [key: number]: boolean }>({});
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const { explanations, loadingIds, errors, fetchExplanation, clearError } = useAIExplanation();

  useEffect(() => {
    const initializeExam = async () => {
      /** Resolve each question's answer key locally: from the payload's own
       *  is_correct/answer fields when present, else from the public study
       *  mirror (the authenticated questions endpoint strips keys). Unknown
       *  keys stay -1 and are never turned into a fabricated verdict. */
      const withResolvedAnswerKeys = async (loaded: Question[]): Promise<Question[]> => {
        const resolved = loaded.map((q) => {
          const options = (Array.isArray(q.options) && q.options.length > 0
            ? q.options
            : q.type === 'true_false'
              ? ['true', 'false']
              : []
          ).map(optionText);
          const idx = resolveCorrectIndex(q, undefined, options);
          return {
            ...q,
            options,
            correctIndex: idx,
            ...(idx >= 0 ? { correct_answer: options[idx] } : {}),
          };
        });
        if (!resolved.some((q) => (q.correctIndex ?? -1) < 0)) return resolved;

        const keysById = await fetchMirrorAnswerKeys(examId);
        if (keysById.size === 0) return resolved;
        return resolved.map((q) => {
          if ((q.correctIndex ?? -1) >= 0 || !keysById.has(Number(q.id))) return q;
          const idx = keysById.get(Number(q.id)) as number;
          return { ...q, correctIndex: idx, correct_answer: q.options?.[idx] };
        });
      };

      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // Plan-gated exam: surface the upgrade gate instead of a redirect.
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String((examRes as any).error))) {
            setPremiumLocked(true);
            return;
          }
          router.push('/student/exam');
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Start exam attempt (exam_id required by the student route)
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'study' });
        if (attemptRes) {
          setAttempt(attemptRes.attempt as ExamAttempt);
          
          // Fetch questions, then resolve answer keys locally (payload keys
          // first, then the public study mirror for the keyless payload this
          // endpoint ships).
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          const loaded = (Array.isArray(questionsRes.data) ? questionsRes.data : []) as Question[];
          setQuestions(await withResolvedAnswerKeys(loaded));
          setLimitInfo((questionsRes as any)?.limit_info || null);
        }
        
      } catch (error) {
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
      initializeExam();
    }
  }, [examId, router]);

  const handleAnswerSelect = (questionId: number, answer: string) => {
    // Lock the answer once submitted — the verdict and feedback must stay
    // accurate to what the student actually answered.
    if (submittedQuestions[questionId]) return;
    setAnswers(prev => ({
      ...prev,
      [questionId]: answer,
    }));
  };

  const handleSubmitAnswer = async () => {
    const questionId = currentQuestion.id;
    const answer = answers[questionId];
    if (!answer) return;

    const alreadySubmitted = !!submittedQuestions[questionId];
    setSubmittedQuestions(prev => ({ ...prev, [questionId]: true }));

    if (!alreadySubmitted) {
      setAnsweredCount(prev => prev + 1);
      if (answeredCount + 1 === 2) {
        setShowPremiumModal(true);
      }
    }

    const q = currentQuestion;
    if (q) {
      // Optimistic verdict from the locally resolved key. An unknown key
      // (correctIndex -1) gets NO verdict — never a fabricated "wrong" —
      // then the authoritative one arrives from the per-answer endpoint.
      const localIdx = q.correctIndex ?? -1;
      const localOption = localIdx >= 0 ? q.options?.[localIdx] : undefined;
      setFeedback(prev => ({
        ...prev,
        [questionId]: {
          ...(localIdx >= 0
            ? { correct: localOption === answer, correctIndex: localIdx, correct_answer: localOption }
            : {}),
          explanation: q.explanation,
        }
      }));

      // Persist the answer NOW with the real option id — the per-answer
      // endpoint returns the authoritative verdict + AI explanation.
      const optIndex = q.options ? q.options.indexOf(answer) : -1;
      const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
      try {
        const res = await apiClient.student.submitAnswer({
          attempt_id: Number(attempt!.id),
          question_id: questionId,
          answer_text: answer,
          ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
        } as any);
        const fb = (res as any)?.feedback || (res as any)?.data?.feedback;
        if (fb) {
          // The server's correct_answer may be a bare letter or the labelled
          // "D. Some option" form — normalize to an option index so the UI
          // can highlight the right option; fall back to the local key.
          const fbText = typeof fb.correct_answer === 'string' ? fb.correct_answer : undefined;
          const fbIdx = fbText !== undefined ? parseCorrectAnswerIndex(fbText, q.options ?? []) : -1;
          const resolvedIdx = fbIdx >= 0 ? fbIdx : (q.correctIndex ?? -1);
          setFeedback(prev => ({
            ...prev,
            [questionId]: {
              correct: Boolean(fb.is_correct),
              explanation: fb.explanation || q.explanation,
              correct_answer: fbText || (resolvedIdx >= 0 ? q.options?.[resolvedIdx] : q.correct_answer),
              ...(resolvedIdx >= 0 ? { correctIndex: resolvedIdx } : {}),
            }
          }));
        }
      } catch {
        // Offline/failed: the optimistic verdict stands; completion still syncs.
      }

      const correctForPrompt = feedback[questionId]?.correct_answer || q.correct_answer;
      const filledPrompt = AI_PROMPT
        .replace(/\{\{question\}\}/g, q.question || '')
        .replace(/\{\{options\}\}/g, (q.options || []).join('\n'))
        .replace(/\{\{correct_answer\}\}/g, correctForPrompt || 'Not specified')
        .replace(/\{\{student_answer\}\}/g, answer)
        .replace(/\{\{subject\}\}/g, exam?.category || exam?.topic || '')
        .replace(/\{\{difficulty\}\}/g, 'medium')
        .replace(/\{\{grade_level\}\}/g, '')
        .replace(/\{\{[^}]+\}\}/g, '');

      fetchExplanation({
        questionId: String(questionId),
        questionText: q.question,
        correctAnswer: correctForPrompt || 'Not specified',
        studentAnswer: answer,
        options: q.options,
        level: 'detailed',
        promptTemplate: filledPrompt,
      });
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

  const toggleExplanation = (questionId: number) => {
    setShowExplanation(prev => ({
      ...prev,
      [questionId]: !prev[questionId]
    }));
  };

  const onPremiumClose = () => {
    setShowPremiumModal(false);
    if (pendingComplete) {
      setPendingComplete(false);
      router.push(`/student/exam/${examId}/results`);
    }
  };
  const handleCompleteStudy = async () => {
    if (!attempt || submitting) return;
    
    try {
      setSubmitting(true);
      await apiClient.student.finishExamAttempt(attempt.id, {
        answers: questions.map((q) => {
          const answer = answers[q.id];
          // Resolve the selected option's REAL id (never an array index) so
          // the backend scores against question_options.id.
          const optIndex = q.options && answer !== undefined ? q.options.indexOf(answer) : -1;
          const selectedOptionId = optIndex >= 0 ? q.optionIds?.[optIndex] : undefined;
          return {
            question_id: q.id,
            answer_text: answer,
            ...(selectedOptionId !== undefined ? { selected_option_id: selectedOptionId } : {}),
          };
        }),
        time_taken: 0
      });
      // Show premium modal before navigating if not already shown
      setPendingComplete(true);
      setShowPremiumModal(true);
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
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Study Session Not Available</h2>
          <p className="text-gray-600 mb-6">Unable to load study session. Please try again.</p>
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
  const currentFeedback = feedback[currentQuestion.id];
  const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

  return (
    <>
        {showPremiumModal && (
          <PremiumModal onClose={() => {
            setShowPremiumModal(false);
            if (pendingComplete) {
              setPendingComplete(false);
              router.push(`/student/exam/${examId}/results`);
            }
          }} />
        )}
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
        <StudentLayout>
          <div className="max-w-4xl mx-auto px-4 py-8">
        {/* Study Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{exam.name}</h1>
              <p className="text-gray-600">Study Mode - Learn at your own pace</p>
            </div>
            <div className="bg-green-100 text-green-700 px-4 py-2 rounded-lg">
              <BookOpen className="w-5 h-5 inline mr-2" />
              No Time Limit
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-green-500 h-2 rounded-full transition-all duration-300"
              style={{ width: `${progress}%` }}
            ></div>
          </div>
          <div className="flex justify-between mt-2 text-sm text-gray-600">
            <span>Question {currentQuestionIndex + 1} of {realTotalQuestions}</span>
            <span>{Math.round(progress)}% Complete</span>
          </div>
        </div>

        {/* Question */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          {/* Passage: rendered once above questions derived from it (collapsible,
              since the same passage object accompanies every sibling question). */}
          {currentQuestion?.passage && currentQuestion.passage.content && (
            <div className="mb-6 bg-amber-50 border border-amber-200 rounded-xl overflow-hidden">
              <button
                onClick={() =>
                  setExpandedPassages((prev) => ({
                    ...prev,
                    [currentQuestion.passage!.id]: prev[currentQuestion.passage!.id] === false ? true : false,
                  }))
                }
                className="w-full flex items-center justify-between px-5 py-3 text-left"
              >
                <span className="flex items-center gap-2 text-sm font-semibold text-amber-900">
                  <BookOpen className="w-4 h-4" />
                  {currentQuestion.passage.title ? `Passage: ${currentQuestion.passage.title}` : 'Passage'}
                </span>
                <span className="text-xs font-medium text-amber-700">
                  {expandedPassages[currentQuestion.passage.id] !== false ? 'Hide passage' : 'Show passage'}
                </span>
              </button>
              {expandedPassages[currentQuestion.passage.id] !== false && (
                <div className="px-5 pb-4 space-y-3">
                  {(currentQuestion.passage.instructions ?? [])
                    .filter((i) => i && i.content && i.content.trim())
                    .map((i) => (
                      <div key={`pi-${i.id}`} className="text-sm font-medium text-amber-900">
                        <MathText>{i.content}</MathText>
                      </div>
                    ))}
                  <MathText as="div" className="text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {currentQuestion.passage.content}
                    </MathText>
                </div>
              )}
            </div>
          )}

          {/* Universal instructions: only what's actually defined for this question. */}
          {(currentQuestion?.instructions ?? []).filter((i) => i.content.trim()).length > 0 && (
            <div className="mb-5 rounded-lg border border-blue-100 bg-blue-50 p-4 space-y-2">
              {(currentQuestion?.instructions ?? [])
                .filter((i) => i.content.trim())
                .map((i) => (
                  <div key={i.id} className="flex gap-2 text-sm text-blue-900">
                    <BookOpen className="w-4 h-4 mt-0.5 shrink-0" />
                    <MathText>{i.content}</MathText>
                  </div>
                ))}
            </div>
          )}

          <div className="mb-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-8 h-8 bg-green-500 text-white rounded-full flex items-center justify-center font-semibold">
                {currentQuestionIndex + 1}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  <MathText>{currentQuestion?.question ?? ''}</MathText>
                </h3>
                <p className="text-sm text-gray-600">Points: {currentQuestion?.points || 1}</p>
                <QuestionFeedbackButton questionId={currentQuestion.id} examAttemptId={attempt?.id} />
              </div>
            </div>

            {/* Answer Options */}
            {currentQuestion?.type === 'multiple_choice' && currentQuestion.options && (
              <div className="space-y-3 ml-11">
                {currentQuestion.options.map((option, index) => {
                  const fb = submittedQuestions[currentQuestion.id] ? currentFeedback : undefined;
                  const correctIdx = fb?.correctIndex ?? currentQuestion.correctIndex ?? -1;
                  const isCorrectOpt = correctIdx >= 0 && index === correctIdx;
                  const isSelected = answers[currentQuestion.id] === option.toString();
                  return (
                    <label 
                      key={index}
                      className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        fb && isSelected && fb.correct === true
                          ? 'border-green-500 bg-green-50'
                          : fb && isSelected && fb.correct === false
                          ? 'border-red-500 bg-red-50'
                          : fb && isCorrectOpt
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        value={option}
                        checked={isSelected}
                        onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                        className="mr-3"
                      />
                      <span className="text-gray-900"><MathText>{option}</MathText></span>
                      {fb && (isCorrectOpt || isSelected) && (
                        <div className="ml-auto">
                          {isCorrectOpt ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : fb.correct === false ? (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          ) : null}
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>
            )}

            {currentQuestion?.type === 'true_false' && (
              <div className="space-y-3 ml-11">
                {['true', 'false'].map((option, index) => {
                  const fb = submittedQuestions[currentQuestion.id] ? currentFeedback : undefined;
                  const correctIdx = fb?.correctIndex ?? currentQuestion.correctIndex ?? -1;
                  const isCorrectOpt = correctIdx === index;
                  const isSelected = answers[currentQuestion.id] === option;
                  return (
                    <label 
                      key={option}
                      className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                        fb && isSelected && fb.correct === true
                          ? 'border-green-500 bg-green-50'
                          : fb && isSelected && fb.correct === false
                          ? 'border-red-500 bg-red-50'
                          : fb && isCorrectOpt
                          ? 'border-green-500 bg-green-50'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <input
                        type="radio"
                        name={`question-${currentQuestion.id}`}
                        value={option}
                        checked={isSelected}
                        onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                        className="mr-3"
                      />
                      <span className="text-gray-900 capitalize">{option}</span>
                      {fb && (isCorrectOpt || isSelected) && (
                        <div className="ml-auto">
                          {isCorrectOpt ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : fb.correct === false ? (
                            <AlertCircle className="w-5 h-5 text-red-500" />
                          ) : null}
                        </div>
                      )}
                    </label>
                  );
                })}
              </div>
            )}

            {currentQuestion?.type === 'essay' && (
              <div className="ml-11">
                <textarea
                  value={answers[currentQuestion.id] || ''}
                  onChange={(e) => handleAnswerSelect(currentQuestion.id, e.target.value)}
                  className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-primary focus:outline-none"
                  rows={6}
                  placeholder="Write your answer here..."
                />
                {submittedQuestions[currentQuestion.id] && (
                  <button
                    onClick={() => toggleExplanation(currentQuestion.id)}
                    className="mt-3 flex items-center gap-2 text-blue-600 hover:text-blue-700"
                  >
                    <Lightbulb className="w-4 h-4" />
                    {showExplanation[currentQuestion.id] ? 'Hide' : 'Show'} Explanation
                  </button>
                )}
              </div>
            )}
          </div>

          {/* The real correct answer — shown as soon as it is known locally
              (payload key or study mirror), not only when the server verdict
              arrives. Hidden when the student already picked it. */}
          {(() => {
            if (!submittedQuestions[currentQuestion.id]) return null;
            const fb = currentFeedback;
            const correctIdx = fb?.correctIndex ?? currentQuestion.correctIndex ?? -1;
            const correctText = correctIdx >= 0
              ? (currentQuestion.options?.[correctIdx] ?? null)
              : (fb?.correct_answer || null);
            if (!correctText || fb?.correct === true) return null;
            return (
              <div className="ml-11 mb-6 bg-green-50 border border-green-200 rounded-lg p-4">
                <p className="text-sm text-green-800">
                  <span className="font-medium">Correct answer:</span>{' '}
                  <MathText as="span">{correctText}</MathText>
                </p>
              </div>
            );
          })()}

          {/* AI Explanation Section */}
          {(() => {
            const qId = String(currentQuestion.id);
            const aiExp = explanations[qId];
            const aiLoading = loadingIds[qId];
            const aiError = errors[qId];
            const answer = answers[currentQuestion.id] ?? '';
            return (aiExp || aiLoading || aiError) ? (
              <AIExplanationCard
                questionId={qId}
                questionText={currentQuestion.question}
                correctAnswer={currentQuestion.correct_answer || 'Not specified'}
                options={currentQuestion.options}
                explanation={aiExp}
                isLoading={!!aiLoading}
                error={aiError}
                onFetch={(level) => {
                  const filledPrompt = AI_PROMPT
                    .replace(/\{\{question\}\}/g, currentQuestion.question || '')
                    .replace(/\{\{options\}\}/g, (currentQuestion.options || []).join('\n'))
                    .replace(/\{\{correct_answer\}\}/g, currentQuestion.correct_answer || 'Not specified')
                    .replace(/\{\{student_answer\}\}/g, answer)
                    .replace(/\{\{subject\}\}/g, exam?.category || exam?.topic || '')
                    .replace(/\{\{difficulty\}\}/g, 'medium')
                    .replace(/\{\{grade_level\}\}/g, '')
                    .replace(/\{\{[^}]+\}\}/g, '');
                  fetchExplanation({
                    questionId: qId,
                    questionText: currentQuestion.question,
                    correctAnswer: currentQuestion.correct_answer || 'Not specified',
                    studentAnswer: answer,
                    options: currentQuestion.options,
                    level,
                    promptTemplate: filledPrompt,
                  });
                }}
                onClearError={() => clearError(qId)}
              />
            ) : null;
          })()}
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between">
          <button
            onClick={handlePreviousQuestion}
            disabled={currentQuestionIndex === 0}
            className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            Previous
          </button>

          <div className="flex gap-2 flex-wrap justify-center">
            {Array.from({ length: realTotalQuestions }, (_, index) => {
              const isLocked = isGuestLimited && index >= guestQuestionLimit;
              return (
                <button
                  key={index}
                  onClick={() => (isLocked ? setShowLoginModal(true) : setCurrentQuestionIndex(index))}
                  title={isLocked ? "Locked - login to access all questions" : undefined}
                  className={`w-10 h-10 rounded-lg font-medium transition-colors ${
                    isLocked
                      ? 'bg-gray-100 text-gray-400 opacity-60 cursor-not-allowed'
                      : index === currentQuestionIndex
                      ? 'bg-green-500 text-white'
                      : answers[index + 1]
                      ? 'bg-green-100 text-green-700'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {index + 1}
                  {isLocked && <Lock className="w-3 h-3 ml-0.5 inline" />}
                </button>
              );
            })}
          </div>

          {!submittedQuestions[currentQuestion.id] ? (
            <button
              onClick={handleSubmitAnswer}
              disabled={!answers[currentQuestion.id]}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              <CheckCircle className="w-5 h-5" />
              Submit Answer
            </button>
          ) : currentQuestionIndex === questions.length - 1 ? (
            <button
              onClick={handleCompleteStudy}
              disabled={submitting}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
            >
              {submitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                  Completing...
                </>
              ) : (
                <>
                  <CheckCircle className="w-5 h-5" />
                  Complete Study Session
                </>
              )}
            </button>
          ) : (
            <button
              onClick={handleNextQuestion}
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Next
            </button>
          )}
        </div>
      </div>
    </StudentLayout>
    </>
  );
};

export default StudyMode;
