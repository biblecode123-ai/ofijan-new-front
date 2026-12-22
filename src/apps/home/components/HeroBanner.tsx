"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Clock3,
  GraduationCap,
  Search,
  Sparkles,
} from "lucide-react";
import SearchBar from "@shared/components/SearchBar";

export default function HeroBanner() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden bg-white"
    >
      {/* Soft brand colour, kept behind the content so text remains readable. */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 -top-40 -z-10 h-[34rem] w-[34rem] rounded-full bg-[#eeeafd] blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-56 left-[28%] -z-10 h-[28rem] w-[28rem] rounded-full bg-[#f8f3df] blur-3xl"
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-16 pt-14 sm:px-8 sm:pb-20 sm:pt-20 lg:grid-cols-[1.02fr_0.98fr] lg:gap-14 lg:px-10 lg:pb-24 lg:pt-24">
        {/* Main message: keep the primary search intent in real HTML text. */}
        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e5e0fa] bg-[#f7f5ff] px-3.5 py-2 text-xs font-bold uppercase tracking-[0.12em] text-[#594fb6] sm:text-sm">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Ofijan Exams · Your Exam Companion
          </div>

          <h1
            id="home-hero-title"
            className="mb-6 max-w-[13ch] text-4xl font-bold leading-[1.1] tracking-[-0.045em] text-[#211c46] sm:text-5xl lg:text-[3.65rem] xl:text-[4rem]"
          >
            Prepare smarter for your <span className="text-[#594fb6]">Exit Exam</span> and GAT.
          </h1>

          <p className="mb-8 max-w-xl text-base leading-8 text-[#625e78] sm:text-lg">
            Your exam preparation companion in Ethiopia. Practise department-based
            university exit exam questions and GAT with model exams, clear
            explanations and timed practice.
          </p>

          <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/exams/exit-exam"
              className="group inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-[#594fb6]/20 transition-all hover:-translate-y-0.5 hover:bg-[#463c9b] hover:shadow-xl focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6]"
            >
              Explore Exit Exam
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
            <Link
              href="/exams/gat"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-[#dcd8ee] bg-white px-6 py-3.5 text-sm font-bold text-[#39335f] transition-colors hover:border-[#594fb6] hover:bg-[#f8f7ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6]"
            >
              Explore GAT
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="max-w-xl rounded-2xl border border-[#e9e6f3] bg-white/90 p-2 shadow-sm">
            <SearchBar
              compact
              placeholder="Search exams, departments and topics..."
              className="[&_input]:border-0 [&_input]:shadow-none [&_input]:focus:ring-0"
            />
          </div>

          {/* Platform-wide scale, clearly distinguished from Exit Exam-only coverage. */}
          <div className="mt-5 grid max-w-xl grid-cols-2 gap-3" aria-label="Ofijan platform coverage">
            <div className="rounded-2xl border border-[#e9e6f3] bg-white px-4 py-4 shadow-sm">
              <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">70,000+</p>
              <p className="mt-1 text-xs font-semibold leading-5 text-[#625e78] sm:text-sm">
                Practice questions across the Ofijan exam library
              </p>
            </div>
            <div className="rounded-2xl border border-[#e9e6f3] bg-white px-4 py-4 shadow-sm">
              <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">100+</p>
              <p className="mt-1 text-xs font-semibold leading-5 text-[#625e78] sm:text-sm">
                Departments covered across exam categories
              </p>
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs font-medium text-[#77728b] sm:text-sm">
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#594fb6]" aria-hidden="true" />
              Department-based practice
            </span>
            <span className="inline-flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-[#594fb6]" aria-hidden="true" />
              Exam-focused resources
            </span>
          </div>
        </div>

        {/* Product-led visual: a lightweight, responsive preview built in HTML. */}
        <div className="relative mx-auto w-full max-w-[34rem] lg:ml-auto">
          <div
            aria-hidden="true"
            className="absolute -right-5 -top-7 h-28 w-28 rounded-full border border-[#e8e3fb] sm:-right-8 sm:-top-9 sm:h-36 sm:w-36"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-7 -left-6 h-24 w-24 rounded-full bg-[#f5edcf] sm:-bottom-9 sm:-left-9 sm:h-32 sm:w-32"
          />

          <div className="relative rounded-[1.75rem] border border-[#e7e3f2] bg-white p-3 shadow-[0_24px_80px_-28px_rgba(47,37,111,0.32)] sm:p-4">
            <div className="rounded-[1.25rem] bg-[#f7f6fc] p-4 sm:p-5">
              <div className="mb-5 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#594fb6] text-white">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-[#211c46]">Ofijan learning space</p>
                    <p className="text-[11px] text-[#89849d]">Your exam preparation</p>
                  </div>
                </div>
                <span className="rounded-full bg-white px-3 py-1 text-[10px] font-semibold text-[#594fb6] shadow-sm">
                  EXAM PRACTICE
                </span>
              </div>

              <div className="mb-3 rounded-2xl bg-gradient-to-br from-[#594fb6] to-[#786bd0] p-4 text-white sm:p-5">
                <div className="mb-4 flex items-center justify-between">
                  <span className="text-xs font-semibold text-white/80">Choose your preparation</span>
                  <BookOpen className="h-5 w-5 text-white/80" aria-hidden="true" />
                </div>
                <p className="mb-1 text-xl font-bold tracking-tight sm:text-2xl">Ready when you are.</p>
                <p className="max-w-xs text-xs leading-5 text-white/80">
                  Find relevant practice and build your exam confidence one session at a time.
                </p>
                <div className="mt-5 flex items-center gap-2 text-xs font-semibold">
                  Explore learning resources
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Link
                  href="/exams/exit-exam"
                  className="group rounded-2xl border border-[#e8e4f2] bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#bdb5eb] hover:shadow-md sm:p-4"
                >
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[#efedfa] text-[#594fb6]">
                    <BookOpen className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mb-1 text-sm font-bold text-[#282344]">Exit Exam</p>
                  <p className="text-[11px] leading-4 text-[#817c94]">Explore by department</p>
                  <ArrowUpRight className="mt-3 h-4 w-4 text-[#594fb6]" aria-hidden="true" />
                </Link>

                <Link
                  href="/exams/gat"
                  className="group rounded-2xl border border-[#e8e4f2] bg-white p-3.5 transition-all hover:-translate-y-0.5 hover:border-[#bdb5eb] hover:shadow-md sm:p-4"
                >
                  <div className="mb-4 flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff5d9] text-[#a9790c]">
                    <GraduationCap className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <p className="mb-1 text-sm font-bold text-[#282344]">GAT</p>
                  <p className="text-[11px] leading-4 text-[#817c94]">Prepare with practice</p>
                  <ArrowUpRight className="mt-3 h-4 w-4 text-[#594fb6]" aria-hidden="true" />
                </Link>
              </div>

              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#e9e6f2] bg-white px-3.5 py-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0eff9] text-[#594fb6]">
                  <Clock3 className="h-4 w-4" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-[#332e50]">Timed exam practice</p>
                  <p className="text-[11px] text-[#89849d]">Get familiar with exam-style sessions</p>
                </div>
                <ArrowUpRight className="h-4 w-4 shrink-0 text-[#aaa5bd]" aria-hidden="true" />
              </div>
            </div>
          </div>

          <div className="absolute -left-4 bottom-10 hidden items-center gap-2.5 rounded-2xl border border-[#e9e5f3] bg-white px-3.5 py-3 shadow-xl shadow-[#352a75]/10 sm:flex lg:-left-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#f0edff] text-[#594fb6]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#302b4c]">Find your department</p>
              <p className="text-[10px] text-[#89849d]">Discover relevant exams</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
