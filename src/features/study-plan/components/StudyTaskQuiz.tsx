"use client";

import { useState } from "react";
import {
  AlertCircle, CheckCircle2, ChevronDown, ChevronUp, ClipboardCheck,
  Loader2, RotateCcw, Sparkles, XCircle
} from "lucide-react";
import type { StudyPlanTask } from "@shared/lib/apiTypes";
import MathText from "@shared/components/MathText";
import OptimizedImage from "@shared/components/OptimizedImage";
import { BACKEND_URL } from "@shared/lib/config";
import { studyPlanApi } from "../studyPlanApi";

type QuizQuestion = {
  id: number;
  question_text: string;
  question_image?: string | null;
  options: { id: number; option_text: string }[];
};

type QuizResultDetail = {
  question_id: number;
  question_text: string;
  is_correct: boolean;
  selected_option_id: number | null;
  correct_option_id: number | null;
  explanation?: string | null;
  options: { id: number; option_text: string; is_correct?: boolean }[];
};

function getPracticePerformanceLabel(percentage: number): string {
  if (percentage >= 90) return "Outstanding";
  if (percentage >= 80) return "Excellent";
  if (percentage >= 70) return "Good";
  if (percentage >= 50) return "Needs Improvement";
  return "Critical";
}

function resolveQuestionImage(value?: string | null): string | null {
  const path = value?.trim();
  if (!path) return null;
  if (/^(https?:\/\/|data:|blob:)/i.test(path)) return path;
  return `${BACKEND_URL}/${path.replace(/^\/+/, "")}`;
}

interface StudyTaskQuizProps {
  task: StudyPlanTask;
  availableQuestionCount?: number | null;
  onCompleted?: () => void;
  onRequestRevision?: () => void;
  revisionLoading?: boolean;
}

