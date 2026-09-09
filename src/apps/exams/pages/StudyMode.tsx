"use client";

import { useState, useEffect } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { CheckCircle, XCircle, ChevronRight, BookOpen, ArrowLeft, Loader2, AlertTriangle, Gauge } from 'lucide-react';
import Navbar from '@shared/components/Navbar';
import { useExamEngine } from '@shared/hooks/useExamEngine';
import ProtectedExamShell from '@shared/components/ProtectedExamShell';
import type { EngineQuestion } from '@shared/hooks/useExamEngine';
import AIExplanationCard from '@shared/components/AIExplanationCard';
import { useAIExplanation } from '@shared/hooks/useAIExplanation';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import PremiumPromoModal from '@shared/components/PremiumPromoModal';
import { usePremiumPromo } from '@shared/hooks/usePremiumPromo';
import { apiClient } from '@shared/lib/apiClient';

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

  const {
    exam,
    questions,
    isLoading,
    error,
    currentQuestionIndex,
    answers,
    currentQuestion,
    startExam,
    selectAnswer,
    nextQuestion,
    resetProgress,
  } = useExamEngine({ examId: examId as string, mode: 'study' });

  useEffect(() => {
    if (exam && !isLoading) {
      startExam();
    }
  }, [exam, isLoading, startExam]);

  const [showFeedback, setShowFeedback] = useState(false);
  const [showFeedbackModal, setShowFeedbackModal] = useState(false);
  const [examFinished, setExamFinished] = useState(false);
  const [questionStats, setQuestionStats] = useState<any>(null);
  const { explanations, loadingIds, errors, fetchExplanation, clearError } = useAIExplanation();
  const { showPromo, dismissPromo, trackQuestionAttempt } = usePremiumPromo();

  // The selected answer for the current question (option index or text),
  // keyed by the real question id so submission maps answers correctly.
  const selectedAnswer = currentQuestion ? (answers[currentQuestion.id] ?? null) : null;

  const handleSubmit = () => {
    if (selectedAnswer !== null) {
      setShowFeedback(true);
      trackQuestionAttempt();
    }
  };

  const handleNext = () => {
    if (currentQuestionIndex < questions.length - 1) {
      nextQuestion();
      setShowFeedback(false);
    } else {
      setExamFinished(true);
    }
  };

  // Fetch question stats when question changes
  useEffect(() => {
    if (!examFinished && currentQuestion) {
      apiClient.student.getQuestionStats(currentQuestion.id).then(setQuestionStats);
    }
  }, [currentQuestionIndex, examFinished, currentQuestion]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="w-8 h-8 md:w-16 md:h-16 text-primary animate-spin" />
        </div>
      </div>
    );
  }

  if (error || !exam || !currentQuestion || questions.length === 0) {
    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <div className="flex-1 flex items-center justify-center">
          <div className="text-center">
            <p className="text-xl text-gray-600 mb-4">{error || "No questions available for this exam"}</p>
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

  // ── Results screen ──────────────────────────────────────────────
  if (examFinished) {
    const totalPoints = questions.reduce((sum, q) => sum + (q.points || 1), 0);
    const score = questions.reduce((s, q) => {
      const a = answers[q.id];
      if (a === null || a === undefined) return s;
      const correct = q.correctAnswer;
      if (typeof correct === 'number' && a === correct) return s + (q.points || 1);
      if (typeof correct === 'string' && String(a) === correct) return s + (q.points || 1);
      return s;
    }, 0);
    const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
    const PASS_THRESHOLD = Number(exam?.pass_mark) || 60;
    const passed = percentage >= PASS_THRESHOLD;

    const wrongAnswers = questions
      .map((q, i) => ({ q, i, answer: answers[q.id] }))
      .filter(({ q, answer }) => {
        if (answer === null || answer === undefined) return true;
        const correct = q.correctAnswer;
        if (typeof correct === 'number') return answer !== correct;
        return String(answer) !== String(correct);
      });

    const weakTopics: Record<string, { count: number; questions: typeof wrongAnswers }> = {};
    for (const item of wrongAnswers) {
      const topicName = item.q.topic?.topic_name || 'General';
      if (!weakTopics[topicName]) weakTopics[topicName] = { count: 0, questions: [] };
      weakTopics[topicName].count++;
      weakTopics[topicName].questions.push(item);
    }
    const sortedTopics = Object.entries(weakTopics).sort((a, b) => b[1].count - a[1].count);

    const getOptionLabel = (q: EngineQuestion, answer: number | string | null | undefined): string => {
      if (answer === null || answer === undefined) return 'No answer';
      if (q.type === 'true-false' || q.type === 'true_false') return String(answer);
      if (typeof answer === 'number' && q.options?.[answer] !== undefined) return String(q.options[answer]);
      return String(answer);
    };

    const handleTryAgain = () => {
      resetProgress();
      setExamFinished(false);
      setShowFeedback(false);
    };

    return (
      <div className="min-h-screen flex flex-col bg-gray-50">
        <Navbar isLoggedIn={true} userRole="student" />
        <main className="flex-1 py-8">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="mb-6">
              <Link href="/student/exam" className="inline-flex items-center gap-2 text-gray-600 hover:text-primary mb-4">
                <ArrowLeft className="w-4 h-4" /> Back to Exams
              </Link>
            </div>

            {/* Score Card */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 mb-8 text-center">
              <div className={`w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6 ${passed ? 'bg-green-100' : 'bg-red-100'}`}>
                {passed
                  ? <CheckCircle className="w-10 h-10 text-green-600" />
                  : <XCircle className="w-10 h-10 text-red-600" />}
              </div>
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                {passed ? 'Congratulations, you passed!' : 'Keep practicing, you\'ll get there!'}
              </h2>
              <p className="text-gray-500 mb-6">
                {passed
                  ? 'Great job! You met the passing score.'
                  : `You need ${PASS_THRESHOLD}% to pass. Review the topics below and try again.`}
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
                  <p className="text-sm text-gray-500 mb-1">Pass Mark</p>
                  <p className="text-2xl font-bold text-gray-700">{PASS_THRESHOLD}%</p>
                </div>
              </div>

              <div className="flex justify-center gap-4">
                <Link href="/student/exam" className="px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition">
                  Back to Exams
                </Link>
                <button onClick={handleTryAgain} className="px-6 py-3 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-semibold transition">
                  Try Again
                </button>
              </div>
            </div>

            {/* Weak Points */}
            {sortedTopics.length > 0 && (
              <div className="mb-8">
                <div className="flex items-center gap-2 mb-4">
                  <AlertTriangle className="w-5 h-5 text-amber-500" />
                  <h3 className="text-xl font-bold text-gray-900">Weak Points</h3>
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
                              <p className="text-green-600">
                                <span className="font-medium">Correct answer:</span> {getOptionLabel(q, q.correctAnswer)}
                              </p>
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

            {wrongAnswers.length === 0 && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 text-center">
                <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                <p className="font-semibold text-green-800">Perfect score! No weak points found.</p>
              </div>
            )}
          </div>
        </main>
      </div>
    );
  }

  const qAny = currentQuestion as any;
  const isCorrect =
    selectedAnswer !== null &&
    qAny.correctAnswer !== undefined &&
    selectedAnswer === qAny.correctAnswer;

  const isMcq = currentQuestion.type === 'multiple-choice' || currentQuestion.type === 'multiple_choice' || currentQuestion.type === 'mcq';
  const isTrueFalse = currentQuestion.type === 'true-false' || currentQuestion.type === 'true_false';

  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar isLoggedIn={true} userRole="student" />

      <main className="flex-1 py-8">
        <ProtectedExamShell identifier={`STU · EX-${examId}`} enabled={true}>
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
            {questionStats && (
              <div className="flex items-center gap-2 mb-4 flex-wrap text-xs">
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
                {questionStats.success_rate !== undefined && (
                  <>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-green-50 text-green-700 font-medium">
                      <CheckCircle className="w-3.5 h-3.5" />
                      {questionStats.success_rate}% correct
                    </span>
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-red-50 text-red-600 font-medium">
                      <XCircle className="w-3.5 h-3.5" />
                      {100 - questionStats.success_rate}% wrong
                    </span>
                  </>
                )}
                {questionStats.your_attempts > 0 && (
                  <span className="text-gray-400">
                    Your attempts: {questionStats.your_attempts}
                  </span>
                )}
              </div>
            )}
            <h2 className="text-xl font-semibold text-black mb-6">
              {currentQuestion.question}
            </h2>

            {/* Multiple Choice Options */}
            {isMcq && currentQuestion.options && (
              <div className="space-y-3">
                {currentQuestion.options.map((option: any, index: number) => (
                  <button
                    key={index}
                    onClick={() => {
                      if (!showFeedback) {
                        selectAnswer(currentQuestion.id, index);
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
                        : showFeedback && index === qAny.correctAnswer
                        ? 'border-green-500 bg-green-50'
                        : 'border-gray-300 hover:border-primary'
                    } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-black">{String(option)}</span>
                      {showFeedback && index === qAny.correctAnswer && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
                      )}
                      {showFeedback &&
                        selectedAnswer === index &&
                        index !== qAny.correctAnswer && (
                          <XCircle className="w-5 h-5 text-red-500" />
                        )}
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* True/False Options */}
            {isTrueFalse && (
              <div className="space-y-3">
                {['true', 'false'].map((option) => (
                  <button
                    key={option}
                    onClick={() => {
                      if (!showFeedback) {
                        selectAnswer(currentQuestion.id, option);
                      }
                    }}
                    disabled={showFeedback}
                    className={`w-full p-4 text-left border-2 rounded-lg transition ${
                      selectedAnswer === option
                        ? showFeedback
                          ? 'border-green-500 bg-green-50'
                          : 'border-primary bg-primary/5'
                        : 'border-gray-300 hover:border-primary'
                    } ${showFeedback ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-black capitalize">{String(option)}</span>
                      {showFeedback && selectedAnswer === option && (
                        <CheckCircle className="w-5 h-5 text-green-500" />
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
                        {qAny.explanation && qAny.explanation !== 'No explanation provided.' && (
                          <p className="text-gray-700">{qAny.explanation}</p>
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
                    isMcq
                      ? String(currentQuestion.options?.[qAny.correctAnswer] || qAny.correctAnswer)
                      : String(qAny.correctAnswer)
                  }
                  options={currentQuestion.options}
                  explanation={explanations[String(currentQuestion.id)]}
                  isLoading={!!loadingIds[String(currentQuestion.id)]}
                  error={errors[String(currentQuestion.id)]}
                  onFetch={(level) => {
                    const studentAnsStr = isMcq
                      ? String(currentQuestion.options?.[Number(selectedAnswer)] || selectedAnswer)
                      : String(selectedAnswer);

                    const filledPrompt = AI_PROMPT
                      .replace(/\{\{question\}\}/g, currentQuestion.question || '')
                      .replace(/\{\{options\}\}/g, (currentQuestion.options || []).join('\n'))
                      .replace(/\{\{correct_answer\}\}/g, String(
                        isMcq
                          ? currentQuestion.options?.[qAny.correctAnswer] || qAny.correctAnswer
                          : qAny.correctAnswer
                      ))
                      .replace(/\{\{student_answer\}\}/g, studentAnsStr)
                      .replace(/\{\{subject\}\}/g, exam?.category?.name || '')
                      .replace(/\{\{difficulty\}\}/g, 'medium')
                      .replace(/\{\{grade_level\}\}/g, '')
                      .replace(/\{\{[^}]+\}\}/g, '');

                    // Track AI explanation usage
                    if (examId) apiClient.student.trackAiExplanation(currentQuestion.id, examId);

                    fetchExplanation({
                      questionId: String(currentQuestion.id),
                      questionText: currentQuestion.question || '',
                      correctAnswer: String(qAny.correctAnswer ?? ''),
                      studentAnswer: studentAnsStr,
                      options: currentQuestion.options,
                      level: level || 'detailed',
                      promptTemplate: filledPrompt
                    });
                  }}
                  onClearError={() => clearError(String(currentQuestion.id))}
                />

                {/* Option Selection Stats */}
                {questionStats?.option_breakdown && questionStats.option_breakdown.length > 0 && (
                  <div className="mt-4 bg-gray-50 border border-gray-200 rounded-xl p-5">
                    <h4 className="font-bold text-gray-800 mb-3 text-sm">How other students answered:</h4>
                    <div className="space-y-2">
                      {currentQuestion.options?.map((opt: string, idx: number) => {
                        const letter = String.fromCharCode(65 + idx);
                        const optStat = questionStats.option_breakdown.find((o: any) => String(o.option) === String(idx) || String(o.option) === letter || String(o.option) === opt);
                        const count = optStat?.count || 0;
                        const total = questionStats.option_breakdown.reduce((sum: number, o: any) => sum + (o.count || 0), 0);
                        const pct = total > 0 ? Math.round((count / total) * 100) : 0;
                        const isCorrectOpt = idx === qAny.correctAnswer;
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
                className="flex-1 px-6 py-3 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
              >
                {currentQuestionIndex === questions.length - 1 ? 'Finish' : 'Next Question'}
                {currentQuestionIndex < questions.length - 1 && (
                  <ChevronRight className="w-5 h-5" />
                )}
              </button>
            )}
          </div>

          {currentQuestionIndex === questions.length - 1 && showFeedback && (
            <div className="mt-6 text-center">
              <button
                onClick={handleNext}
                className="inline-block px-6 py-3 bg-black hover:bg-gray-800 text-white rounded-lg font-semibold transition"
              >
                View Results
              </button>
            </div>
          )}
        </div>
        </ProtectedExamShell>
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
