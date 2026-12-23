"use client";

import { useState } from "react";
import { CheckCircle2, Clock3, RotateCcw, XCircle } from "lucide-react";

type TrackId = "exit" | "gat";

interface PracticeOption {
  id: string;
  text: string;
}

interface PracticeSample {
  id: TrackId;
  tabLabel: string;
  subject: string;
  questionNumber: number;
  totalQuestions: number;
  progressPercent: number;
  timeRemaining: string;
  question: string;
  options: PracticeOption[];
  correctId: string;
  explanation: string;
}

const SAMPLES: Record<TrackId, PracticeSample> = {
  exit: {
    id: "exit",
    tabLabel: "Exit Exam",
    subject: "Computer Science",
    questionNumber: 14,
    totalQuestions: 100,
    progressPercent: 14,
    timeRemaining: "42:18",
    question: "Which data structure operates on a First-In, First-Out (FIFO) principle?",
    options: [
      { id: "A", text: "Stack" },
      { id: "B", text: "Queue" },
      { id: "C", text: "Binary Heap" },
      { id: "D", text: "Adjacency Matrix" },
    ],
    correctId: "B",
    explanation:
      "A queue inserts elements at the back (enqueue) and removes them from the front (dequeue), so the earliest item added is served first.",
  },
  gat: {
    id: "gat",
    tabLabel: "NGAT / GAT",
    subject: "Quantitative Reasoning",
    questionNumber: 8,
    totalQuestions: 40,
    progressPercent: 20,
    timeRemaining: "18:45",
    question:
      "A student scores 72, 80, and 88 on three tests. What score is needed on the 4th test for an average of 82?",
    options: [
      { id: "A", text: "84" },
      { id: "B", text: "86" },
      { id: "C", text: "88" },
      { id: "D", text: "90" },
    ],
    correctId: "C",
    explanation:
      "Four tests averaging 82 need 4 × 82 = 328 total points. Since 72 + 80 + 88 = 240, the 4th score must be 328 − 240 = 88.",
  },
};

const TRACK_ORDER: TrackId[] = ["exit", "gat"];

