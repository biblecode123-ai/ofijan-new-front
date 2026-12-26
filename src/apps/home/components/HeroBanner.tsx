"use client";

import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";

export default function HeroBanner() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden bg-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 top-0 h-80 w-80 rounded-full bg-[#dedaff]/40 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-24 top-10 h-80 w-80 rounded-full bg-[#dceeff]/45 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-5xl flex-col items-center px-4 pb-8 pt-10 text-center sm:px-6 sm:pb-10 sm:pt-14 lg:px-8 lg:pt-16">
        <p className="text-sm font-semibold text-primary">
          Welcome, Ethiopian students
        </p>
        <h1
          id="home-hero-title"
          className="mt-3 font-display text-[2rem] font-bold leading-[1.12] tracking-tight text-ink sm:text-5xl lg:text-6xl"
        >
          Ethiopian Exit Exam and NGAT (GAT) Practice
        </h1>
        <p className="mt-4 text-base leading-7 text-ink-soft sm:text-lg">
          Learn, study and test your limits with Ofijan.
        </p>

        <div className="mt-8 w-full max-w-3xl rounded-full border border-line bg-white p-1.5 shadow-[0_16px_40px_-20px_rgba(72,62,145,0.45)] sm:p-2">
          <SearchBar
            showSubmitButton
            placeholder="Search for exams, questions, study tips, applications or subjects..."
            mobilePlaceholder="Search exams or departments"
            className="[&_input]:min-h-12 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-ink [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:outline-none [&_input]:focus:ring-0 sm:[&_input]:min-h-13 sm:[&_input]:text-base"
          />
        </div>

        <Link
          href="/exams/exit-exam"
          className="mt-7 inline-flex min-h-12 items-center justify-center rounded-full bg-primary px-8 py-3 text-sm font-semibold text-white shadow-[0_12px_26px_-14px_rgba(89,79,182,0.9)] transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Start practicing now
        </Link>
      </div>
    </section>
  );
}
