"use client";

import Link from "next/link";
import { useState } from "react";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";
import type { HomeSampleQuestion } from "../../lib/homeSample";

export interface TryQuestionProps extends HomeSampleQuestion {
  departmentName: string;
  examPath: string;
}

/**
 * A keyless question preview. Selecting an option never grades it in the
 * browser; the student must open the exam and submit through the server.
 */
export default function TryQuestion({ question, options, departmentName, examPath }: TryQuestionProps) {
  const [picked, setPicked] = useState<number | null>(null);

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
        {options.map((option, i) => (
          <button
            key={option.label + option.text}
            type="button"
            aria-pressed={picked === i}
            onClick={() => setPicked(i)}
            className={`flex min-h-14 w-full cursor-pointer items-center gap-4 rounded-xl px-2 py-1.5 text-left text-lg hover:bg-mist focus-visible:outline-3 focus-visible:outline-primary ${picked === i ? "bg-mist" : ""}`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#8f87cf] font-display font-semibold text-primary">
              {option.label}
            </span>
            <span className="min-w-0">{option.text}</span>
          </button>
        ))}
      </div>
      <div aria-live="polite" className="mt-3 min-h-14 border-t border-line pt-3 text-ink-soft">
        {picked !== null ? (
          <p>
            Your choice is ready. Open the exam to submit it and receive your feedback.{" "}
            <Link href={examPath} className="font-semibold text-primary underline underline-offset-4 hover:text-primary-dark">
              Continue this exam
            </Link>
          </p>
        ) : (
          <p>Select an option, then open the exam to submit your answer.</p>
        )}
      </div>
    </SpotlightCard>
  );
}
