import Link from "next/link";
import { ArrowRight, ArrowUpRight } from "lucide-react";
import SearchBar from "@shared/components/SearchBar";
import HeroPracticePreview, { type HeroPracticeSample } from "./HeroPracticePreview";
import {
  getDepartmentExamsServer,
  getExamSampleServer,
  getExitExamIndex,
  isFreeServerExam,
} from "@shared/lib/exitExamServer";

async function getHomepagePracticeSample(): Promise<HeroPracticeSample | null> {
  const departments = (await getExitExamIndex())
    .filter((department) => department.examsCount > 0)
    .sort((a, b) => b.examsCount - a.examsCount || a.name.localeCompare(b.name))
    .slice(0, 3);

  // Load a small set of department lists concurrently to avoid serial waits
  // on the homepage's critical path.
  const departmentExamLists = await Promise.all(
    departments.map((department) => getDepartmentExamsServer(department.id)),
  );
  const candidates = departmentExamLists.flatMap((exams, index) =>
    exams
      .filter(isFreeServerExam)
      .filter((exam) => (exam.questions ?? 0) > 0)
      .slice(0, 2)
      .map((exam) => ({ exam, department: departments[index] })),
  );

  const samples = await Promise.all(
    candidates.map(async ({ exam, department }) => ({
      exam,
      department,
      lookup: await getExamSampleServer(exam.id),
    })),
  );
  const available = samples.find(({ lookup }) => lookup.status === "ok");
  if (!available || available.lookup.status !== "ok") return null;

  const question = available.lookup.sample.questions[0];
  if (!question) return null;

  return {
    examId: available.exam.id,
    examTitle: available.exam.title,
    departmentName: available.department.name,
    questionNumber: question.number,
    totalQuestions: available.lookup.sample.totalQuestions,
    question: question.question,
    options: question.options.map((option) => ({
      id: option.label,
      text: option.text,
    })),
    correctId: question.options.find((option) => option.isCorrect)?.label ?? "",
    explanation: question.explanation,
  };
}

const TRUST_METRICS = [
  { value: "70,000+", label: "Practice questions in library" },
  { value: "100+", label: "Departments across categories" },
  { value: "Study · Timed", label: "Modes with clear explanations" },
];

