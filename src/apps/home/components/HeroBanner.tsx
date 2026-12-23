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
  Target,
} from "lucide-react";
import SearchBar from "@shared/components/SearchBar";

const preparationSteps = [
  { icon: BookOpen, title: "Find relevant practice", detail: "Choose your department or topic." },
  { icon: CheckCircle2, title: "Understand each answer", detail: "Learn with clear explanations." },
  { icon: Clock3, title: "Build exam confidence", detail: "Practise with timed sessions." },
];

export default function HeroBanner() {
  return (
    <section aria-labelledby="home-hero-title" className="relative isolate overflow-hidden bg-[#fbfaff]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_10%_0%,rgba(89,79,182,0.11),transparent_42%),radial-gradient(ellipse_at_90%_75%,rgba(234,179,8,0.10),transparent_32%)]"
      />
      <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-8 -z-10 hidden h-[30rem] w-[30rem] rounded-full border border-[#e9e5fa] lg:block" />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-9 px-4 pb-10 pt-9 sm:gap-11 sm:px-6 sm:pb-14 sm:pt-12 md:px-8 lg:grid-cols-[minmax(0,1.04fr)_minmax(20rem,0.96fr)] lg:gap-10 lg:px-10 lg:pb-16 lg:pt-16 xl:gap-16 xl:pb-20 xl:pt-20">
        <div className="relative z-10 mx-auto w-full max-w-2xl lg:mx-0">
          <div className="mb-5 inline-flex max-w-full items-center gap-2 rounded-full border border-[#e5e0fa] bg-white/90 px-3 py-2 text-[10px] font-extrabold uppercase tracking-[0.12em] text-[#594fb6] shadow-sm sm:mb-6 sm:px-3.5 sm:text-xs sm:tracking-[0.14em]">
            <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Ofijan Exams</span>
            <span className="text-[#c4bfdd]">/</span>
            <span>Your Exam Companion</span>
          </div>

          <h1
            id="home-hero-title"
            className="max-w-[15ch] text-[clamp(2.35rem,7.4vw,3.35rem)] font-extrabold leading-[1.04] tracking-[-0.055em] text-[#211c46] sm:text-5xl lg:text-[3.25rem] xl:text-[3.8rem] 2xl:text-[4.15rem]"
          >
            Prepare smarter for your
            <span className="mt-1 block text-[#594fb6]">Exit Exam and GAT.</span>
          </h1>

          <p className="mt-5 max-w-xl text-[15px] leading-7 text-[#625e78] sm:mt-6 sm:text-lg sm:leading-8">
            Practise department-based Exit Exam questions and GAT reasoning, learn from clear explanations, and get ready for timed exam sessions.
          </p>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
            <Link
              href="/exams/exit-exam"
              className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-5 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-12px_rgba(89,79,182,0.7)] transition-all hover:-translate-y-0.5 hover:bg-[#463c9b] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6] sm:w-auto sm:px-6"
            >
              Explore Exit Exam
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              href="/exams/gat"
              className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-[#dcd8ee] bg-white px-5 py-3 text-sm font-bold text-[#39335f] transition-all hover:-translate-y-0.5 hover:border-[#aaa1df] hover:bg-[#f8f7ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6] sm:w-auto sm:px-6"
            >
              Explore GAT
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-5 max-w-xl rounded-2xl border border-[#e9e6f3] bg-white p-1.5 shadow-[0_8px_28px_-20px_rgba(43,34,94,0.35)] sm:mt-6 sm:p-2">
            <SearchBar
              compact
              placeholder="Search exams, departments or topics..."
              className="[&_input]:min-h-11 [&_input]:border-0 [&_input]:shadow-none [&_input]:focus:ring-0"
            />
          </div>
          <p className="mt-2 pl-1 text-[11px] leading-5 text-[#89849d] sm:text-xs">
            Find a subject or topic in the Ofijan exam library.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[32rem] lg:my-3 lg:ml-auto">
          <div aria-hidden="true" className="absolute -right-3 -top-3 h-20 w-20 rounded-full bg-[#f0edff] sm:-right-5 sm:-top-5 sm:h-28 sm:w-28" />
          <div aria-hidden="true" className="absolute -bottom-3 -left-3 h-20 w-20 rounded-full bg-[#fff2c8] sm:-bottom-5 sm:-left-5 sm:h-28 sm:w-28" />

          <div className="relative rounded-[1.5rem] border border-[#e8e4f4] bg-white p-2.5 shadow-[0_24px_70px_-34px_rgba(47,37,111,0.35)] sm:rounded-[2rem] sm:p-3.5">
            <div className="overflow-hidden rounded-[1.1rem] bg-[#f7f6fc] p-4 sm:rounded-[1.5rem] sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#594fb6] text-white sm:h-11 sm:w-11 sm:rounded-2xl">
                    <GraduationCap className="h-5 w-5 sm:h-6 sm:w-6" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-extrabold text-[#211c46] sm:text-base">Your preparation space</p>
                    <p className="mt-0.5 text-[11px] text-[#89849d] sm:text-xs">A clearer path to exam day</p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full border border-[#e5e0fa] bg-white px-2.5 py-1.5 text-[9px] font-extrabold tracking-[0.12em] text-[#594fb6] sm:px-3 sm:text-[10px]">OFIJAN</span>
              </div>

              <div className="mt-4 rounded-2xl bg-gradient-to-br from-[#5147a8] via-[#6258bc] to-[#8175d4] p-4 text-white sm:mt-5 sm:p-5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-white/75 sm:text-[11px]">Your study flow</span>
                  <Target className="h-5 w-5 text-[#f8df8a]" aria-hidden="true" />
                </div>
                <p className="mt-2 max-w-[17rem] text-xl font-extrabold leading-tight tracking-tight sm:mt-3 sm:text-2xl">
                  Learn. Practise. Improve.
                </p>
                <p className="mt-1.5 max-w-sm text-xs leading-5 text-white/80 sm:mt-2 sm:text-sm sm:leading-6">
                  Make each session count with focused exam preparation.
                </p>
                <div className="mt-4 flex items-center gap-2" aria-hidden="true">
                  <span className="h-1.5 flex-1 rounded-full bg-white/90" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/55" />
                  <span className="h-1.5 flex-1 rounded-full bg-white/25" />
                </div>
              </div>

              <div className="mt-4 sm:mt-5">
                <div className="mb-2.5 flex items-center justify-between gap-2">
                  <h2 className="text-xs font-extrabold text-[#282344] sm:text-sm">How Ofijan helps you prepare</h2>
                  <span className="shrink-0 text-[9px] font-bold uppercase tracking-[0.1em] text-[#928da6] sm:text-[10px]">3 steps</span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-3 lg:grid-cols-1">
                  {preparationSteps.map((step, index) => {
                    const Icon = step.icon;
                    return (
                      <div key={step.title} className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#ebe8f3] bg-white p-2.5 sm:gap-3 sm:p-3">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#f0edff] text-[#594fb6]">
                          <Icon className="h-4 w-4 sm:h-[18px] sm:w-[18px]" aria-hidden="true" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-xs font-bold leading-5 text-[#302b4c] sm:text-sm">{step.title}</p>
                          <p className="text-[10px] leading-4 text-[#89849d] sm:text-[11px]">{step.detail}</p>
                        </div>
                        <span className="text-[9px] font-extrabold tracking-wider text-[#b0abc3]">{String(index + 1).padStart(2, "0")}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -left-4 top-[30%] hidden items-center gap-2 rounded-xl border border-[#e9e5f3] bg-white px-3 py-2.5 shadow-lg shadow-[#352a75]/10 xl:flex">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#fff5d9] text-[#a9790c]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-[11px] font-bold text-[#302b4c]">Find your focus</p>
              <p className="text-[9px] text-[#89849d]">Search by subject or topic</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#ebe8f3] bg-white/90">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-[#ebe8f3] px-4 py-4 sm:px-6 sm:py-5 md:px-8 lg:px-10">
          <div className="py-1 pr-3 sm:pr-8 lg:pr-12">
            <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">70,000+</p>
            <p className="mt-1 max-w-[15rem] text-[10px] font-medium leading-4 text-[#77728b] sm:text-sm sm:leading-5">Practice questions across the Ofijan exam library</p>
          </div>
          <div className="py-1 pl-3 sm:pl-8 lg:pl-12">
            <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">100+</p>
            <p className="mt-1 max-w-[15rem] text-[10px] font-medium leading-4 text-[#77728b] sm:text-sm sm:leading-5">Departments across Ofijan exam categories</p>
          </div>
        </div>
      </div>
    </section>
  );
}
