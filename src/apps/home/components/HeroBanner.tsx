"use client";

import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";

export default function HeroBanner() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden bg-white"
    >
      <div aria-hidden="true" className="pointer-events-none absolute -left-24 top-8 h-72 w-72 rounded-full bg-[#dedaff]/45 blur-3xl" />
      <div aria-hidden="true" className="pointer-events-none absolute -right-20 top-20 h-80 w-80 rounded-full bg-[#dceeff]/55 blur-3xl" />
      <div className="relative mx-auto flex w-full max-w-6xl flex-col items-center px-4 pt-8 pb-12 text-center sm:px-6 sm:py-16 lg:px-8 lg:py-24">
        <p className="text-sm font-semibold uppercase tracking-wide text-slate-500">
          Welcome, Ethiopian Students!
        </p>
        <h1
          id="home-hero-title"
          className="mt-2 font-display text-4xl font-bold leading-tight tracking-tight text-primary sm:text-5xl lg:text-6xl"
        >
          Ethiopian Exit Exam and NGAT (GAT) Practice
        </h1>
        <p className="mt-5 text-base leading-7 text-slate-600 sm:text-xl">
          Learn, study and test your limits with OFIJAN!
        </p>

        <div className="mt-9 w-full max-w-4xl rounded-full border border-[#e5e1f5] bg-white p-1.5 shadow-[0_10px_35px_rgba(72,62,145,0.09)] sm:mt-11 sm:p-2">
          <SearchBar
            showSubmitButton
            placeholder="Search for exams, questions, study tips, applications or subjects..."
            mobilePlaceholder="Search exams or departments"
            className="[&_input]:min-h-12 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-slate-800 [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:outline-none [&_input]:focus:ring-0 sm:[&_input]:min-h-14 sm:[&_input]:text-base"
          />
        </div>

        <div className="mt-8 rounded-2xl border border-[#eeeaf9] bg-white px-5 py-4 shadow-[0_8px_28px_rgba(72,62,145,0.06)]">
          <Link
            href="/exams/exit-exam"
            className="inline-flex min-h-11 items-center justify-center rounded-full bg-primary px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            Start Practicing Now
          </Link>
        </div>
      </div>
    </section>
  );
}