export default async function HeroBanner() {
  const practiceSample = await getHomepagePracticeSample();

  return (
    <section
      aria-labelledby="home-hero-title"
      className="relative isolate overflow-hidden border-b border-line bg-white"
    >
      {/* Subtle brand atmosphere: violet-tinted daylight + warm gold glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-20 bg-[radial-gradient(ellipse_62%_58%_at_82%_26%,rgba(89,79,182,0.10),transparent_68%),radial-gradient(ellipse_48%_42%_at_12%_88%,rgba(240,180,41,0.10),transparent_62%)]"
      />
      {/* Precision architectural grid hint inspired by exam sheets */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 bg-[linear-gradient(to_right,rgba(89,79,182,0.035)_1px,transparent_1px),linear-gradient(to_bottom,rgba(89,79,182,0.035)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(ellipse_75%_70%_at_65%_35%,#000_25%,transparent_80%)]"
      />

      <div className="mx-auto w-full max-w-7xl px-4 pb-8 pt-7 sm:px-6 sm:pb-11 sm:pt-10 md:px-8 lg:px-10 lg:pb-12 lg:pt-12 xl:pb-14 xl:pt-14 2xl:max-w-[84rem]">
        <div className="grid items-center gap-8 sm:gap-10 lg:grid-cols-[minmax(0,1.02fr)_minmax(0,0.98fr)] lg:gap-10 xl:gap-16">
          {/* Left column: clear positioning, focused CTAs, calm search */}
          <div className="min-w-0">
            <p className="inline-flex items-start gap-2 text-xs font-bold uppercase leading-4 tracking-[0.13em] text-primary">
              <span aria-hidden="true" className="mt-1 h-2 w-2 shrink-0 rounded-full bg-gold" />
              <span>Ethiopia&apos;s Exit Exam &amp; NGAT / GAT Companion</span>
            </p>

            <h1
              id="home-hero-title"
              className="mt-4 pb-1 font-display text-[clamp(1.78rem,7vw,2.6rem)] font-bold leading-[1.08] tracking-[-0.035em] text-ink sm:text-[2.85rem] md:text-[3.1rem] lg:text-[2.75rem] xl:text-[3.45rem] 2xl:text-[3.85rem]"
            >
              <span className="block">Prepare smarter for</span>
              <span className="relative mt-0.5 inline-block text-primary">
                Exit Exam &amp; GAT
                <svg
                  aria-hidden="true"
                  viewBox="0 0 280 12"
                  fill="none"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute -bottom-1.5 left-0 h-2.5 w-full text-gold sm:h-3"
                >
                  <path
                    d="M2 9C66 2.5 178 1.5 278 8"
                    stroke="currentColor"
                    strokeWidth="4"
                    strokeLinecap="round"
                  />
                </svg>
              </span>
            </h1>

            <p className="mt-5 max-w-[34rem] text-[15px] leading-relaxed text-ink-soft sm:mt-6 sm:text-[17px] sm:leading-7">
              Practice department-based past questions, model exams, and clear explanations — built
              for focused, timed preparation across Ethiopia.
            </p>

            <div className="mt-7 flex flex-col gap-3 min-[430px]:flex-row min-[430px]:flex-wrap min-[430px]:items-center">
              <Link
                href="/exams/exit-exam"
                className="group inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-[0_12px_28px_-12px_rgba(89,79,182,0.65)] transition-all hover:-translate-y-0.5 hover:bg-primary-dark focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[430px]:w-auto sm:px-6"
              >
                Explore Exit Exam
                <ArrowRight
                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                  aria-hidden="true"
                />
              </Link>
              <Link
                href="/exams/gat"
                className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-5 py-3 text-sm font-bold text-ink transition-all hover:-translate-y-0.5 hover:border-primary/40 hover:bg-accent/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary min-[430px]:w-auto sm:px-6"
              >
                Practice GAT
                <ArrowUpRight className="h-4 w-4 text-primary" aria-hidden="true" />
              </Link>
            </div>

            <div className="mt-5 w-full max-w-[34rem] rounded-xl border border-line bg-white p-1 shadow-[0_8px_24px_-18px_rgba(33,28,70,0.28)] transition-all focus-within:border-primary has-[input:focus-visible]:ring-3 has-[input:focus-visible]:ring-primary/20">
              <SearchBar
                compact
                placeholder="Search exam or department..."
                className="[&_input]:min-h-11 [&_input]:rounded-lg [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-ink [&_input]:placeholder:text-ink-soft/75 [&_input]:shadow-none [&_input]:focus:border-0 [&_input]:focus:outline-none [&_input]:focus:ring-0 [&_svg]:text-primary/70"
              />
            </div>
          </div>

          {/* Real, backend-approved public sample question; never a premium bank question. */}
          <div className="min-w-0">
            <HeroPracticePreview sample={practiceSample} />
          </div>
        </div>
      </div>

      {/* Grounded proof bar with verified Ofijan stats */}
      <div className="border-t border-line bg-mist/60">
        <div className="mx-auto grid w-full max-w-7xl grid-cols-2 px-4 py-4 sm:grid-cols-3 sm:divide-x sm:divide-line sm:px-6 sm:py-5 md:px-8 lg:px-10 2xl:max-w-[84rem]">
          {TRUST_METRICS.map((metric, index) => (
            <div
              key={metric.value}
              className={`min-w-0 py-1 ${
                index === 0
                  ? "border-r border-line pr-4 sm:pr-8 lg:pr-10"
                  : index === 1
                    ? "pl-4 sm:px-8 lg:px-10"
                    : "col-span-2 mt-3 border-t border-line pt-3 sm:col-span-1 sm:mt-0 sm:border-t-0 sm:pl-8 sm:pt-1 lg:pl-10"
              }`}
            >
              <p className="font-display text-xl font-bold tracking-tight text-ink sm:text-2xl">
                {metric.value}
              </p>
              <p className="mt-0.5 text-xs leading-5 text-ink-soft sm:text-sm">{metric.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
