"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react";
import StudentLayout from "@shared/components/StudentLayout";
import { apiClient } from "@shared/lib/apiClient";

type PracticeQuestion = {
  id: number;
  question_text: string;
  question_image?: string | null;
  options: { id: number; option_text: string }[];
};

export default function RecommendationPracticePage() {
  const params = useParams();
  const router = useRouter();
  const recommendationId = Number(params.id);
  const [quizId, setQuizId] = useState<number | null>(null);
  const [questions, setQuestions] = useState<PracticeQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [timeSpent, setTimeSpent] = useState<Record<number, number>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const start = async () => {
      try {
        const payload: any = await apiClient.student.generateWeeklyRecommendationQuiz(recommendationId);
        if (!active) return;
        setQuizId(Number(payload?.quiz?.id));
        setQuestions(Array.isArray(payload?.questions) ? payload.questions : []);
      } catch (e: any) {
        if (active) setError(e?.message || "This practice set is no longer available.");
      } finally {
        if (active) setLoading(false);
      }
    };
    if (Number.isFinite(recommendationId) && recommendationId > 0) void start();
    else { setError("Invalid recommendation."); setLoading(false); }
    return () => { active = false; };
  }, [recommendationId]);

  const currentQuestion = questions[currentIndex];

  // Track only the currently displayed question. The clock pauses when the
  // tab is hidden or the student has been idle for five minutes.
  useEffect(() => {
    if (loading || result || !currentQuestion) return;
    let lastInteraction = Date.now();
    let lastEvent = 0;
    const interact = () => {
      const now = Date.now();
      if (now - lastEvent >= 1000) {
        lastEvent = now;
        lastInteraction = now;
      }
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") lastInteraction = Date.now();
    };
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - lastInteraction < 5 * 60 * 1000) {
        setTimeSpent((current) => ({ ...current, [currentQuestion.id]: (current[currentQuestion.id] || 0) + 1 }));
      }
    }, 1000);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pointerdown", interact, { passive: true });
    window.addEventListener("keydown", interact);
    window.addEventListener("touchstart", interact, { passive: true });
    window.addEventListener("scroll", interact, { passive: true });
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pointerdown", interact);
      window.removeEventListener("keydown", interact);
      window.removeEventListener("touchstart", interact);
      window.removeEventListener("scroll", interact);
    };
  }, [currentQuestion?.id, loading, result]);

  const submit = async () => {
    if (!quizId || submitting || questions.length !== 15) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = questions.map((question) => ({
        question_id: question.id,
        selected_option_id: answers[question.id] ?? null,
        time_taken_seconds: timeSpent[question.id] || 0,
      }));
      const response = await apiClient.student.submitWeeklyRecommendationQuiz(quizId, payload);
      setResult(response);
    } catch (e: any) {
      setError(e?.message || "Your answers could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  const answeredCount = Object.values(answers).filter((value) => value !== null && value !== undefined).length;

  return (
    <StudentLayout>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        <Link href="/student/weekly-reports" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#594fb6]"><ArrowLeft size={16}/> Back to weekly reports</Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#766ebd]">Targeted practice</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">15-question practice set</h1>
          <p className="mt-2 text-sm text-slate-600">Questions are selected from the recommended learning area, prioritizing questions you have not answered before. Active time pauses after five minutes of inactivity or when you leave this tab.</p>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 className="animate-spin" size={18}/> Preparing your questions…</div> : null}

        {!loading && !result && questions.length > 0 && currentQuestion && (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white px-4 py-3 text-sm">
              <span className="font-semibold text-slate-800">Question {currentIndex + 1} of {questions.length}</span>
              <span className="text-slate-500">{answeredCount} answered · {timeSpent[currentQuestion.id] || 0}s active on this question</span>
            </div>
            <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-6">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#766ebd]">Question {currentIndex + 1}</p>
              <div className="whitespace-pre-wrap text-sm font-medium leading-6 text-slate-900">{currentQuestion.question_text}</div>
              {currentQuestion.question_image && <img src={currentQuestion.question_image} alt="" className="mt-3 max-h-64 rounded-lg object-contain"/>}
              <div className="mt-5 space-y-2">
                {currentQuestion.options.map((option, optionIndex) => (
                  <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${answers[currentQuestion.id] === option.id ? "border-[#594fb6] bg-violet-50" : "border-slate-200 hover:bg-slate-50"}`}>
                    <input type="radio" name={`q-${currentQuestion.id}`} className="mt-0.5 accent-[#594fb6]" checked={answers[currentQuestion.id] === option.id} onChange={() => setAnswers((current) => ({ ...current, [currentQuestion.id]: option.id }))}/>
                    <span className="font-semibold text-slate-500">{String.fromCharCode(65 + optionIndex)}.</span>
                    <span>{option.option_text}</span>
                  </label>
                ))}
              </div>
            </section>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button onClick={() => setCurrentIndex((index) => Math.max(0, index - 1))} disabled={currentIndex === 0} className="inline-flex items-center gap-1 rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-40"><ChevronLeft size={16}/> Previous</button>
              {currentIndex < questions.length - 1 ? (
                <button onClick={() => setCurrentIndex((index) => Math.min(questions.length - 1, index + 1))} className="inline-flex items-center gap-1 rounded-lg bg-[#594fb6] px-4 py-2.5 text-sm font-semibold text-white">Next <ChevronRight size={16}/></button>
              ) : (
                <button onClick={() => void submit()} disabled={submitting || questions.length !== 15} className="inline-flex items-center gap-2 rounded-lg bg-[#594fb6] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50">{submitting && <Loader2 size={16} className="animate-spin"/>}Submit all 15</button>
              )}
            </div>
            <div className="flex flex-wrap gap-2">
              {questions.map((question, index) => <button key={question.id} onClick={() => setCurrentIndex(index)} aria-label={`Go to question ${index + 1}`} className={`h-8 w-8 rounded-full text-xs font-semibold ${index === currentIndex ? "bg-[#594fb6] text-white" : answers[question.id] !== null && answers[question.id] !== undefined ? "bg-violet-100 text-violet-800" : "bg-slate-100 text-slate-600"}`}>{index + 1}</button>)}
            </div>
          </>
        )}

        {result && (
          <section className="rounded-2xl border border-emerald-200 bg-white p-7 text-center">
            <CheckCircle2 className="mx-auto text-emerald-600" size={42}/>
            <h2 className="mt-3 text-xl font-bold text-slate-900">Practice completed</h2>
            <p className="mt-2 text-3xl font-bold text-[#594fb6]">{result.quiz?.score ?? 0} / {result.quiz?.total ?? 15}</p>
            <p className="mt-1 text-sm text-slate-600">{Number(result.quiz?.percentage || 0).toFixed(1)}% accuracy</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2"><Link href="/student/weekly-reports" className="rounded-lg bg-[#594fb6] px-4 py-2.5 text-sm font-semibold text-white">Back to weekly reports</Link><button onClick={() => router.push("/student/performance?tab=bloom")} className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700">View performance insights</button></div>
          </section>
        )}
      </main>
    </StudentLayout>
  );
}
