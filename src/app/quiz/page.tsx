import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpenCheck, Flame, Timer, Trophy, Zap } from "lucide-react";
import { buildPageMetadata } from "@shared/lib/seo";

export const metadata: Metadata = buildPageMetadata({
  title: "Daily Quizzes for Exit Exam and NGAT (GAT)",
  description:
    "Build a regular study habit with Ofijan daily and weekly quizzes for Ethiopian Exit Exam and NGAT (GAT) preparation. Practise, review answers and earn XP.",
  path: "/quiz",
  keywords: [
    "Ethiopian Exit Exam daily quiz",
    "NGAT GAT daily quiz",
    "Exit Exam practice quiz",
    "NGAT reasoning quiz",
  ],
});

const features = [
  {
    icon: Timer,
    title: "Daily and weekly quizzes",
    description:
      "Take focused quizzes when they are available and practise in short sessions alongside your department exam preparation.",
  },
  {
    icon: Flame,
    title: "Build a study streak",
    description:
      "Keep track of daily participation and consecutive correct answers as you make quiz practice part of your routine.",
  },
  {
    icon: Trophy,
    title: "Earn XP and join leagues",
    description:
      "Earn experience points from eligible quiz activity and compare your progress on league leaderboards.",
  },
];

const steps = [
  {
    number: "01",
    title: "Create a free Ofijan account",
    description: "Sign up to access your personal quiz space and save your progress.",
  },
  {
    number: "02",
    title: "Choose an available quiz",
    description: "Open a daily or weekly challenge and answer its questions. Some quizzes use question or attempt timers.",
  },
  {
    number: "03",
    title: "Review and keep improving",
    description: "Check your result and the explanations available for your answers, then return for another practice session.",
  },
];

export default function QuizLandingPage() {
  return (
    <main className="min-h-screen bg-white">
      <section className="relative isolate overflow-hidden bg-gradient-to-br from-primary-dark via-primary to-primary-light text-white">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0">
          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-32 left-1/4 h-72 w-72 rounded-full bg-amber-300/20 blur-3xl" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.16em] text-white/75">Ofijan quiz practice</p>
          <h1 className="mt-4 max-w-3xl font-display text-4xl font-extrabold leading-tight sm:text-5xl">
            Make exam preparation a daily habit
          </h1>
          <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
            Take daily and weekly quizzes as part of your Ethiopian University Exit Exam and
            National Graduate Admission Test (NGAT, also called GAT) preparation. Practise,
            review your results and build consistency one session at a time.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/register?redirect=%2Fquiz-hub"
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white px-6 py-3 font-bold text-primary shadow-lg transition hover:bg-white/90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-primary"
            >
              Create a free account <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/login?redirect=%2Fquiz-hub"
              className="inline-flex min-h-12 items-center justify-center rounded-xl border border-white/40 px-6 py-3 font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
            >
              Sign in
            </Link>
          </div>
          <p className="mt-4 text-sm text-white/70">
            A free account is required to open your personal quiz dashboard.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="max-w-2xl">
          <p className="text-sm font-bold uppercase tracking-wide text-primary">Why use quiz practice?</p>
          <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
            Practise regularly, measure progress
          </h2>
          <p className="mt-3 leading-relaxed text-ink-soft">
            The quiz experience adds short, repeatable practice sessions to your wider exam
            preparation. It is designed to help you return to your studies, see how you are
            doing and stay motivated.
          </p>
        </div>
        <div className="mt-8 grid gap-5 md:grid-cols-3">
          {features.map(({ icon: Icon, title, description }) => (
            <article key={title} className="rounded-2xl border border-line bg-white p-6 shadow-sm">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <h3 className="mt-4 font-display text-lg font-bold text-ink">{title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{description}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-mist">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-2 lg:px-8">
          <div>
            <p className="text-sm font-bold uppercase tracking-wide text-primary">How it works</p>
            <h2 className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              From your first quiz to a stronger routine
            </h2>
            <ol className="mt-6 space-y-5">
              {steps.map((step) => (
                <li key={step.number} className="flex gap-4">
                  <span className="font-display text-sm font-bold text-primary">{step.number}</span>
                  <div>
                    <h3 className="font-semibold text-ink">{step.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-ink-soft">{step.description}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <div className="rounded-2xl bg-white p-6 shadow-sm ring-1 ring-line sm:p-8">
            <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
              <Zap className="h-6 w-6" aria-hidden="true" />
            </span>
            <h2 className="mt-4 font-display text-2xl font-bold text-ink">Keep your exam goals in focus</h2>
            <p className="mt-3 text-sm leading-relaxed text-ink-soft">
              Daily quizzes are one part of preparation. Combine them with department-based
              Exit Exam papers and NGAT verbal, quantitative and analytical reasoning practice.
            </p>
            <div className="mt-6 flex flex-col gap-3">
              <Link href="/exams/exit-exam" className="inline-flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary">
                Explore Exit Exam practice <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link href="/exams/gat" className="inline-flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3 text-sm font-semibold text-ink transition hover:border-primary hover:text-primary">
                Explore NGAT / GAT practice <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-4 py-14 text-center sm:px-6 lg:px-8">
        <BookOpenCheck className="mx-auto h-8 w-8 text-primary" aria-hidden="true" />
        <h2 className="mt-3 font-display text-2xl font-bold text-ink sm:text-3xl">
          Ready to start practising?
        </h2>
        <p className="mx-auto mt-3 max-w-xl leading-relaxed text-ink-soft">
          Create your free account to open the Quiz Hub, take available challenges and track your progress.
        </p>
        <Link
          href="/register?redirect=%2Fquiz-hub"
          className="mt-6 inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 font-bold text-white transition hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        >
          Join Ofijan for free <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    </main>
  );
}
