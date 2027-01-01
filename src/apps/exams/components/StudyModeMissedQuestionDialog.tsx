"use client";

import React from "react";
import { Brain, X } from "lucide-react";

export interface StudyModeMissedQuestion {
  questionId: number;
  questionText: string;
  selectedAnswer: string;
  correctAnswer: string;
  explanation?: string;
  courseName?: string;
  learningArea?: string;
  bloomLevel?: string;
  difficulty?: string;
}

interface Props {
  open: boolean;
  missedQuestions: StudyModeMissedQuestion[];
  showDetails: boolean;
  onShowDetails: () => void;
  onCloseDetails: () => void;
  onContinue: () => void;
  dontShowAgain: boolean;
  onDontShowAgainChange: (checked: boolean) => void;
}

const label = (value?: string) => value?.trim() || "Not classified";

export default function StudyModeMissedQuestionDialog({
  open,
  missedQuestions,
  showDetails,
  onShowDetails,
  onCloseDetails,
  onContinue,
  dontShowAgain,
  onDontShowAgainChange,
}: Props) {
  if (!open) return null;

  const countBy = (key: "bloomLevel" | "difficulty") => {
    const counts = new Map<string, number>();
    missedQuestions.forEach((item) => {
      const value = label(item[key]);
      counts.set(value, (counts.get(value) ?? 0) + 1);
    });
    return Array.from(counts.entries()).sort((a, b) => b[1] - a[1]);
  };

  const courseCounts = new Map<string, number>();
  missedQuestions.forEach((item) => {
    const value = label(item.learningArea || item.courseName);
    courseCounts.set(value, (courseCounts.get(value) ?? 0) + 1);
  });
  const mainArea = Array.from(courseCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? "Not classified";

  return (
    <div className="fixed inset-0 z-[100] flex items-end justify-center bg-slate-950/55 p-0 sm:items-center sm:p-5" role="presentation">
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="study-miss-title"
        className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl sm:rounded-2xl sm:p-7"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full bg-violet-50 px-3 py-1 text-xs font-bold text-violet-700">
              <Brain className="h-3.5 w-3.5" /> Study insight
            </div>
            <h2 id="study-miss-title" className="text-xl font-extrabold text-slate-900">
              Let's review what you're missing
            </h2>
            <p className="mt-1 text-sm text-slate-600">
              You've missed {missedQuestions.length} questions in this study session. A quick review can help you correct the pattern.
            </p>
          </div>
          <button type="button" onClick={onContinue} aria-label="Continue studying" className="rounded-full p-2 text-slate-500 hover:bg-slate-100">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-violet-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-violet-700">Missed</p>
            <p className="mt-1 text-3xl font-extrabold text-violet-950">{missedQuestions.length}</p>
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Main shared area</p>
            <p className="mt-1 text-sm font-bold text-slate-900">{mainArea}</p>
          </div>
        </div>

        <div className="mt-3 grid grid-cols-2 gap-3">
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Bloom levels</p>
            <div className="mt-2 space-y-1.5">
              {countBy("bloomLevel").map(([name, count]) => (
                <div key={name} className="flex justify-between gap-2 text-sm">
                  <span className="text-slate-700">{name}</span><strong className="text-slate-900">{count}</strong>
                </div>
              ))}
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">Difficulty</p>
            <div className="mt-2 space-y-1.5">
              {countBy("difficulty").map(([name, count]) => (
                <div key={name} className="flex justify-between gap-2 text-sm">
                  <span className="capitalize text-slate-700">{name}</span><strong className="text-slate-900">{count}</strong>
                </div>
              ))}
            </div>
          </div>
        </div>

        {showDetails && (
          <div className="mt-5 border-t border-slate-200 pt-4">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-bold text-slate-900">Review each missed question</h3>
              <button type="button" onClick={onCloseDetails} className="text-sm font-semibold text-violet-700 hover:text-violet-900">Close details</button>
            </div>
            <div className="space-y-3">
              {missedQuestions.map((item, index) => (
                <article key={item.questionId} className="rounded-xl border border-slate-200 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-500">Question {index + 1} · {label(item.learningArea || item.courseName)}</p>
                  <p className="mt-2 text-sm font-semibold leading-6 text-slate-900">{item.questionText}</p>
                  <p className="mt-3 text-sm text-rose-700"><strong>Your answer:</strong> {item.selectedAnswer || "No answer"}</p>
                  <p className="mt-1 text-sm text-emerald-700"><strong>Correct answer:</strong> {item.correctAnswer || "Unavailable"}</p>
                  {item.explanation && <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-slate-600">{item.explanation}</p>}
                  <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="rounded-full bg-slate-100 px-2.5 py-1">Bloom: {label(item.bloomLevel)}</span>
                    <span className="rounded-full bg-slate-100 px-2.5 py-1">Difficulty: {label(item.difficulty)}</span>
                  </div>
                </article>
              ))}
            </div>
          </div>
        )}

        <label className="mt-5 flex cursor-pointer items-start gap-2 text-sm text-slate-600">
          <input
            type="checkbox"
            checked={dontShowAgain}
            onChange={(event) => onDontShowAgainChange(event.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-slate-300 accent-violet-700"
          />
          Don't show again this session
        </label>

        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          {!showDetails && (
            <button type="button" onClick={onShowDetails} className="rounded-xl border border-violet-200 px-5 py-3 text-sm font-bold text-violet-700 hover:bg-violet-50">
              See details
            </button>
          )}
          <button type="button" onClick={onContinue} className="rounded-xl bg-[#594fb6] px-6 py-3 text-sm font-bold text-white hover:bg-[#4b42a4]">
            Continue studying
          </button>
        </div>
      </section>
    </div>
  );
}