export default function HeroPracticePreview() {
  const [activeTrack, setActiveTrack] = useState<TrackId>("exit");
  // Pre-select the correct answer on the Exit Exam tab so first-time visitors
  // immediately see instant feedback and explanations, while leaving GAT open to try.
  const [selectedByTrack, setSelectedByTrack] = useState<Record<TrackId, string | null>>({
    exit: "B",
    gat: null,
  });

  const sample = SAMPLES[activeTrack];
  const selectedId = selectedByTrack[activeTrack];
  const isAnswered = selectedId !== null;
  const isCorrect = selectedId === sample.correctId;

  const handleSelect = (optionId: string) => {
    setSelectedByTrack((prev) => ({
      ...prev,
      [activeTrack]: optionId,
    }));
  };

  const handleReset = () => {
    setSelectedByTrack((prev) => ({
      ...prev,
      [activeTrack]: null,
    }));
  };

  return (
    <div className="relative w-full lg:ml-auto lg:max-w-[34rem]">
      {/* Subtle layered backplate echoing stacked exam sheets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-2.5 -right-2.5 hidden h-full w-full rounded-2xl border border-primary/15 bg-accent/60 sm:block"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-3 -top-3 hidden h-12 w-12 rounded-full bg-gold/25 sm:block"
      />

      <div className="relative overflow-hidden rounded-2xl border border-line bg-white shadow-[0_24px_60px_-28px_rgba(33,28,70,0.22),0_2px_8px_rgba(33,28,70,0.04)]">
        {/* Session header: track toggle + timer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-mist/80 px-3.5 py-2.5 sm:px-5 sm:py-3">
          <div
            role="tablist"
            aria-label="Exam preview track"
            className="inline-flex min-w-0 items-center rounded-lg border border-line bg-white p-0.5 shadow-[0_1px_2px_rgba(33,28,70,0.04)]"
          >
            {TRACK_ORDER.map((trackId) => {
              const item = SAMPLES[trackId];
              const isActive = activeTrack === trackId;
              return (
                <button
                  key={trackId}
                  id={`hero-tab-${trackId}`}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`hero-panel-${trackId}`}
                  onClick={() => setActiveTrack(trackId)}
                  className={`whitespace-nowrap rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors sm:px-3 ${
                    isActive
                      ? "bg-primary text-white shadow-sm"
                      : "text-ink-soft hover:bg-mist hover:text-ink"
                  }`}
                >
                  {item.tabLabel}
                </button>
              );
            })}
          </div>

          <div
            className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink tabular-nums"
            aria-label={`Sample timer ${sample.timeRemaining} remaining`}
          >
            <Clock3 className="h-3.5 w-3.5 text-gold-deep" aria-hidden="true" />
            <span>{sample.timeRemaining}</span>
          </div>
        </div>

        {/* Progress hairline */}
        <div className="h-1 w-full bg-line/70" aria-hidden="true">
          <div
            className="h-full bg-primary transition-[width] duration-300"
            style={{ width: `${sample.progressPercent}%` }}
          />
        </div>

        {/* Question panel */}
        <div
          id={`hero-panel-${sample.id}`}
          role="tabpanel"
          aria-labelledby={`hero-tab-${sample.id}`}
          className="p-4 sm:p-5 lg:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <span className="truncate font-semibold text-primary">{sample.subject}</span>
              <span aria-hidden="true" className="text-line">
                •
              </span>
              <span className="font-medium text-ink-soft tabular-nums">
                Question {sample.questionNumber} of {sample.totalQuestions}
              </span>
            </div>
            <span className="shrink-0 rounded-full border border-line bg-mist px-2 py-0.5 text-[11px] font-semibold text-ink-soft">
              Sample
            </span>
          </div>

          <p className="mt-3.5 min-h-[3.25rem] font-display text-[15px] font-semibold leading-snug text-ink sm:text-base sm:leading-6">
            {sample.question}
          </p>

          {/* Answer options */}
          <div
            role="group"
            aria-label="Answer choices"
            className="mt-4 grid grid-cols-1 gap-2 min-[440px]:grid-cols-2 sm:gap-2.5"
          >
            {sample.options.map((option) => {
              const isSelected = selectedId === option.id;
              const isOptionCorrect = option.id === sample.correctId;
              const showCorrectState = isAnswered && isOptionCorrect;
              const showWrongState = isSelected && !isCorrect;

              let buttonClasses =
                "border-line bg-white text-ink hover:border-primary/45 hover:bg-mist/60";
              let badgeClasses = "border-line bg-mist text-ink-soft";

              if (showWrongState) {
                buttonClasses = "border-red-300 bg-red-50/90 text-red-950";
                badgeClasses = "border-red-300 bg-red-100 text-red-800";
              } else if (showCorrectState) {
                buttonClasses = "border-emerald-300 bg-emerald-50/90 text-emerald-950";
                badgeClasses = "border-emerald-300 bg-emerald-100 text-emerald-800";
              } else if (isSelected) {
                buttonClasses = "border-primary bg-accent/60 text-ink";
                badgeClasses = "border-primary bg-primary text-white";
              }

              return (
                <button
                  key={option.id}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleSelect(option.id)}
                  className={`group flex min-h-11 w-full items-center gap-2.5 rounded-xl border px-3 py-2.5 text-left text-sm font-medium transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary ${buttonClasses}`}
                >
                  <span
                    className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-md border text-xs font-bold ${badgeClasses}`}
                  >
                    {option.id}
                  </span>
                  <span className="min-w-0 flex-1 leading-snug">{option.text}</span>
                  {showCorrectState ? (
                    <CheckCircle2
                      className="h-4 w-4 shrink-0 text-emerald-700"
                      aria-hidden="true"
                    />
                  ) : showWrongState ? (
                    <XCircle
                      className="h-4 w-4 shrink-0 text-red-700"
                      aria-hidden="true"
                    />
                  ) : null}
                </button>
              );
            })}
          </div>

          {/* Explanation / prompt slot (fixed comfortable min-height prevents layout jump) */}
          <div aria-live="polite" className="mt-4 min-h-[5.5rem]">
            {isAnswered ? (
              <div className="rounded-r-xl border-l-[3px] border-gold bg-mist/90 px-3.5 py-3">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  {isCorrect ? (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700" aria-hidden="true" />
                      <span className="text-emerald-800">
                        Correct — {sample.correctId}.{" "}
                        {sample.options.find((opt) => opt.id === sample.correctId)?.text}
                      </span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-3.5 w-3.5 shrink-0 text-red-700" aria-hidden="true" />
                      <span className="text-red-800">
                        Not quite — the correct answer is {sample.correctId}.
                      </span>
                    </>
                  )}
                </div>
                <p className="mt-1.5 text-xs leading-5 text-ink-soft sm:text-[13px]">
                  {sample.explanation}
                </p>
              </div>
            ) : (
              <div className="flex h-full min-h-[5.5rem] items-center rounded-xl border border-dashed border-line bg-mist/50 px-4 py-3 text-xs leading-5 text-ink-soft sm:text-[13px]">
                Pick an option above to check your answer and see the step-by-step explanation.
              </div>
            )}
          </div>
        </div>

        {/* Footer metadata */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line bg-mist/50 px-4 py-2.5 text-xs text-ink-soft sm:px-5 lg:px-6">
          <span>Study &amp; timed practice with explanations</span>
          {isAnswered ? (
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 font-semibold text-primary transition-colors hover:text-primary-dark"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Try again
            </button>
          ) : (
            <span className="font-semibold text-primary">Interactive preview</span>
          )}
        </div>
      </div>
    </div>
  );
}
