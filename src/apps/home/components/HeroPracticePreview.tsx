"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, ArrowUpRight, RotateCcw, XCircle } from "lucide-react";

export interface HeroPracticeSample {
  examId: string;
  examTitle: string;
  departmentName: string;
  questionNumber: number;
  totalQuestions: number;
  question: string;
  options: { id: string; text: string }[];
  correctId: string;
  explanation: string | null;
}

export default function HeroPracticePreview({
  sample,
}: {
  sample: HeroPracticeSample | null;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);

  if (!sample) {
    return (
      <div className="rounded-2xl border border-line bg-white p-6 shadow-[0_24px_60px_-28px_rgba(33,28,70,0.22)]">
        <p className="text-xs font-bold uppercase tracking-wider text-primary">Exit Exam practice</p>
        <h2 className="mt-3 font-display text-xl font-bold text-ink">Start with a real exam</h2>
        <p className="mt-2 text-sm leading-6 text-ink-soft">
          Browse published department exams and open a practice set with its available questions and explanations.
        </p>
        <Link
          href="/exams/exit-exam"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:text-primary-dark"
        >
          Find your department <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>
    );
  }

  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === sample.correctId;
  const correctOption = sample.options.find((option) => option.id === sample.correctId);

  return (
    <div className="relative w-full lg:ml-auto lg:max-w-[34rem]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2.5 -right-2.5 hidden h-full w-full rounded-2xl border border-primary/15 bg-accent/60 sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-3 -top-3 hidden h-12 w-12 rounded-full bg-gold/25 sm:block"
      />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-28px_rgba(33,28,70,0.22),0_2px_8px_rgba(33,28,70,0.04)]">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-mist/85 px-4 py-3 sm:px-5 sm:py-3.5">
          <div className="inline-flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-primary" />
            <span className="text-xs font-bold uppercase tracking-wider text-primary">Try a real exam question</span>
          </div>
          <span className="rounded-full border border-line bg-white px-2.5 py-1 text-[11px] font-semibold text-ink-soft">
            Public sample
          </span>
        </div>

        <div className="p-4 sm:p-5 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <p className="truncate font-semibold text-primary">{sample.departmentName}</p>
              <p className="mt-0.5 text-ink-soft">
                {sample.examTitle} · Question {sample.questionNumber} of {sample.totalQuestions.toLocaleString("en-US")}
              </p>
            </div>
            <span className="shrink-0 rounded-full bg-mist px-2 py-1 text-[11px] font-semibold text-ink-soft">
              Sample
            </span>
          </div>

          <p className="mt-4 font-display text-[15px] font-semibold leading-snug text-ink sm:text-base sm:leading-6">
            {sample.question}
          </p>

          <div role="group" aria-label="Answer choices" className="mt-4 grid grid-cols-1 gap-2 min-[440px]:grid-cols-2 sm:gap-2.5">
            {sample.options.map((option) => {
              const isSelected = selectedId === option.id;
              const isOptionCorrect = option.id === sample.correctId;
              const showCorrectState = isAnswered && isOptionCorrect;
              const showWrongState = isSelected && !isCorrect;
              const classes = showWrongState
                ? "border-red-300 bg-red-50/90 text-red-950"
                : showCorrectState
                  ? "border-emerald-300 bg-emerald-50/90 text-emerald-950"
                  : isSelected
                    ? "border-primary bg-accent/60 text-ink"
                    : "border-line bg-white text-ink hover:border-primary/45 hover:bg-mist/60";
              const badgeClasses = showWrongState
                ? "border-red-300 bg-red-100 text-red-800"
                : showCorrectState
                  ? "border-emerald-300 bg-emerald-100 text-emerald-800"
                  : isSelected
                    ? "border-primary bg-primary text-white"
                    : "border-line bg-mist text-ink-soft";

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => setSelectedId(option.id)}
                  className={`group flex min-h-11 w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${classes}`}
                >
                  <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${badgeClasses}`}>
                    {option.id}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">{option.text}</span>
                  {showCorrectState ? (
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  ) : showWrongState ? (
                    <XCircle className="h-4 w-4 shrink-0 text-red-700" aria-hidden="true" />
                  ) : null}
                </button>
              );
            })}
          </div>

          <div aria-live="polite" className="mt-4 min-h-[5.5rem]">
            {isAnswered ? (
              <div className="rounded-r-xl border-l-[3px] border-gold bg-mist/90 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <span className="text-emerald-800">Correct — {sample.correctId}. {correctOption?.text}</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
                      <span className="text-red-800">Not quite — the correct answer is {sample.correctId}.</span>
                    </>
                  )}
                </div>
                {sample.explanation ? (
                  <p className="mt-1.5 text-xs leading-5 text-ink-soft sm:text-[13px]">{sample.explanation}</p>
                ) : (
                  <p className="mt-1.5 text-xs leading-5 text-ink-soft">Review the answer, then open the full exam for more practice.</p>
                )}
              </div>
            ) : (
              <div className="flex min-h-[5.5rem] items-center rounded-xl border border-dashed border-line bg-mist/50 px-4 py-3 text-xs leading-5 text-ink-soft sm:text-[13px]">
                Choose an answer to check it and reveal the explanation.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-mist/50 px-4 py-3 text-xs text-ink-soft sm:px-5 lg:px-6">
          <span>Published free exam sample · Answers shown after selection</span>
          <div className="flex items-center gap-4">
            {isAnswered && (
              <button
                type="button"
                onClick={() => setSelectedId(null)}
                className="inline-flex items-center gap-1 font-semibold text-primary hover:text-primary-dark"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" /> Try again
              </button>
            )}
            <Link href={`/exam/${sample.examId}`} className="inline-flex items-center gap-1 font-semibold text-primary hover:text-primary-dark">
              Full exam <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
