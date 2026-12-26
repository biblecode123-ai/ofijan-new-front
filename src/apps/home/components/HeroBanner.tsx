"use client";

import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";

export default function HeroBanner() {
  return (
    <section aria-labelledby="home-hero-title" className="border-b border-line bg-white">
      <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-12 sm:px-6 sm:py-16 lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-14 lg:px-8 lg:py-20">
        <div className="max-w-2xl">
          <p className="mb-4 text-sm font-semibold text-primary">Ofijan Exams · Your Exam Companion</p>
          <h1 id="home-hero-title" className="max-w-2xl font-display text-4xl font-bold leading-tight tracking-tight text-ink sm:text-5xl lg:text-[3.5rem]">
            Prepare well for the exams that shape your next step.
          </h1>
          <p className="mt-5 max-w-xl text-base leading-7 text-ink-soft sm:text-lg">
            Practise Ethiopia&apos;s university Exit Exam and National Graduate Admission Test (NGAT/GAT) with department-based questions, model exams and clear explanations.
          </p>
          <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link href="/exams/exit-exam" className="inline-flex min-h-11 items-center justify-center rounded-md bg-primary px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary">
              Explore Exit Exam practice
            </Link>
            <Link href="/exams/gat" className="text-sm font-semibold text-primary underline-offset-4 hover:underline">
              Prepare for NGAT / GAT
            </Link>
          </div>
        </div>

        <div className="w-full">
          <p className="mb-2 text-sm font-semibold text-ink">Find your exam or subject</p>
          <div className="rounded-lg border border-line bg-mist p-2 sm:p-3">
            <SearchBar
              compact
              placeholder="Search exams, departments or subjects..."
              className="[&_input]:min-h-12 [&_input]:rounded-md [&_input]:border-0 [&_input]:bg-white [&_input]:px-4 [&_input]:text-ink [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:outline-none [&_input]:focus:ring-0 [&_button]:rounded-md"
            />
          </div>
          <p className="mt-3 text-sm leading-6 text-ink-soft">
            Choose your department to find relevant past papers and practice questions.
          </p>
        </div>
      </div>
    </section>
  );
}
