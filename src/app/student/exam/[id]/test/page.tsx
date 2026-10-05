"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Clock, FileText, AlertCircle, CheckCircle, Lock, ChevronLeft, ChevronRight, List } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';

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
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [loading, setLoading] = useState(true);
  const [starting, setStarting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showQuestionMap, setShowQuestionMap] = useState(true);

  useEffect(() => {
    const initializeExam = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // A plan-gated exam surfaces here as an error message from the
          // (both-gated) detail endpoints — show the upgrade gate, not a
          // generic failure.
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
            setPremiumLocked(true);
            return;
          }
          setError('Exam not found');
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Start exam attempt (exam_id is required by the student route —
        // without it the request 422s and pointlessly falls back to the
        // public endpoint).
        const attemptRes = await apiClient.student.startExamAttempt(examId, { exam_id: Number(examId), mode: 'test' }) as any;
        
        if (attemptRes && attemptRes.attempt) {
          setAttempt(attemptRes.attempt as ExamAttempt);
          setTimeRemaining(examData.duration * 60); // Convert to seconds
          
          // Fetch questions
          const questionsRes = await apiClient.student.getExamQuestions(examId);
          
          if (questionsRes.data && questionsRes.data.length > 0) {
            setQuestions(questionsRes.data as Question[]);
            setLimitInfo((questionsRes as any)?.limit_info || null);
          } else {
            setError('Failed to load exam questions');
          }
        } else {
          const startErr = attemptRes?.error;
          const startMsg = startErr instanceof Error ? startErr.message : String(startErr?.message || startErr || '');
          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(startMsg)) {
            setPremiumLocked(true);
            return;
          }
          setError('Failed to start exam attempt');
        }
        
      } catch (error) {
        // The start-attempt fallback throws the backend's raw message; a
        // plan restriction must show the upgrade gate, never a crash screen.
        const msg = (error as Error)?.message || '';
        if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(msg)) {
          setPremiumLocked(true);
          return;
        }
        setError('Failed to initialize exam: ' + msg);
      } finally {
        setLoading(false);
      }
    };

    if (examId) {
      initializeExam();
    }
  }, [examId]);

  useEffect(() => {
    if (timeRemaining > 0 && attempt?.status === 'started') {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    } else if (timeRemaining === 0 && attempt) {
      handleSubmitExam();
    }
  }, [timeRemaining, attempt]);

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

