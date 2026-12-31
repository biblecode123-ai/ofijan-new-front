"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCircle2, Loader2, ArrowLeft } from "lucide-react";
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

  const submit = async () => {
    if (!quizId || submitting || questions.length !== 15) return;
    setSubmitting(true);
    setError(null);
    try {
      const payload = questions.map((question) => ({
        question_id: question.id,
        selected_option_id: answers[question.id] ?? null,
      }));
      const response = await apiClient.student.submitWeeklyRecommendationQuiz(quizId, payload);
      setResult(response);
    } catch (e: any) {
      setError(e?.message || "Your answers could not be submitted. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout>
      <main className="mx-auto max-w-4xl space-y-6 px-4 py-6 sm:px-6">
        <Link href="/student/weekly-reports" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 hover:text-[#594fb6]"><ArrowLeft size={16}/> Back to weekly reports</Link>
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#766ebd]">Targeted practice</p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">15-question practice set</h1>
          <p className="mt-2 text-sm text-slate-600">Questions are selected from the recommended learning area, prioritizing questions you have not answered before.</p>
        </div>

        {error && <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div>}
        {loading ? <div className="flex items-center justify-center gap-2 py-16 text-sm text-slate-500"><Loader2 className="animate-spin" size={18}/> Preparing your questions…</div> : null}

        {!loading && !result && questions.length > 0 && (
          <>
            <div className="flex items-center justify-between rounded-xl border bg-white px-4 py-3 text-sm"><span className="font-medium text-slate-700">{Object.values(answers).filter((v) => v !== null && v !== undefined).length} of {questions.length} answered</span><span className="text-slate-500">Unanswered questions are submitted as blank.</span></div>
            <div className="space-y-4">
              {questions.map((question, index) => (
                <section key={question.id} className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
                  <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[#766ebd]">Question {index + 1} of 15</p>
                  <div className="text-sm font-medium leading-6 text-slate-900 whitespace-pre-wrap">{question.question_text}</div>
                  {question.question_image && <img src={question.question_image} alt="" className="mt-3 max-h-64 rounded-lg object-contain"/>}
                  <div className="mt-4 space-y-2">
                    {question.options.map((option, optionIndex) => (
                      <label key={option.id} className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm transition ${answers[question.id] === option.id ? "border-[#594fb6] bg-violet-50" : "border-slate-200 hover:bg-slate-50"}`}>
                        <input type="radio" name={`q-${question.id}`} className="mt-0.5 accent-[#594fb6]" checked={answers[question.id] === option.id} onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}/>
                        <span className="font-semibold text-slate-500">{String.fromCharCode(65 + optionIndex)}.</span>
                        <span>{option.option_text}</span>
                      </label>
                    ))}
                  </div>
                </section>
              ))}
            </div>
            <div className="flex justify-end"><button onClick={() => void submit()} disabled={submitting || questions.length !== 15} className="inline-flex items-center gap-2 rounded-lg bg-[#594fb6] px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{submitting && <Loader2 size={16} className="animate-spin"/>}Submit practice set</button></div>
          </>
        )}

        {result && (
          <section className="rounded-2xl border border-emerald-200 bg-white p-7 text-center">
            <CheckCircle2 className="mx-auto text-emerald-600" size={42}/>
            <h2 className="mt-3 text-xl font-bold text-slate-900">Practice completed</h2>
            <p className="mt-2 text-3xl font-bold text-[#594fb6]">{result.score} / {result.total}</p>
            <p className="mt-1 text-sm text-slate-600">{Number(result.percentage || 0).toFixed(1)}% accuracy</p>
            <div className="mt-6 flex flex-wrap justify-center gap-2"><Link href="/student/weekly-reports" className="rounded-lg bg-[#594fb6] px-4 py-2.5 text-sm font-semibold text-white">Back to weekly reports</Link><button onClick={() => router.push("/student/performance?tab=bloom")} className="rounded-lg border px-4 py-2.5 text-sm font-semibold text-slate-700">View performance insights</button></div>
          </section>
        )}
      </main>
    </StudentLayout>
  );
}