export default function StudyTaskQuiz({
  task,
  availableQuestionCount = null,
  onCompleted,
  onRequestRevision,
  revisionLoading = false,
}: StudyTaskQuizProps) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState<{ id: number | string; size: number; selection?: { bloom_focus?: string | null; bloom_focus_accuracy?: number | null; bloom_focus_questions?: number; note?: string } } | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [result, setResult] = useState<{ quiz: { id: number; score: number; total: number; percentage: number }; details: QuizResultDetail[] } | null>(null);
  const [showReview, setShowReview] = useState(true);
  const [reviewLoading, setReviewLoading] = useState(false);

  const startQuiz = async () => {
    setExpanded(true);
    setLoading(true);
    setError("");
    setResult(null);
    setQuiz(null);
    setQuestions([]);
    setAnswers({});
    try {
      const response = await studyPlanApi.generateQuiz(task.id, 5);
      if (!response.questions?.length || !response.quiz?.id) {
        setError("No approved practice questions are available for this topic yet.");
        return;
      }
      setQuiz({ ...response.quiz, selection: response.selection });
      setQuestions(response.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The topic quiz could not be prepared.");
    } finally {
      setLoading(false);
    }
  };

  const loadQuizReview = async () => {
    if (!quiz) return;
    setReviewLoading(true);
    setError("");
    try {
      const reviewed = await studyPlanApi.getQuizResult(quiz.id);
      setResult(reviewed);
    } catch {
      setError("Your score is saved, but the detailed answer review is still unavailable. You can retry without submitting again.");
    } finally {
      setReviewLoading(false);
    }
  };

  const submitQuiz = async () => {
    if (!quiz || questions.length === 0) return;
    if (questions.some((question) => answers[question.id] == null)) {
      setError("Answer every question before submitting your practice check.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const submitted = await studyPlanApi.submitQuiz(
        quiz.id,
        questions.map((question) => ({
          question_id: question.id,
          selected_option_id: answers[question.id] ?? null,
        })),
      );
      setResult({
        quiz: {
          id: Number(quiz.id),
          score: submitted.score,
          total: submitted.total,
          percentage: submitted.percentage,
        },
        details: [],
      });
      setShowReview(true);
      onCompleted?.();

      await loadQuizReview();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your answers could not be submitted. Please retry.");
    } finally {
      setSubmitting(false);
    }
  };

  const score = result?.quiz;
  const answered = Object.values(answers).filter((value) => value != null).length;

  return (
    <section className="mt-4 overflow-hidden rounded-2xl border border-violet-100 bg-gradient-to-br from-violet-50/90 to-white">
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5 sm:px-5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#594fb6] text-white shadow-sm shadow-violet-900/15">
            <ClipboardCheck className="h-4.5 w-4.5" />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-slate-900">Step 2 · Practice</p>
            <p className="mt-0.5 text-[10px] text-slate-500">{availableQuestionCount === 0 ? "No approved practice questions are currently available for this topic." : availableQuestionCount != null ? `${availableQuestionCount} approved topic question(s) available for practice.` : "Check what you learned with approved topic questions."}</p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => {
            if (result) {
              setExpanded((value) => !value);
              return;
            }
            if (quiz) {
              setExpanded((value) => !value);
              return;
            }
            void startQuiz();
          }}
          disabled={loading || submitting || (availableQuestionCount === 0 && !result)}
          className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-3.5 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#483e9d] disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : score ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          {loading ? "Preparing…" : score ? "Review result" : quiz ? "Continue quiz" : availableQuestionCount === 0 ? "Practice unavailable" : "Start topic check"}
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <div className="border-t border-violet-100 bg-white/80 px-4 py-4 sm:px-5">
          {error && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs leading-5 text-amber-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && (
            <div className="flex items-center justify-center gap-2 py-8 text-xs font-semibold text-slate-500">
              <Loader2 className="h-4 w-4 animate-spin text-[#594fb6]" /> Selecting approved questions for this topic…
            </div>
          )}

          {quiz && !result && !loading && (
            <>
              {quiz.selection?.bloom_focus && (
                <div className="mb-4 rounded-xl border border-violet-100 bg-violet-50 px-3.5 py-3">
                  <p className="text-[10px] font-extrabold uppercase tracking-wider text-violet-800">Targeted thinking practice</p>
                  <p className="mt-1 text-xs font-bold text-slate-900">
                    Ofijan prioritized {quiz.selection.bloom_focus} questions
                    {quiz.selection.bloom_focus_accuracy != null ? ` · ${Number(quiz.selection.bloom_focus_accuracy).toFixed(0)}% recent accuracy` : ""}.
                  </p>
                  <p className="mt-1 text-[10px] leading-4 text-slate-600">
                    {quiz.selection.bloom_focus_questions ?? 0} of {quiz.size} questions target this thinking level. This is based on your course evidence, not a new readiness score.
                  </p>
                </div>
              )}
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-black text-slate-900">Check what you remember</p>
                  <p className="mt-1 text-[10px] text-slate-500">Your answers are scored after submission. Correct answers stay hidden until then.</p>
                </div>
                <span className="shrink-0 rounded-lg bg-violet-100 px-2.5 py-1.5 text-[10px] font-extrabold text-violet-800">{answered}/{questions.length} answered</span>
              </div>

              <div className="space-y-4">
                {questions.map((question, questionIndex) => (
                  <article key={question.id} className="rounded-xl border border-slate-200 bg-white p-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-slate-100 text-[10px] font-black text-slate-600">{questionIndex + 1}</span>
                      <MathText as="p" className="whitespace-pre-wrap text-sm font-semibold leading-6 text-slate-900">{question.question_text}</MathText>
                    </div>
                    {resolveQuestionImage(question.question_image) && (
                      <div className="mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-50 sm:ml-10">
                        <OptimizedImage
                          src={resolveQuestionImage(question.question_image)!}
                          alt={`Illustration for question ${questionIndex + 1}`}
                          width={960}
                          height={640}
                          className="mx-auto max-h-[420px] w-full object-contain"
                        />
                      </div>
                    )}
                    <div className="mt-4 grid gap-2 sm:pl-10">
                      {question.options.map((option, optionIndex) => {
                        const selected = answers[question.id] === option.id;
                        return (
                          <label
                            key={option.id}
                            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3.5 py-3 transition ${selected ? "border-[#594fb6] bg-violet-50 ring-2 ring-violet-100" : "border-slate-200 bg-white hover:border-violet-200 hover:bg-violet-50/40"}`}
                          >
                            <input
                              type="radio"
                              name={`study-quiz-${quiz.id}-${question.id}`}
                              value={option.id}
                              checked={selected}
                              onChange={() => setAnswers((current) => ({ ...current, [question.id]: option.id }))}
                              className="mt-0.5 h-4 w-4 accent-[#594fb6]"
                            />
                            <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 text-[9px] font-black text-slate-500">{String.fromCharCode(65 + optionIndex)}</span>
                            <MathText className="text-xs leading-5 text-slate-700">{option.option_text}</MathText>
                          </label>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] leading-5 text-slate-500">Take your time. Your answers add to your learning evidence; Ofijan only labels mastery when enough distinct questions have been answered.</p>
                <button type="button" onClick={() => void submitQuiz()} disabled={submitting || answered !== questions.length} className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-xs font-extrabold text-white transition hover:bg-[#483e9d] disabled:cursor-not-allowed disabled:opacity-45">
                  {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  {submitting ? "Scoring your answers…" : "Submit answers"}
                </button>
              </div>
            </>
          )}

          {result && score && (
            <div>
              <div className="flex flex-col gap-4 rounded-2xl bg-[#17143f] p-5 text-white sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="text-[10px] font-extrabold uppercase tracking-[0.15em] text-violet-200">Practice result</p>
                  <p className="mt-2 text-3xl font-black tabular-nums">{score.score}<span className="text-lg text-white/45">/{score.total}</span></p>
                  <p className="mt-1 text-xs text-white/65">{score.percentage}% topic accuracy on this attempt</p>
                  <span className={`mt-3 inline-flex rounded-lg px-2.5 py-1.5 text-[10px] font-extrabold ${score.percentage >= 80 ? "bg-emerald-400/15 text-emerald-200" : score.percentage >= 70 ? "bg-sky-400/15 text-sky-200" : score.percentage >= 50 ? "bg-amber-400/15 text-amber-200" : "bg-rose-400/15 text-rose-200"}`}>{getPracticePerformanceLabel(score.percentage)}</span>
                </div>
                <div className={`flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 text-xl font-black tabular-nums ${score.percentage >= 70 ? "border-emerald-300 text-emerald-200" : "border-amber-300 text-amber-200"}`}>{Math.round(score.percentage)}%</div>
              </div>
              <div className="mt-4 flex items-center justify-between gap-3">
                <div><p className="text-sm font-black text-slate-900">Step 3 · Review your answers</p><p className="mt-1 text-[10px] text-slate-500">Understand each correct answer and read the explanation where one is available.</p></div>
                <div className="flex items-center gap-3">
                  {result.details.length === 0 && (
                    <button type="button" onClick={() => void loadQuizReview()} disabled={reviewLoading} className="text-[10px] font-extrabold text-violet-700 hover:underline disabled:opacity-50">
                      {reviewLoading ? "Loading…" : "Retry review"}
                    </button>
                  )}
                  <button type="button" onClick={() => setShowReview((value) => !value)} className="text-[10px] font-extrabold text-[#594fb6] hover:underline">{showReview ? "Hide review" : "Show review"}</button>
                </div>
              </div>
              {showReview && (
                <div className="mt-3 space-y-3">
                  {result.details.map((detail, index) => {
                    const selected = detail.options.find((option) => option.id === detail.selected_option_id);
                    const correct = detail.options.find((option) => option.id === detail.correct_option_id);
                    return (
                      <article key={detail.question_id} className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-start gap-2">
                          {detail.is_correct ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />}
                          <p className="text-xs font-extrabold leading-5 text-slate-900"><span>{index + 1}.</span> <MathText>{detail.question_text}</MathText></p>
                        </div>
                        <div className="mt-3 grid gap-2 pl-6 text-[11px]">
                          <p className={detail.is_correct ? "text-emerald-700" : "text-rose-700"}><strong>Your answer:</strong> <MathText>{selected?.option_text || "Not answered"}</MathText></p>
                          {!detail.is_correct && <p className="text-emerald-700"><strong>Correct answer:</strong> <MathText>{correct?.option_text || "Not available"}</MathText></p>}
                          {detail.explanation && <div className="rounded-lg bg-violet-50 px-3 py-2.5 leading-5 text-slate-600"><strong className="text-violet-900">Explanation:</strong> <MathText>{detail.explanation}</MathText></div>}
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
              {score.percentage < 65 && onRequestRevision && (
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <p className="text-xs font-extrabold text-amber-950">This topic may need another review.</p>
                    <p className="mt-1 text-[10px] leading-5 text-amber-800">Check your cumulative topic evidence and schedule a focused revision session when the evidence supports it.</p>
                  </div>
                  <button
                    type="button"
                    onClick={onRequestRevision}
                    disabled={revisionLoading}
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-lg bg-amber-700 px-3.5 py-2.5 text-[10px] font-extrabold text-white transition hover:bg-amber-800 disabled:cursor-wait disabled:opacity-60"
                  >
                    {revisionLoading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
                    {revisionLoading ? "Checking topic evidence…" : "Check & schedule revision"}
                  </button>
                </div>
              )}
              <div className="mt-4 flex flex-wrap justify-end gap-2">
                <button type="button" onClick={() => { setQuiz(null); setQuestions([]); setResult(null); setAnswers({}); setError(""); }} className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-[11px] font-extrabold text-slate-600 transition hover:bg-slate-50"><RotateCcw className="h-3.5 w-3.5" /> Another set</button>
                <button type="button" onClick={() => setExpanded(false)} className="rounded-xl bg-[#594fb6] px-4 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#483e9d]">Done</button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