const handleSubmitExam = async () => {
    if (!attempt || submitting) return;
    
    try {
      setSubmitting(true);
      
      // Submit all answers — resolve the REAL option id (never an index)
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

      // Complete the exam — same id resolution for the final submission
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

      // Show feedback modal
      setShowFeedback(true);
      setSubmitting(false);
      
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

  if (error) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Exam Error</h2>
          <p className="text-gray-600 mb-6">{error}</p>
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

  if (!exam || !attempt) {
    return (
      <StudentLayout>
        <div className="text-center py-12">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Exam Not Available</h2>
          <p className="text-gray-600 mb-6">Unable to load the exam. Please try again.</p>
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

  const answeredCount = Object.keys(answers).length;

  return (
    <StudentLayout>
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="flex gap-6">
          {/* Main content area */}
          <div className="flex-1 min-w-0">
        {/* Exam Header */}
        <div className="bg-white rounded-xl shadow-sm p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{exam.name}</h1>
              <p className="text-gray-600">Test Mode</p>
            </div>
            <div className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              timeRemaining < 300 ? 'bg-red-100 text-red-700' : 'bg-blue-100 text-blue-700'
            }`}>
              <Clock className="w-5 h-5" />
              <span className="font-mono font-semibold">{formatTime(timeRemaining)}</span>
            </div>
          </div>
          
          {/* Progress Bar */}
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div 
              className="bg-primary h-2 rounded-full transition-all duration-300"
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
          <div className="mb-6">
            <div className="flex items-start gap-3 mb-4">
              <div className="w-8 h-8 bg-primary text-white rounded-full flex items-center justify-center font-semibold">
                {currentQuestionIndex + 1}
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {currentQuestion?.question}
                </h3>
                <div className="flex items-center gap-3">
                  <p className="text-sm text-gray-600">Points: {currentQuestion?.points || 1}</p>
                  <QuestionFeedbackButton questionId={currentQuestion.id} examAttemptId={attempt?.id} />
                </div>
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
                        ? 'border-primary bg-primary/5'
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
                        ? 'border-primary bg-primary/5'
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
                  className="w-full p-4 border-2 border-gray-200 rounded-lg focus:border-primary focus:outline-none"
                  rows={6}
                  placeholder="Write your answer here..."
                />
              </div>
            )}
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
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
                      ? 'bg-primary text-white'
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

          {currentQuestionIndex === questions.length - 1 ? (
            <button
              onClick={handleSubmitExam}
              disabled={submitting}
              className="px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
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
              className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              Next
            </button>
          )}
        </div>
          </div>{/* end main content */}

          {/* Question Navigator Sidebar */}
          <div className="hidden lg:block w-64 shrink-0">
            <div className="bg-white rounded-xl shadow-sm p-4 sticky top-24">
              <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-semibold text-gray-700">Questions</h3>
                <span className="text-xs text-gray-500">{answeredCount}/{questions.length}</span>
              </div>

              {/* Legend */}
              <div className="flex gap-3 mb-3 text-xs text-gray-500">
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-primary" /> Current</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-green-100 border border-green-300" /> Answered</span>
                <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-gray-100 border border-gray-300" /> Empty</span>
              </div>

              <div className="grid grid-cols-5 gap-1.5">
                {Array.from({ length: realTotalQuestions }, (_, index) => {
                  const isLocked = isGuestLimited && index >= guestQuestionLimit;
                  const isAnswered = answers[questions[index]?.id] !== undefined;
                  return (
                    <button
                      key={index}
                      onClick={() => (isLocked ? setShowLoginModal(true) : setCurrentQuestionIndex(index))}
                      title={isLocked ? 'Locked' : `Q${index + 1}${isAnswered ? ' (answered)' : ''}`}
                      className={`w-full aspect-square rounded-md text-xs font-medium transition-all ${
                        isLocked
                          ? 'bg-gray-50 text-gray-300 cursor-not-allowed'
                          : index === currentQuestionIndex
                          ? 'bg-primary text-white ring-2 ring-primary/30'
                          : isAnswered
                          ? 'bg-green-50 text-green-700 border border-green-200 hover:bg-green-100'
                          : 'bg-gray-50 text-gray-600 border border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>

              {/* Submit summary */}
              <div className="mt-4 pt-3 border-t border-gray-100">
                <div className="text-xs text-gray-500 mb-2">
                  {answeredCount === questions.length ? (
                    <span className="text-green-600 font-medium">All questions answered ✓</span>
                  ) : (
                    <span>{questions.length - answeredCount} unanswered</span>
                  )}
                </div>
                <button
                  onClick={handleSubmitExam}
                  disabled={submitting || answeredCount === 0}
                  className="w-full py-2 bg-green-600 text-white text-sm font-bold rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
                >
                  <CheckCircle className="w-4 h-4" />
                  Submit Exam
                </button>
              </div>
            </div>
          </div>
        </div>{/* end flex */}
      </div>{/* end max-w-7xl */}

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

      {showFeedback && (
        <ExamFeedbackModal
          examId={examId}
          examTitle={exam?.name}
          attemptId={attempt?.id}
          onClose={() => router.push(`/student/exams`)}
          onSubmitted={() => {
            setFeedbackSubmitted(true);
            setShowFeedback(false);
            router.push(`/student/exams`);
          }}
        />
      )}
    </StudentLayout>
  );
};

export default TestMode;
