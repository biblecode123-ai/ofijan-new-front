"use client";

import { useState } from "react";
import {
  AlertCircle, CheckCircle2, ChevronDown, ChevronUp, ClipboardCheck,
  Loader2, RotateCcw, Sparkles, XCircle
} from "lucide-react";
import type { StudyPlanTask } from "@shared/lib/apiTypes";
import RichMathContent from "@shared/components/RichMathContent";
import { QuizChart } from "@shared/components/quiz/QuizChart";
import QuizTable from "@shared/components/quiz/QuizTable";
import OptimizedImage from "@shared/components/OptimizedImage";
import { BACKEND_URL } from "@shared/lib/config";
import { studyPlanApi } from "../studyPlanApi";

type QuizQuestion = {
  id: number;
  question_text: string;
  question_image?: string | null;
  images?: Array<{ id?: number; url?: string; image_url?: string; alt_text?: string | null }>;
  visualization_data?: { chart?: any; table?: any } | null;
  passage?: { title?: string | null; content?: string; instructions?: Array<{ id?: number; content?: string } | string> } | null;
  instructions?: Array<{ id?: number; content?: string } | string>;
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
  onCompleted?: () => void;
  onRequestRevision?: () => void;
  revisionLoading?: boolean;
}

export default function StudyTaskQuiz({
  task,
  onCompleted,
  onRequestRevision,
  revisionLoading = false,
}: StudyTaskQuizProps) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [quiz, setQuiz] = useState<{ id: number | string; size: number } | null>(null);
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<number, number | null>>({});
  const [result, setResult] = useState<{ quiz: { id: number; score: number; total: number; percentage: number }; details: QuizResultDetail[] } | null>(null);
  const [showReview, setShowReview] = useState(true);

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
      setQuiz(response.quiz);
      setQuestions(response.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : "The topic quiz could not be prepared.");
    } finally {
      setLoading(false);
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

      try {
        const reviewed = await studyPlanApi.getQuizResult(quiz.id);
        setResult(reviewed);
      } catch {
        setError("Your score was saved, but the detailed answer review is temporarily unavailable.");
      }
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
            <p className="mt-0.5 text-[10px] text-slate-500">Check what you learned with approved topic questions.</p>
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
          disabled={loading || submitting}
          className="inline-flex items-center gap-2 rounded-xl bg-[#594fb6] px-3.5 py-2.5 text-[11px] font-extrabold text-white transition hover:bg-[#483e9d] disabled:cursor-wait disabled:opacity-60"
        >
          {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : score ? <CheckCircle2 className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
          {loading ? "Preparing…" : score ? "Review result" : quiz ? "Continue quiz" : "Start topic check"}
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
                      <div className="text-sm font-semibold leading-6 text-slate-900"><RichMathContent>{question.question_text}</RichMathContent></div>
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
                    {question.images?.map((image, imageIndex) => {
                      const imageUrl = resolveQuestionImage(image.url || image.image_url);
                      if (!imageUrl || imageUrl === resolveQuestionImage(question.question_image)) return null;
                      return <img key={image.id || imageIndex} src={imageUrl} alt={image.alt_text || `Question illustration ${imageIndex + 1}`} loading="lazy" className="mx-auto mt-4 max-h-[420px] max-w-full rounded-xl border border-slate-200 object-contain sm:ml-10" />;
                    })}
                    {question.passage?.content && (
                      <section className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:ml-10">
                        {question.passage.title && <h4 className="mb-2 text-xs font-extrabold text-amber-900">{question.passage.title}</h4>}
                        {question.passage.instructions?.map((item, itemIndex) => <div key={itemIndex} className="mb-2 text-xs text-amber-900"><RichMathContent>{typeof item === "string" ? item : item.content || ""}</RichMathContent></div>)}
                        <RichMathContent className="text-sm text-slate-800">{question.passage.content}</RichMathContent>
                      </section>
                    )}
                    {question.instructions?.map((item, itemIndex) => <div key={itemIndex} className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3 text-xs text-blue-900 sm:ml-10"><RichMathContent>{typeof item === "string" ? item : item.content || ""}</RichMathContent></div>)}
                    <div className="sm:ml-10">
                      <QuizChart chart={question.visualization_data?.chart} className="mt-4 rounded-lg border border-slate-200 p-3" />
                      <QuizTable table={question.visualization_data?.table} className="mt-4 rounded-lg border border-slate-200 p-3" />
                    </div>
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
                            <div className="text-xs leading-5 text-slate-700"><RichMathContent>{option.option_text}</RichMathContent></div>
                          </label>
                        );
                      })}
                    </div>
                  </article>
                ))}
              </div>

              <div className="mt-5 flex flex-col gap-3 border-t border-slate-100 pt-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-[10px] leading-5 text-slate-500">Take your time. Your result will update your measured topic mastery.</p>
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
                <button type="button" onClick={() => setShowReview((value) => !value)} className="text-[10px] font-extrabold text-[#594fb6] hover:underline">{showReview ? "Hide review" : "Show review"}</button>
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
                          <div className="text-xs font-extrabold leading-5 text-slate-900"><span>{index + 1}.</span> <RichMathContent>{detail.question_text}</RichMathContent></div>
                        </div>
                        <div className="mt-3 grid gap-2 pl-6 text-[11px]">
                          <div className={detail.is_correct ? "text-emerald-700" : "text-rose-700"}><strong>Your answer:</strong> <RichMathContent>{selected?.option_text || "Not answered"}</RichMathContent></div>
                          {!detail.is_correct && <div className="text-emerald-700"><strong>Correct answer:</strong> <RichMathContent>{correct?.option_text || "Not available"}</RichMathContent></div>}
                          {detail.explanation && <div className="rounded-lg bg-violet-50 px-3 py-2.5 leading-5 text-slate-600"><strong className="text-violet-900">Explanation:</strong> <RichMathContent>{detail.explanation}</RichMathContent></div>}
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
