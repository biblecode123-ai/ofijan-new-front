"use client";

import Link from "next/link";
import SpotlightCard from "@shared/components/react-bits/SpotlightCard";
import type { HomeSampleQuestion } from "../../lib/homeSample";

export interface TryQuestionProps extends HomeSampleQuestion {
  departmentName: string;
  examPath: string;
}

/** A keyless preview; students submit inside the exam to receive feedback. */
export default function TryQuestion({ question, options, departmentName, examPath }: TryQuestionProps) {
  return (
    <SpotlightCard
      theme="light"
      spotlightColor="#594fb6"
      role="region"
      aria-labelledby="home-try-question"
      className="p-5 text-ink sm:p-8"
    >
      <h2 id="home-try-question" className="font-display text-2xl font-semibold">
        Preview a real exam question
      </h2>
      <p className="mt-1 text-ink-soft">{departmentName}</p>
      <p id="home-question-text" className="mt-4 text-lg font-semibold leading-relaxed sm:text-xl">
        {question}
      </p>
      <ul aria-labelledby="home-question-text" className="-mx-2 mt-3 space-y-1">
        {options.map((option) => (
          <li key={option.label + option.text} className="flex min-h-14 items-center gap-4 rounded-xl px-2 py-1.5 text-lg">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border-2 border-[#8f87cf] font-display font-semibold text-primary">
              {option.label}
            </span>
            <span className="min-w-0">{option.text}</span>
          </li>
        ))}
      </ul>
      <div className="mt-3 border-t border-line pt-3 text-ink-soft">
        <p className="mb-3">Submit your answer in study mode to receive feedback and an explanation.</p>
        <Link href={examPath} className="font-semibold text-primary underline underline-offset-4 hover:text-primary-dark">
          Try this exam
        </Link>
      </div>
    </SpotlightCard>
  );
}
