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
  {
    number: "01",
    icon: BookOpen,
    title: "Find the right practice",
    description: "Explore questions and exams relevant to your preparation.",
  },
  {
    number: "02",
    icon: CheckCircle2,
    title: "Learn from every answer",
    description: "Review clear explanations and understand the concepts.",
  },
  {
    number: "03",
    icon: Clock3,
    title: "Practise with purpose",
    description: "Use timed sessions to build confidence and manage your time.",
  },
];

export default function HeroBanner() {
  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden bg-[#fbfaff]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_at_12%_8%,rgba(89,79,182,0.10),transparent_38%),radial-gradient(ellipse_at_88%_72%,rgba(234,179,8,0.11),transparent_30%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-36 top-8 -z-10 h-[28rem] w-[28rem] rounded-full border border-[#e9e5fa] sm:-right-24"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-20 -z-10 h-[20rem] w-[20rem] rounded-full border border-[#eeeafb]"
      />

      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-5 pb-12 pt-12 sm:px-8 sm:pb-16 sm:pt-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16 lg:px-10 lg:pb-20 lg:pt-20">
        <div className="relative z-10 max-w-2xl">
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-[#e5e0fa] bg-white/85 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-[0.15em] text-[#594fb6] shadow-sm sm:text-xs">
            <Sparkles className="h-4 w-4" aria-hidden="true" />
            Ofijan Exams <span className="text-[#c4bfdd]">/</span> Your Exam Companion
          </div>

          <h1
            id="home-hero-title"
            className="max-w-[14ch] text-[2.65rem] font-extrabold leading-[1.06] tracking-[-0.055em] text-[#211c46] sm:text-5xl lg:text-[3.8rem] xl:text-[4.15rem]"
          >
            Prepare with purpose.
            <span className="mt-1 block text-[#594fb6]">Your Exit Exam and GAT,</span>
            <span className="block">one step at a time.</span>
          </h1>

          <p className="mt-6 max-w-xl text-base leading-8 text-[#625e78] sm:text-lg">
            Make every study session count. Practise department-based Exit Exam
            questions and GAT reasoning, understand your answers, and get
            comfortable with timed exam practice.
          </p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/exams/exit-exam"
              className="group inline-flex min-h-13 items-center justify-center gap-2 rounded-xl bg-[#594fb6] px-6 py-3.5 text-sm font-bold text-white shadow-[0_12px_28px_-12px_rgba(89,79,182,0.7)] transition-all hover:-translate-y-0.5 hover:bg-[#463c9b] hover:shadow-[0_16px_32px_-12px_rgba(89,79,182,0.65)] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6]"
            >
              Start Exit Exam practice
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
            </Link>
            <Link
              href="/exams/gat"
              className="inline-flex min-h-13 items-center justify-center gap-2 rounded-xl border border-[#dcd8ee] bg-white/90 px-6 py-3.5 text-sm font-bold text-[#39335f] shadow-sm transition-all hover:-translate-y-0.5 hover:border-[#aaa1df] hover:bg-[#f8f7ff] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#594fb6]"
            >
              Explore GAT
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-5 max-w-xl rounded-2xl border border-[#e9e6f3] bg-white/95 p-2 shadow-[0_8px_28px_-20px_rgba(43,34,94,0.35)]">
            <SearchBar
              compact
              placeholder="Search exams, departments or topics..."
              className="[&_input]:border-0 [&_input]:shadow-none [&_input]:focus:ring-0"
            />
          </div>
          <p className="mt-2 pl-1 text-xs text-[#89849d]">
            Looking for a specific subject? Search the Ofijan exam library.
          </p>
        </div>

        <div className="relative mx-auto w-full max-w-[34rem] lg:ml-auto">
          <div
            aria-hidden="true"
            className="absolute -right-5 -top-7 h-28 w-28 rounded-full bg-[#f3efff] sm:-right-8 sm:-top-9 sm:h-36 sm:w-36"
          />
          <div
            aria-hidden="true"
            className="absolute -bottom-8 -left-7 h-28 w-28 rounded-full bg-[#fff2c8] sm:-bottom-10 sm:-left-10 sm:h-36 sm:w-36"
          />

          <div className="relative overflow-hidden rounded-[2rem] border border-[#e8e4f4] bg-white p-3 shadow-[0_30px_90px_-34px_rgba(47,37,111,0.35)] sm:p-4">
            <div className="relative overflow-hidden rounded-[1.5rem] bg-[#f7f6fc] p-5 sm:p-7">
              <div
                aria-hidden="true"
                className="absolute -right-20 -top-24 h-64 w-64 rounded-full bg-[#e9e5fb]"
              />
              <div className="relative">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#594fb6] text-white shadow-lg shadow-[#594fb6]/20">
                      <GraduationCap className="h-6 w-6" aria-hidden="true" />
                    </div>
                    <div>
                      <p className="text-sm font-extrabold text-[#211c46]">Your preparation space</p>
                      <p className="mt-0.5 text-xs text-[#89849d]">A clearer path to exam day</p>
                    </div>
                  </div>
                  <span className="rounded-full border border-[#e5e0fa] bg-white px-3 py-1.5 text-[10px] font-extrabold tracking-[0.12em] text-[#594fb6]">
                    OFIJAN
                  </span>
                </div>

                <div className="mt-7 rounded-2xl bg-gradient-to-br from-[#5147a8] via-[#6258bc] to-[#8175d4] p-5 text-white shadow-lg shadow-[#594fb6]/20 sm:p-6">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-white/75">
                      Your study flow
                    </span>
                    <Target className="h-5 w-5 text-[#f8df8a]" aria-hidden="true" />
                  </div>
                  <p className="mt-3 max-w-[16rem] text-2xl font-extrabold leading-tight tracking-tight sm:text-[1.75rem]">
                    Small steps. Stronger preparation.
                  </p>
                  <p className="mt-2 max-w-sm text-sm leading-6 text-white/80">
                    Find what you need, practise actively, and learn from the process.
                  </p>
                  <div className="mt-5 flex items-center gap-2">
                    <span className="h-1.5 flex-1 rounded-full bg-white/90" />
                    <span className="h-1.5 flex-1 rounded-full bg-white/55" />
                    <span className="h-1.5 flex-1 rounded-full bg-white/25" />
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-3 flex items-center justify-between">
                    <h2 className="text-sm font-extrabold text-[#282344]">A better way to prepare</h2>
                    <span className="text-[10px] font-bold uppercase tracking-[0.13em] text-[#928da6]">
                      Three steps
                    </span>
                  </div>
                  <div className="space-y-2.5">
                    {preparationSteps.map((step) => {
                      const Icon = step.icon;
                      return (
                        <div
                          key={step.number}
                          className="flex items-center gap-3 rounded-2xl border border-[#ebe8f3] bg-white p-3.5 transition-colors hover:border-[#d4cef0]"
                        >
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#f0edff] text-[#594fb6]">
                            <Icon className="h-5 w-5" aria-hidden="true" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold text-[#302b4c]">{step.title}</p>
                            <p className="mt-0.5 text-xs leading-5 text-[#89849d]">{step.description}</p>
                          </div>
                          <span className="text-[10px] font-extrabold tracking-wider text-[#b0abc3]">
                            {step.number}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="absolute -left-5 top-[34%] hidden items-center gap-2.5 rounded-2xl border border-[#e9e5f3] bg-white px-3.5 py-3 shadow-xl shadow-[#352a75]/10 sm:flex lg:-left-10">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#fff5d9] text-[#a9790c]">
              <Search className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <p className="text-xs font-bold text-[#302b4c]">Find your focus</p>
              <p className="text-[10px] text-[#89849d]">Search by subject or topic</p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-[#ebe8f3] bg-white/80">
        <div className="mx-auto grid max-w-7xl grid-cols-2 divide-x divide-[#ebe8f3] px-5 py-5 sm:px-8 lg:grid-cols-[1fr_auto_1fr] lg:px-10">
          <div className="py-1 pr-4 sm:pr-8 lg:pr-12">
            <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">70,000+</p>
            <p className="mt-1 text-xs font-medium leading-5 text-[#77728b] sm:text-sm">
              Practice questions across the Ofijan exam library
            </p>
          </div>
          <div className="hidden items-center px-8 lg:flex">
            <span className="h-12 w-px bg-[#ebe8f3]" />
          </div>
          <div className="py-1 pl-4 sm:pl-8 lg:pl-12">
            <p className="text-2xl font-extrabold tracking-tight text-[#594fb6] sm:text-3xl">100+</p>
            <p className="mt-1 text-xs font-medium leading-5 text-[#77728b] sm:text-sm">
              Departments across Ofijan exam categories
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
