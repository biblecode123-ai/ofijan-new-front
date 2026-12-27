"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";
import type { HomeSampleQuestion } from "../../lib/homeSample";

export interface TryQuestionProps extends HomeSampleQuestion {
  departmentName: string;
  examPath: string;
}

/** One real question from a free exam, answered in place on the homepage. */
export default function TryQuestion({ question, options, explanation, departmentName, examPath }: TryQuestionProps) {
  const [picked, setPicked] = useState<number | null>(null);
  const correctIndex = options.findIndex((o) => o.isCorrect);
  const answered = picked !== null;

  return (
    <SpotlightCard
      theme="light"
      spotlightColor="#594fb6"
      role="region"
      aria-labelledby="home-try-question"
      className="p-5 text-ink sm:p-8"
    >
      <h2 id="home-try-question" className="font-display text-2xl font-semibold">
        Try one question now
      </h2>
      <p className="mt-1 text-ink-soft">{departmentName}</p>
      <p id="home-question-text" className="mt-4 text-lg font-semibold leading-relaxed sm:text-xl">
        {question}
      </p>
      <div role="group" aria-labelledby="home-question-text" className="-mx-2 mt-3">
        {options.map((option, i) => {
          const right = answered && i === correctIndex;
          const wrong = picked === i && !right;
          return (
            <button
              key={option.label + option.text}
              type="button"
              aria-pressed={picked === i}
              onClick={() => setPicked(i)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-4 rounded-xl px-2 py-1.5 text-left text-lg hover:bg-mist focus-visible:outline-3 focus-visible:outline-gold"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-display font-semibold ${
                  right
                    ? "border-[#0b6b4f] bg-[#0b6b4f] text-white"
                    : wrong
                      ? "border-[#a8321f] bg-[#a8321f] text-white"
                      : "border-[#8f87cf] text-primary"
                }`}
              >
                {right ? (
                  <Check aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
                ) : wrong ? (
                  <X aria-hidden="true" className="h-5 w-5" strokeWidth={3} />
                ) : (
                  option.label
                )}
              </span>
              <span className="min-w-0">
                {option.text}
                {right && <span className="sr-only"> (right answer)</span>}
                {wrong && <span className="sr-only"> (not right)</span>}
              </span>
            </button>
          );
        })}
      </div>
      <div aria-live="polite" className="mt-3 min-h-14 border-t border-line pt-3 text-ink-soft">
        {answered ? (
          <p>
            <strong className="text-ink">
              {picked === correctIndex ? "Correct." : `The answer is ${options[correctIndex].label}.`}
            </strong>{" "}
            {explanation}{" "}
            <Link href={examPath} className="font-semibold text-primary underline underline-offset-4 hover:text-primary-dark">
              Continue this exam
            </Link>
          </p>
        ) : (
          <p>Tap an answer to check it.</p>
        )}
      </div>
    </SpotlightCard>
  );
}
