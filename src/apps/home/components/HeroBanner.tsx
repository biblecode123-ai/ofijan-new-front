"use client";

import Link from "next/link";
import SearchBar from "@shared/components/SearchBar";
import { ArrowRight } from "lucide-react";

export default function HeroBanner() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden bg-white"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[radial-gradient(ellipse_55%_55%_at_16%_78%,rgba(89,79,182,0.11),transparent_68%),radial-gradient(ellipse_42%_48%_at_82%_90%,rgba(120,207,211,0.13),transparent_65%)]"
      />
      <div className="mx-auto flex w-full max-w-6xl flex-col items-center px-4 pb-12 pt-14 text-center sm:px-6 sm:pb-16 sm:pt-20 lg:px-8 lg:pb-20 lg:pt-24">
        <p className="mb-4 inline-flex items-center rounded-full border border-primary/15 bg-primary/[0.06] px-4 py-1.5 text-xs font-bold uppercase tracking-[0.14em] text-primary">
          Ofijan Exams · Your Exam Companion
        </p>
        <h1
          id="home-hero-title"
          className="max-w-4xl font-display text-[clamp(2.15rem,6vw,4.2rem)] font-extrabold leading-[1.08] tracking-[-0.04em] text-primary"
        >
          Welcome, Ethiopian Students!
        </h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-ink-soft sm:text-lg">
          Learn, study and test your limits with Ofijan. Prepare for Ethiopia&apos;s university
          Exit Exam and National Graduate Admission Test (NGAT/GAT) with practice questions,
          model exams and study resources.
        </p>

        <div className="mt-9 w-full max-w-3xl rounded-full border border-line bg-white p-2 shadow-[0_14px_40px_-22px_rgba(35,29,83,0.35)] transition focus-within:border-primary/40 focus-within:ring-4 focus-within:ring-primary/10">
          <SearchBar
            compact
            placeholder="Search for exams, questions, departments or subjects..."
            className="[&_input]:min-h-12 [&_input]:rounded-full [&_input]:border-0 [&_input]:bg-transparent [&_input]:px-5 [&_input]:text-ink [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:outline-none [&_input]:focus:ring-0 [&_button]:rounded-full"
          />
        </div>

        <Link
          href="/exams/exit-exam"
          className="group mt-8 inline-flex min-h-12 items-center justify-center gap-2 rounded-full bg-primary px-8 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-12px_rgba(89,79,182,0.7)] transition hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
        >
          Start Practicing Now
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
        </Link>
      </div>
    </section>
  );
}
