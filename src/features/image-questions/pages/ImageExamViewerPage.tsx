"use client";

import React, { useState, useEffect, useCallback, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Building2,
  Calendar,
  Layers,
  ArrowLeft,
  Loader2,
  CheckCircle2,
  HelpCircle,
  X,
  Menu,
} from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import { ImageViewer } from "../components/ImageViewer";
import { QuestionDiscussion } from "../components/QuestionDiscussion";
import {
  imageQuestionApi,
  ImageQuestionExam,
  ImageQuestion,
} from "../imageQuestionApi";

interface ImageExamViewerPageProps {
  examId: string | number;
}

export default function ImageExamViewerPage({ examId }: ImageExamViewerPageProps) {
  const router = useRouter();

  const [exam, setExam] = useState<ImageQuestionExam | null>(null);
  const [questions, setQuestions] = useState<ImageQuestion[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [showDiscussion, setShowDiscussion] = useState(true);
  const [showJumpMenu, setShowJumpMenu] = useState(false);

  // Load exam and question catalog
  useEffect(() => {
    async function loadData() {
      setLoading(true);
      try {
        const [examData, questionsData] = await Promise.all([
          imageQuestionApi.getExamDetails(examId),
          imageQuestionApi.getExamQuestions(examId),
        ]);
        setExam(examData);
        setQuestions(questionsData);
        setCurrentIndex(0);
      } catch (err) {
        console.error("Failed to load image exam data:", err);
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [examId]);

  const currentQuestion = questions[currentIndex];
  const totalQuestions = questions.length;
  const isFirst = currentIndex === 0;
  const isLast = currentIndex === totalQuestions - 1;

  const goToNext = useCallback(() => {
    if (!isLast) {
      setCurrentIndex((prev) => prev + 1);
    }
  }, [isLast]);

  const goToPrev = useCallback(() => {
    if (!isFirst) {
      setCurrentIndex((prev) => prev - 1);
    }
  }, [isFirst]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Don't intercept arrow keys when typing inside an input/textarea
      const tag = (e.target as HTMLElement)?.tagName?.toLowerCase();
      if (tag === "input" || tag === "textarea") return;

      if (e.key === "ArrowRight") {
        e.preventDefault();
        goToNext();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goToPrev();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [goToNext, goToPrev]);

  const updateCurrentCommentCount = (count: number) => {
    if (!currentQuestion) return;
    setQuestions((prev) => {
      const copy = [...prev];
      if (copy[currentIndex]) {
        copy[currentIndex] = { ...copy[currentIndex], comments_count: count };
      }
      return copy;
    });
  };

  if (loading) {
    return (
      <StudentLayout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center gap-3">
          <Loader2 className="w-8 h-8 animate-spin text-indigo-600" />
          <p className="text-sm text-slate-500 font-medium">Loading image exam archive...</p>
        </div>
      </StudentLayout>
    );
  }

  if (!exam || totalQuestions === 0) {
    return (
      <StudentLayout>
        <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Exam Not Found or Empty
          </h2>
          <p className="text-sm text-slate-500">
            This image question exam does not currently have any published screenshot questions.
          </p>
          <Link
            href="/image-questions"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 text-white text-xs font-bold shadow hover:bg-indigo-700 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Image Exams
          </Link>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <div className="min-h-screen bg-slate-100 dark:bg-slate-950 pb-16">
        {/* Navigation & Question Header Bar */}
        <header className="sticky top-16 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-slate-200 dark:border-slate-800 shadow-sm">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4">
            {/* Back button & Exam meta */}
            <div className="flex items-center gap-3 min-w-0">
              <Link
                href="/image-questions"
                className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white transition"
                title="Back to Image Exams List"
              >
                <ArrowLeft className="w-4 h-4" />
              </Link>
              <div className="min-w-0">
                <h1 className="text-sm font-bold text-slate-900 dark:text-white truncate">
                  {exam.name}
                </h1>
                <p className="text-[11px] text-slate-500 truncate flex items-center gap-2">
                  <span>{exam.department?.name}</span>
                  {exam.year && <span>• {exam.year}</span>}
                </p>
              </div>
            </div>

            {/* Question Counter & Jump Selector */}
            <div className="flex items-center gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowJumpMenu((prev) => !prev)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 border border-indigo-100 dark:border-indigo-900/60 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-100 transition flex items-center gap-1.5"
                >
                  <span>Question {currentQuestion.question_number} of {totalQuestions}</span>
                  <span className="text-[10px] text-indigo-400">&darr;</span>
                </button>

                {/* Jump Dropdown Menu */}
                {showJumpMenu && (
                  <div className="absolute right-0 mt-2 w-64 max-h-72 overflow-y-auto rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-2xl p-2 z-40 grid grid-cols-5 gap-1.5">
                    {questions.map((q, idx) => (
                      <button
                        key={q.id}
                        onClick={() => {
                          setCurrentIndex(idx);
                          setShowJumpMenu(false);
                        }}
                        className={`p-2 rounded-lg text-xs font-semibold text-center transition ${
                          idx === currentIndex
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200"
                        }`}
                      >
                        {q.question_number}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Discussion Drawer Toggle */}
              <button
                type="button"
                onClick={() => setShowDiscussion((prev) => !prev)}
                className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition flex items-center gap-1.5 ${
                  showDiscussion
                    ? "bg-indigo-600 text-white border-indigo-600"
                    : "bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50"
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Discussion</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold ${showDiscussion ? "bg-white/20 text-white" : "bg-slate-100 dark:bg-slate-700 text-slate-700 dark:text-slate-200"}`}>
                  {currentQuestion.comments_count}
                </span>
              </button>
            </div>
          </div>
        </header>

        {/* Main Content Layout */}
        <main className="max-w-7xl mx-auto px-3 sm:px-6 pt-4">
          <div className={`grid gap-4 transition-all ${showDiscussion ? "grid-cols-1 lg:grid-cols-12" : "grid-cols-1"}`}>
            {/* Left: Image Viewer & Next/Prev Controls */}
            <div className={showDiscussion ? "lg:col-span-8 flex flex-col gap-3" : "w-full flex flex-col gap-3"}>
              {/* Question Image Viewer Component */}
              <ImageViewer
                src={currentQuestion.image_url}
                alt={`Question ${currentQuestion.question_number} screenshot`}
                questionNumber={currentQuestion.question_number}
              />

              {/* Next / Previous Controls */}
              <div className="p-3.5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 shadow-sm flex items-center justify-between gap-3">
                <button
                  type="button"
                  disabled={isFirst}
                  onClick={goToPrev}
                  className="px-5 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 active:scale-95 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-bold flex items-center gap-2 disabled:opacity-30 disabled:pointer-events-none transition shadow-sm"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Previous</span>
                </button>

                <div className="text-center hidden sm:block">
                  <span className="text-xs font-mono font-medium text-slate-400">
                    Use Left / Right arrow keys to navigate
                  </span>
                </div>

                <button
                  type="button"
                  disabled={isLast}
                  onClick={goToNext}
                  className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-95 text-white text-xs sm:text-sm font-bold flex items-center gap-2 disabled:opacity-30 disabled:pointer-events-none transition shadow-sm"
                >
                  <span>Next Question</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              {/* Caption (if any) */}
              {currentQuestion.caption && (
                <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">Note: </span>
                  {currentQuestion.caption}
                </div>
              )}
            </div>

            {/* Right: Question Discussion Panel */}
            {showDiscussion && (
              <div className="lg:col-span-4 h-[550px] lg:h-[720px] sticky top-28">
                <QuestionDiscussion
                  questionId={currentQuestion.id}
                  questionNumber={currentQuestion.question_number}
                  onCommentCountUpdate={updateCurrentCommentCount}
                />
              </div>
            )}
          </div>
        </main>
      </div>
    </StudentLayout>
  );
}
