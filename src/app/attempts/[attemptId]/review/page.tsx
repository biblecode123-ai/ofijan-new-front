"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2, AlertTriangle, CheckCircle2, XCircle, MinusCircle, ChevronLeft, Trophy,
} from "lucide-react";
import { quizEngineApi } from "@shared/lib/apiClient";
import MathText from "@shared/components/MathText";
import ReviewQuestionContext from "@shared/components/ReviewQuestionContext";
import type { QuizEngineResult, QuizEngineReviewQuestion } from "@shared/lib/apiTypes";

/**
 * Answer Review — per-question breakdown of a finalised attempt.
 *
 * Consumes the `questions` review block added to the quiz-engine result
 * payload: each entry carries the student's selected option, the correct
 * option, per-option correctness/selected flags, and an explanation.
 */
export default function AttemptReviewPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params?.attemptId ?? null;
  const router = useRouter();
  const [result, setResult] = useState<QuizEngineResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!attemptId) return;
    let cancelled = false;
    (async () => {
      try {
        const res = (await quizEngineApi.getResult(attemptId)) as { data?: QuizEngineResult };
        const data = (res?.data ?? res) as QuizEngineResult;
        if (!cancelled) setResult(data);
      } catch (e) {
        if (!cancelled) setError(e instanceof Error ? e.message : "Failed to load review");
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [attemptId]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error || !result) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Couldn&apos;t load your review</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={() => attemptId && router.push(`/attempts/${attemptId}/review`)}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  const reviewQuestions = result.questions ?? [];
  const pct = Math.round((result.percentage ?? 0) * 100) / 100;

  return (
    <main className="min-h-screen bg-gray-50">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-6">
          <Link
            href={`/attempts/${attemptId}/result`}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-primary transition-colors"
          >
            <ChevronLeft className="w-4 h-4" /> Back to result
          </Link>
          <div className="inline-flex items-center gap-2 text-sm font-bold text-gray-700">
            <Trophy className="w-4 h-4 text-primary" />
            {result.correct_answers} / {result.total_questions} · {pct}%
          </div>
        </div>

        <h1 className="text-2xl md:text-3xl font-extrabold text-gray-900 mb-2">Answer Review</h1>
        <p className="text-sm text-gray-500 mb-8">
          See exactly which answers were right, what you chose, and why the correct answer is correct.
        </p>

        {reviewQuestions.length === 0 ? (
          <div className="bg-white rounded-3xl p-8 border border-dashed border-gray-300 text-center">
            <AlertTriangle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
            <p className="text-gray-600 font-medium mb-1">No review data for this attempt</p>
            <p className="text-sm text-gray-400">
              The per-question review is only available for attempts finalised after the quiz engine update.
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {reviewQuestions.map((q, index) => (
              <ReviewCard key={q.question_id} q={q} index={index} />
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

function ReviewCard({ q, index }: { q: QuizEngineReviewQuestion; index: number }) {
  const selected = q.options.find(o => o.selected);
  const correct = q.options.find(o => o.is_correct);
  // Prefer the server's status, which keeps unanswered apart from wrong.
  const status = q.answer_status ?? (!q.answered ? "unanswered" : q.is_correct ? "correct" : "incorrect");

  return (
    <div className="bg-white rounded-2xl p-5 border border-gray-100 shadow-sm">
      <div className="flex items-start gap-3 mb-4">
        <span className={`flex-shrink-0 w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${
          status === "correct"
            ? "bg-emerald-50 text-emerald-700"
            : status === "incorrect"
              ? "bg-red-50 text-red-600"
              : "bg-gray-100 text-gray-400"
        }`}>
          {index + 1}
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-gray-900 leading-relaxed mb-1.5"><MathText>{q.question_text}</MathText></p>
          <span className={`inline-flex items-center gap-1.5 text-xs font-bold rounded-full px-2.5 py-1 ${
            status === "unanswered"
              ? "bg-gray-100 text-gray-500"
              : status === "correct"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-red-50 text-red-600"
          }`}>
            {status === "unanswered" ? (
              <><MinusCircle className="w-3.5 h-3.5" /> Unanswered</>
            ) : status === "correct" ? (
              <><CheckCircle2 className="w-3.5 h-3.5" /> Correct</>
            ) : (
              <><XCircle className="w-3.5 h-3.5" /> Incorrect</>
            )}
          </span>
        </div>
      </div>

      <div className="space-y-2">
        <ReviewLine label="Your Answer" text={selected ? `${letterFor(selected.option_id, q)}. ${selected.option_text}` : "—"} tone={status === "correct" ? "good" : status === "incorrect" ? "bad" : "muted"} mathText />
        <ReviewLine label="Correct Answer" text={correct ? `${letterFor(correct.option_id, q)}. ${correct.option_text}` : "—"} tone="good" mathText />
      </div>

      {q.explanation && (
        <div className="mt-4 bg-primary/5 border border-primary/10 rounded-xl px-4 py-3">
          <p className="text-xs font-bold text-primary uppercase tracking-wide mb-1">Explanation</p>
          <p className="text-sm text-gray-700 leading-relaxed"><MathText>{q.explanation}</MathText></p>
        </div>
      )}

      <ReviewQuestionContext
        places={q.places}
        notes={q.related_notes}
        versionChanged={Boolean(q.version?.changed_since_answered)}
      />
    </div>
  );
}

function ReviewLine({ label, text, tone, mathText }: { label: string; text: string; tone: "good" | "bad" | "muted"; mathText?: boolean }) {
  const toneClass =
    tone === "good" ? "text-emerald-700"
      : tone === "bad" ? "text-red-600"
        : "text-gray-400";
  return (
    <div className="flex items-start gap-3 bg-gray-50 rounded-xl px-4 py-2.5">
      <span className="flex-shrink-0 text-xs font-bold text-gray-400 uppercase tracking-wide pt-0.5 w-28">{label}</span>
      <span className={`text-sm font-medium ${toneClass}`}>
        {mathText ? <MathText>{text}</MathText> : text}
      </span>
    </div>
  );
}

/** Deterministic A/B/C/D… letter for an option based on its position in the review block. */
function letterFor(optionId: number, q: QuizEngineReviewQuestion): string {
  const idx = q.options.findIndex(o => o.option_id === optionId);
  return idx >= 0 ? String.fromCharCode(65 + idx) : "?";
}
