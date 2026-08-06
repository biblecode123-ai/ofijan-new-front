"use client";

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, XCircle, ChevronRight, BookOpen, ArrowLeft, Loader2 } from 'lucide-react';
import Navbar from '@shared/components/Navbar';
import { mockExams, mockQuestions } from '@/app/data/mockData';
import { apiClient } from '@shared/lib/apiClient';
import AIExplanationCard from '@shared/components/AIExplanationCard';
import { useAIExplanation } from '@shared/hooks/useAIExplanation';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';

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

export default function StudyMode() {
  const { id } = useParams();
  const examId = Array.isArray(id) ? id[0] : id;
  
  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [limitExceeded, setLimitExceeded] = useState(false);

  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | string | null>(null);
  const [showFeedback, setShowFeedback] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const { explanations, loadingIds, errors, fetchExplanation, clearError } = useAIExplanation();
  const { showPromo, dismissPromo, trackQuestionAttempt } = usePremiumPromo();

  useEffect(() => {
    const fetchData = async () => {
      if (!examId) return;
      try {
        setLoading(true);
        const [examRes, questionsRes] = await Promise.allSettled([
          apiClient.student.getExam(examId),
          apiClient.student.getExamQuestions(examId)
        ]);

        // 1. Handle Exam
        if (examRes.status === 'fulfilled') {
          const eVal = examRes.value as any;
          const examData = eVal?.data || eVal?.exam || eVal;
          setExam(examData);
        }

        // 2. Handle Questions
        if (questionsRes.status === 'fulfilled') {
          const qVal = questionsRes.value as any;
          if (qVal?.error && String(qVal.error).toLowerCase().includes("limit exceeded")) { 
            setLimitExceeded(true); 
          }
          
          const rawQuestions = qVal?.data?.questions || qVal?.data || qVal?.questions || (Array.isArray(qVal) ? qVal : []);
          if (Array.isArray(rawQuestions)) {
            const mapped = rawQuestions.map((qItem: any, index: number) => {
              // qItem might already be mapped by apiClient.student.getExamQuestions
              if (qItem.correctAnswer !== undefined && Array.isArray(qItem.options) && typeof qItem.options[0] === 'string') {
                return {
                  ...qItem,
                  correctAnswer: qItem.correctAnswer || 0
                };
              }
              
              const q = qItem.question || qItem;
              const rawOptions = q.options || qItem.options || [];
              
              let correctIndex = -1;
              if (Array.isArray(rawOptions)) {
                correctIndex = rawOptions.findIndex((opt: any) => {
                  if (!opt || typeof opt !== 'object') return false;
                  return opt.is_correct === true || 
                         opt.is_correct === 1 || 
                         opt.is_correct === '1' || 
                         String(opt.is_correct).toLowerCase() === 'true';
                });
              }

              const normalizedOptions = Array.isArray(rawOptions)
                ? rawOptions.map((opt: any) => typeof opt === 'object' ? (opt.option_text || opt.text || '') : String(opt))
                : [];
                
              return {
                id: q.id || qItem.id || index,
                question: String(q.question_text || q.question || 'No question text'),
                options: normalizedOptions,
                type: q.question_type || q.type || 'multiple-choice',
                correctAnswer: correctIndex >= 0 ? correctIndex : (q.correct_answer !== undefined ? q.correct_answer : (q.correctAnswer || 0)),
                explanation: q.explanation || qItem.explanation || 'No explanation provided.',
                points: q.points || 1
              };
            });
            setQuestions(mapped);
          }
        }
      } catch (e) {
        // Exam data fetch failed - UI will show error state
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [examId]);

  if (limitExceeded && currentQuestionIndex >= 10) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center p-4">
          <div className="bg-card-bg rounded-xl shadow-sm border border-red-100 p-8 max-w-md w-full text-center">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4"><span className="text-red-600 text-3xl font-bold">!</span></div>
            <h2 className="text-2xl font-bold text-text-main mb-2">Daily Limit Reached</h2>
            <p className="text-gray-600 mb-6">You have exhausted your daily practice limit. Upgrade to premium for unlimited access.</p>
            <div className="space-y-3">
              <Link href="/student/premium" className="block w-full py-3 bg-primary hover:bg-primary-dark text-white rounded-lg transition font-medium">Upgrade to Premium</Link>
              <Link href="/student/exam" className="block w-full py-3 bg-card-bg border-2 border-gray-200 text-gray-700 hover:bg-gray-50 rounded-lg transition font-medium">Back to Exams</Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 md:w-16 md:h-16 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (!exam || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-gray-600 mb-4">No questions available for this exam</p>
            <Link
              href="/student/exam"
              className="inline-block px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg transition"
            >
              Browse Exams
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentQuestionIndex];
  const isCorrect =
    selectedAnswer !== null &&
    ((typeof currentQuestion.correctAnswer === 'number' &&
      selectedAnswer === currentQuestion.correctAnswer) ||
      (typeof currentQuestion.correctAnswer === 'string' &&
        selectedAnswer === currentQuestion.correctAnswer));

  const handleSubmit = () => {
    if (selectedAnswer !== null) {
      setShowFeedback(true);
      trackQuestionAttempt();
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      setCurrentQuestionIndex(currentQuestionIndex + 1);
      setSelectedAnswer(null);
      setShowFeedback(false);
    } else {
      // Show feedback modal when finishing all questions
      setShowFeedbackModal(true);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar isLoggedIn={true} userRole="student" />

      <main className="flex-1 py-8">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="mb-6">
            <Link
              href="/student/exam"
              className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-4"
            >
              <ArrowLeft className="w-4 h-4" />
              Back to Exams
            </Link>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-black">{exam.name}</h1>
                <p className="text-gray-600">Study Mode</p>
              </div>
            </div>
          </div>

          {/* Progress */}
          <div className="bg-card-bg border border-gray-200 rounded-xl p-4 mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-gray-600">
                Question {currentQuestionIndex + 1} of {questions.length}
              </span>
              <span className="text-sm text-gray-600">
                {Math.round(((currentQuestionIndex + 1) / questions.length) * 100)}% Complete
              </span>
            </div>
            <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
              <div
                className="h-full bg-primary transition-all duration-300"
                style={{
                  width: `${((currentQuestionIndex + 1) / questions.length) * 100}%`,
                }}
              />
            </div>
          </div>

          {/* Question Card */}
          <div className="bg-card-bg border border-gray-200 rounded-xl p-8 mb-6">
            <h2 className="text-xl font-semibold text-black mb-6">
              {currentQuestion.question}
            </h2>

            {/* Multiple Choice Options */}
            {(currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq') && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options.map((option: any, index: number) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (!showFeedback) {
                        setSelectedAnswer(index);
                      }
                    }}
                    disabled={showFeedback}
                    className={`w-full p-4 text-left border-2 rounded-lg transition ${
                      selectedAnswer === index
                        ? showFeedback
                          ? index === currentQuestion.correctAnswer
                            ? 'border-green-500 bg-green-50'
                            : 'border-red-500 bg-red-50'
                          : 'border-primary bg-primary/5'
                        : showFeedback && index === currentQuestion.correctAnswer
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-primary'
                    } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-black">{String(option)}</span>
                      {showFeedback && index === currentQuestion.correctAnswer && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {showFeedback &&
                        selectedAnswer === index &&
                        index !== currentQuestion.correctAnswer && (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* True/False Options */}
            {(currentQuestion.type === 'true-false' || currentQuestion.type === 'true_false') && (
              <div className="space-y-3">
                {['true', 'false'].map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      if (!showFeedback) {
                        setSelectedAnswer(option);
                      }
                    }}
                    disabled={showFeedback}
                    className={`w-full p-4 text-left border-2 rounded-lg transition ${
                      selectedAnswer === option
                        ? showFeedback
                          ? option === currentQuestion.correctAnswer
                            ? 'border-green-500 bg-green-50'
                            : 'border-red-500 bg-red-50'
                          : 'border-primary bg-primary/5'
                        : showFeedback && option === currentQuestion.correctAnswer
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-primary'
                    } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-black capitalize">{String(option)}</span>
                      {showFeedback && option === currentQuestion.correctAnswer && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {showFeedback &&
                        selectedAnswer === option &&
                        option !== currentQuestion.correctAnswer && (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Feedback Section */}
            {showFeedback && (
              <div className="mt-6">
                <div className="flex items-center justify-between mb-4">
                  <div
                    className={`flex-1 p-4 rounded-lg ${
                      isCorrect ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      {isCorrect ? (
                        <CheckCircle className="w-6 h-6 text-green-500 flex-shrink-0 mt-0.5" />
                      ) : (
                        <XCircle className="w-6 h-6 text-red-500 flex-shrink-0 mt-0.5" />
                      )}
                      <div>
                        <h4 className="font-semibold text-black mb-2">
                          {isCorrect ? 'Correct! 🎉' : 'Incorrect'}
                        </h4>
                        {currentQuestion.explanation && currentQuestion.explanation !== 'No explanation provided.' && (
                          <p className="text-gray-700">{currentQuestion.explanation}</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <QuestionFeedbackButton questionId={currentQuestion.id} />
                </div>

                {/* AI Explanation System */}
                <AIExplanationCard
                  questionId={String(currentQuestion.id)}
                  questionText={currentQuestion.question}
                  correctAnswer={
                    currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq'
                      ? String(currentQuestion.options?.[currentQuestion.correctAnswer] || currentQuestion.correctAnswer)
                      : String(currentQuestion.correctAnswer)
                  }
                  options={currentQuestion.options}
                  explanation={explanations[currentQuestion.id]}
                  isLoading={!!loadingIds[currentQuestion.id]}
                  error={errors[currentQuestion.id]}
                  onFetch={(level) => {
                    const studentAnsStr = 
                      (currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq')
                        ? String(currentQuestion.options?.[Number(selectedAnswer)] || selectedAnswer)
                        : String(selectedAnswer);

                    const filledPrompt = AI_PROMPT
                      .replace(/\{\{question\}\}/g, currentQuestion.question || currentQuestion.question_text || '')
                      .replace(/\{\{options\}\}/g, (currentQuestion.options || []).join('\n'))
                      .replace(/\{\{correct_answer\}\}/g, String(
                        currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq'
                          ? currentQuestion.options?.[currentQuestion.correctAnswer] || currentQuestion.correctAnswer
                          : currentQuestion.correctAnswer
                      ))
                      .replace(/\{\{student_answer\}\}/g, studentAnsStr)
                      .replace(/\{\{subject\}\}/g, exam?.category || exam?.topic || '')
                      .replace(/\{\{difficulty\}\}/g, 'medium')
                      .replace(/\{\{grade_level\}\}/g, '')
                      .replace(/\{\{[^}]+\}\}/g, '');

                    fetchExplanation({
                      questionId: String(currentQuestion.id),
                      questionText: currentQuestion.question || '',
                      correctAnswer: String(currentQuestion.correctAnswer || ''),
                      studentAnswer: studentAnsStr,
                      options: currentQuestion.options,
                      level: level || 'detailed',
                      promptTemplate: filledPrompt
                    });
                  }}
                  onClearError={() => clearError(currentQuestion.id)}
                />
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex gap-4">
            {!showFeedback ? (
              <button
                onClick={handleSubmit}
                disabled={selectedAnswer === null}
                className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Submit Answer
              </button>
            ) : (
              <button
                onClick={handleNext}
                disabled={currentQuestionIndex === questions.length - 1}
                className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {currentQuestionIndex === questions.length - 1 ? 'Finished' : 'Next Question'}
                {currentQuestionIndex < questions.length - 1 && (
                  <ChevronRight className="w-5 h-5" />
                )}
              </button>
            )}
          </div>

          {currentQuestionIndex === questions.length - 1 && showFeedback && (
            <div className="mt-6 text-center">
              <Link
                href="/student/exam"
                className="inline-block px-6 py-3 bg-black hover:bg-gray-800 text-white rounded-lg font-semibold transition"
              >
                Back to Exams
              </Link>
            </div>
          )}
        </div>
      </main>

      {/* Exam Feedback Modal */}
      {showFeedbackModal && examId && (
        <ExamFeedbackModal
          examId={examId}
          examTitle={exam?.name}
          onClose={() => setShowFeedbackModal(false)}
          onSubmitted={() => setShowFeedbackModal(false)}
        />
      )}

      {/* Premium Promo Modal */}
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </div>
  );
}



