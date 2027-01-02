"use client";

import { Suspense } from "react";

import React, { useEffect, useState, useMemo } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  BookOpen, CheckCircle, XCircle, AlertCircle, ChevronLeft, ChevronRight,
  RotateCcw, ArrowLeft, Trophy, Sparkles, Loader2, Info
} from 'lucide-react';
import StudentLayout from '@shared/components/StudentLayout';
import MathText from '@shared/components/MathText';
import { apiClient } from '@shared/lib/apiClient';

interface PracticeQuestion {
  id: number | string;
  question_text: string;
  question_type?: string;
  media_url?: string | null;
  options: Array<{ id: number | string; text: string; is_correct?: boolean }>;
  explanation?: string | null;
  reference_source?: string | null;
  course_name?: string | null;
  topic_name?: string | null;
}

interface PracticeSessionData {
  sessionId: string;
  sourceAttemptId: string | number;
  examId: string | number;
  examTitle: string;
  isRealExam: false;
  isPractice: true;
  questions: PracticeQuestion[];
}

function CustomPracticePageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get('session');

  const [sessionData, setSessionData] = useState<PracticeSessionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string | number, number | string>>({});
  const [revealed, setRevealed] = useState<Record<string | number, boolean>>({});
  const [expandedExplanations, setExpandedExplanations] = useState<Record<string | number, boolean>>({});
  const [isCompleted, setIsCompleted] = useState(false);

  useEffect(() => {
    if (!sessionId) {
      setError('No practice session ID provided.');
      setLoading(false);
      return;
    }

    const loadSession = async () => {
      try {
        setLoading(true);
        const res = await fetch(`/api/practice/custom?session=${encodeURIComponent(sessionId)}`, {
          headers: {
            Authorization: `Bearer ${localStorage.getItem('token') || ''}`,
            Accept: 'application/json',
          },
        });

        if (!res.ok) {
          const errData = await res.json().catch(() => ({}));
          throw new Error(errData.message || 'Failed to load practice session.');
        }

        const json = await res.json();
        if (json.success && json.data) {
          setSessionData(json.data);
        } else {
          throw new Error(json.message || 'Session not found.');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to load practice session.');
      } finally {
        setLoading(false);
      }
    };

    loadSession();
  }, [sessionId]);

  const questions = sessionData?.questions || [];
  const currentQ = questions[currentIndex] || null;

  const handleSelectOption = (qId: number | string, optionId: number | string) => {
    if (revealed[qId]) return; // already revealed
    setSelectedAnswers((prev) => ({ ...prev, [qId]: optionId }));
    setRevealed((prev) => ({ ...prev, [qId]: true }));
    // Auto-expand explanation if available
    setExpandedExplanations((prev) => ({ ...prev, [qId]: true }));
  };

  const handleNext = () => {
    if (currentIndex < questions.length - 1) {
      setCurrentIndex((prev) => prev + 1);
    } else {
      setIsCompleted(true);
    }
  };

  const handlePrev = () => {
    if (currentIndex > 0) {
      setCurrentIndex((prev) => prev - 1);
    }
  };

  // Practice summary metrics
  const practiceMetrics = useMemo(() => {
    let correctCount = 0;
    let answeredCount = 0;

    questions.forEach((q) => {
      const selected = selectedAnswers[q.id];
      if (selected !== undefined) {
        answeredCount += 1;
        const opt = q.options.find((o) => String(o.id) === String(selected));
        if (opt?.is_correct) {
          correctCount += 1;
        }
      }
    });

    return {
      total: questions.length,
      answered: answeredCount,
      correct: correctCount,
      percentage: answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0,
    };
  }, [questions, selectedAnswers]);

  if (loading) {
    return (
      <StudentLayout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#594fb6] mb-4" />
          <p className="text-gray-600 font-medium">Preparing your custom practice session...</p>
        </div>
      </StudentLayout>
    );
  }

  if (error || !sessionData) {
    return (
      <StudentLayout>
        <div className="max-w-md mx-auto my-12 p-8 bg-white rounded-2xl border border-gray-200 shadow-sm text-center">
          <AlertCircle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-900 mb-2">Practice Session Unavailable</h2>
          <p className="text-sm text-gray-600 mb-6">{error || 'Session could not be found.'}</p>
          <button
            onClick={() => router.back()}
            className="px-6 py-2.5 bg-[#594fb6] text-white rounded-xl font-bold hover:bg-[#483ea3] transition"
          >
            Go Back
          </button>
        </div>
      </StudentLayout>
    );
  }

  if (isCompleted) {
    return (
      <StudentLayout>
        <div className="max-w-2xl mx-auto my-8 p-6 md:p-8 bg-white rounded-3xl border border-gray-200 shadow-sm text-center">
          <div className="w-16 h-16 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8" />
          </div>
          <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">
            Practice Session Completed!
          </h1>
          <p className="text-sm text-gray-600 mb-6">
            {sessionData.sourceAttemptId ? <>You practised {practiceMetrics.total} missed questions from <span className="font-semibold">{sessionData.examTitle}</span>.</> : <>You practised {practiceMetrics.total} <span className="font-semibold">{sessionData.examTitle}</span> questions.</>}
          </p>

          <div className="grid grid-cols-3 gap-4 mb-8">
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100">
              <div className="text-xs text-gray-500 font-semibold mb-1">Practiced</div>
              <div className="text-2xl font-bold text-gray-900">{practiceMetrics.answered} / {practiceMetrics.total}</div>
            </div>
            <div className="bg-emerald-50 rounded-2xl p-4 border border-emerald-100">
              <div className="text-xs text-emerald-600 font-semibold mb-1">Solved Correctly</div>
              <div className="text-2xl font-bold text-emerald-700">{practiceMetrics.correct}</div>
            </div>
            <div className="bg-purple-50 rounded-2xl p-4 border border-purple-100">
              <div className="text-xs text-purple-600 font-semibold mb-1">Accuracy</div>
              <div className="text-2xl font-bold text-[#594fb6]">{practiceMetrics.percentage}%</div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => {
                setSelectedAnswers({});
                setRevealed({});
                setExpandedExplanations({});
                setCurrentIndex(0);
                setIsCompleted(false);
              }}
              className="px-6 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-xl hover:bg-gray-50 transition flex items-center justify-center gap-2"
            >
              <RotateCcw className="w-4 h-4" /> Practice Again
            </button>
            <Link
              href={sessionData.sourceAttemptId ? `/exam/${sessionData.sourceAttemptId}/results` : '/student/performance?tab=difficulty'}
              className="px-6 py-3 bg-[#594fb6] text-white font-bold rounded-xl hover:bg-[#483ea3] transition flex items-center justify-center gap-2"
            >
              <ArrowLeft className="w-4 h-4" /> Return to Results Dashboard
            </Link>
          </div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="max-w-3xl mx-auto px-4 py-6 md:py-8">
        {/* Header Bar */}
        <div className="flex items-center justify-between mb-6">
          <button
            onClick={() => router.push(sessionData.sourceAttemptId ? `/exam/${sessionData.sourceAttemptId}/results` : '/student/performance?tab=difficulty')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-[#594fb6] transition"
          >
            <ChevronLeft className="w-4 h-4" /> {sessionData.sourceAttemptId ? 'Back to Results' : 'Back to Difficulty Insights'}
          </button>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#594fb6]/10 text-[#594fb6] text-xs font-bold uppercase tracking-wider">
            <Sparkles className="w-3.5 h-3.5" /> Practice Mode
          </div>
        </div>

        {/* Practice Banner */}
        <div className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm mb-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h1 className="text-lg md:text-xl font-extrabold text-gray-900 leading-snug">
                {sessionData.examTitle}
              </h1>
              <p className="text-xs text-gray-500 mt-0.5">
                Practice Session · {questions.length} Missed Question{questions.length === 1 ? '' : 's'}
              </p>
            </div>
            <div className="text-sm font-bold text-gray-700 tabular-nums">
              Question {currentIndex + 1} of {questions.length}
            </div>
          </div>

          {/* Progress Bar */}
          <div className="w-full bg-gray-100 rounded-full h-2 mt-4 overflow-hidden">
            <div
              className="bg-[#594fb6] h-full transition-all duration-300 rounded-full"
              style={{ width: `${((currentIndex + 1) / questions.length) * 100}%` }}
            />
          </div>
        </div>

        {/* Notice of Non-Official Session */}
        <div className="flex items-center gap-2 px-4 py-2.5 bg-blue-50 border border-blue-100 rounded-xl text-xs text-blue-800 mb-6">
          <Info className="w-4 h-4 flex-shrink-0 text-blue-600" />
          <span>This practice session is private and does not modify your official submitted exam score or record.</span>
        </div>

        {/* Current Question Card */}
        {currentQ && (
          <div className="bg-white rounded-3xl p-6 md:p-8 border border-gray-200 shadow-sm mb-6">
            <div className="flex items-start gap-3 mb-5">
              <span className="flex-shrink-0 w-8 h-8 rounded-xl bg-[#594fb6]/10 text-[#594fb6] font-extrabold text-sm flex items-center justify-center">
                {currentIndex + 1}
              </span>
              <div className="flex-1 min-w-0">
                {currentQ.course_name && (
                  <span className="inline-block px-2.5 py-0.5 rounded-md bg-gray-100 text-gray-600 text-xs font-semibold mb-2">
                    {currentQ.course_name}
                  </span>
                )}
                <div className="text-base md:text-lg font-bold text-gray-900 leading-relaxed">
                  <MathText>{currentQ.question_text}</MathText>
                </div>
              </div>
            </div>

            {/* Media / Diagram if present */}
            {currentQ.media_url && (
              <div className="mb-6 rounded-2xl overflow-hidden border border-gray-200 max-h-80 flex items-center justify-center bg-gray-50">
                <img src={currentQ.media_url} alt="Question Diagram" className="max-h-80 w-auto object-contain" />
              </div>
            )}

            {/* Options */}
            <div className="space-y-3 mb-6">
              {currentQ.options.map((opt, optIdx) => {
                const isSelected = selectedAnswers[currentQ.id] !== undefined && String(selectedAnswers[currentQ.id]) === String(opt.id);
                const isRevealed = Boolean(revealed[currentQ.id]);
                const isCorrect = Boolean(opt.is_correct);

                let btnStyle = "border-gray-200 bg-white hover:border-[#594fb6]/50 hover:bg-gray-50 text-gray-800";
                if (isRevealed) {
                  if (isCorrect) {
                    btnStyle = "border-emerald-300 bg-emerald-50 text-emerald-900 font-semibold ring-1 ring-emerald-300";
                  } else if (isSelected) {
                    btnStyle = "border-rose-300 bg-rose-50 text-rose-900 font-semibold ring-1 ring-rose-300";
                  } else {
                    btnStyle = "border-gray-200 bg-gray-50/60 text-gray-500 opacity-70";
                  }
                }

                return (
                  <button
                    key={opt.id}
                    type="button"
                    disabled={isRevealed}
                    onClick={() => handleSelectOption(currentQ.id, opt.id)}
                    className={`w-full text-left p-4 rounded-2xl border-2 transition-all flex items-center gap-3.5 ${btnStyle}`}
                  >
                    <span className={`w-7 h-7 rounded-xl flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                      isRevealed && isCorrect
                        ? "bg-emerald-600 text-white"
                        : isRevealed && isSelected
                        ? "bg-rose-600 text-white"
                        : "bg-gray-100 text-gray-700"
                    }`}>
                      {String.fromCharCode(65 + optIdx)}
                    </span>
                    <span className="flex-1 text-sm md:text-base">
                      <MathText>{opt.text}</MathText>
                    </span>
                    {isRevealed && isCorrect && <CheckCircle className="w-5 h-5 text-emerald-600 flex-shrink-0" />}
                    {isRevealed && isSelected && !isCorrect && <XCircle className="w-5 h-5 text-rose-600 flex-shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Explanation Section */}
            {revealed[currentQ.id] && (
              <div className="mt-6 pt-5 border-t border-gray-100 animate-in fade-in duration-200">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#594fb6] flex items-center gap-1.5">
                    <BookOpen className="w-3.5 h-3.5" /> Explanation & Reference
                  </h3>
                </div>
                {currentQ.explanation ? (
                  <div className="p-4 bg-purple-50/50 border border-purple-100 rounded-2xl text-sm text-gray-800 leading-relaxed">
                    <MathText>{currentQ.explanation}</MathText>
                    {currentQ.reference_source && (
                      <div className="mt-2 text-xs font-semibold text-gray-500">
                        Reference: {currentQ.reference_source}
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-xs text-gray-400 italic">No explanation provided for this question.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Navigation Bottom Bar */}
        <div className="flex items-center justify-between gap-3">
          <button
            onClick={handlePrev}
            disabled={currentIndex === 0}
            className="px-5 py-3 bg-white border border-gray-200 text-gray-700 font-bold rounded-2xl hover:bg-gray-50 disabled:opacity-40 disabled:cursor-not-allowed transition flex items-center gap-2 text-sm"
          >
            <ChevronLeft className="w-4 h-4" /> Previous
          </button>

          <span className="text-xs font-semibold text-gray-400">
            {currentIndex + 1} / {questions.length}
          </span>

          <button
            onClick={handleNext}
            className="px-6 py-3 bg-[#594fb6] text-white font-bold rounded-2xl hover:bg-[#483ea3] transition flex items-center gap-2 text-sm shadow-md shadow-[#594fb6]/20"
          >
            {currentIndex === questions.length - 1 ? 'Finish Practice' : 'Next'} <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </StudentLayout>
  );
}

// useSearchParams() needs a Suspense boundary of its own now that the root
// loading screen is gone (it was the only boundary before).
export default function CustomPracticePage() {
  return (
    <Suspense fallback={null}>
      <CustomPracticePageContent />
    </Suspense>
  );
}
