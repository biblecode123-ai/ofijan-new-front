"use client";

import Link from "next/link";
import { useState } from "react";
import { Check, X } from "lucide-react";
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
    <section
      aria-labelledby="home-try-question"
      className="-mx-4 bg-ink px-4 py-8 text-white sm:mx-0 sm:rounded-3xl sm:px-9 sm:py-9"
    >
      <h2 id="home-try-question" className="font-display text-2xl font-semibold">
        Try one question now
      </h2>
      <p className="mt-1 text-[#dcd8f7]">{departmentName}</p>
      <p id="home-question-text" className="mt-4 text-lg leading-relaxed sm:text-xl">
        {question}
      </p>
      <div role="group" aria-labelledby="home-question-text" className="mt-3">
        {options.map((option, i) => {
          const right = answered && i === correctIndex;
          const wrong = picked === i && !right;
          return (
            <button
              key={option.label + option.text}
              type="button"
              aria-pressed={picked === i}
              onClick={() => setPicked(i)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-4 rounded-xl py-1.5 text-left text-lg focus-visible:outline-3 focus-visible:outline-gold"
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 font-display font-semibold ${
                  right
                    ? "border-gold bg-gold text-ink"
                    : wrong
                      ? "border-white bg-white text-ink"
                      : "border-[#a9a2e6]"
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
      <div aria-live="polite" className="mt-4 min-h-14 text-[#dcd8f7]">
        {answered ? (
          <p>
            <strong className="text-white">
              {picked === correctIndex ? "Correct." : `The answer is ${options[correctIndex].label}.`}
            </strong>{" "}
            {explanation}{" "}
            <Link href={examPath} className="font-semibold text-white underline underline-offset-4 hover:text-gold">
              Continue this exam
            </Link>
          </p>
        ) : (
          <p>Tap an answer to check it.</p>
        )}
      </div>
    </section>
  );
}
