import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getExitExamIndex } from "@shared/lib/exitExamServer";
import { AMHARIC_TEXT_CLASS, EXIT_EXAM_AM, QUESTIONS_AND_ANSWERS_AM } from "@shared/lib/amharicExitExam";

/**
 * Editorial draft only.
 *
 * Keep this page noindex and out of the sitemap until a fluent Amharic
 * editor reviews every Amharic sentence, search phrase and student-facing
 * instruction. The short phrases below are reused from the existing,
 * site-wide Amharic terminology helper.
 */
export const metadata: Metadata = {
  title: "የዩኒቨርሲቲ መውጫ ፈተና | University Exit Exam Preparation",
  description:
    "Explore Ethiopian university Exit Exam practice by department. Review available past and model exams, questions and answers, and preparation resources.",
  keywords: [
    "የመውጫ ፈተና",
    "የዩኒቨርሲቲ መውጫ ፈተና",
    "የመውጫ ፈተና ጥያቄዎች",
    "የመውጫ ፈተና ጥያቄዎችና መልሶች",
    "Ethiopian university Exit Exam",
    "Exit Exam questions and answers Ethiopia",
  ],
  robots: {
    index: false,
    follow: true,
    googleBot: { index: false, follow: true },
  },
};

export const revalidate = 3600;

export default async function AmharicExitExamLandingPage() {
  const departments = (await getExitExamIndex()).filter((department) => department.examsCount > 0);
  const totalExams = departments.reduce((sum, department) => sum + department.examsCount, 0);

  return (
    <main lang="am" className="min-h-screen bg-white">
      <section className="bg-primary text-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-14 lg:px-8">
          <nav aria-label="Breadcrumb" className="text-sm text-white/75">
            <ol className="flex flex-wrap items-center gap-2">
              <li><Link href="/" className="hover:text-white">Home</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li><Link href="/exams/exit-exam" className="hover:text-white">Exit Exam</Link></li>
              <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
              <li aria-current="page">አማርኛ</li>
            </ol>
          </nav>

          <div className="mt-8 max-w-3xl">
            <p lang="am" className={`text-sm font-semibold text-white/80 ${AMHARIC_TEXT_CLASS}`}>
              የኢትዮጵያ የዩኒቨርሲቲ ፈተና
            </p>
            <h1 lang="am" className={`mt-3 font-display text-3xl font-extrabold leading-tight sm:text-5xl ${AMHARIC_TEXT_CLASS}`}>
              የዩኒቨርሲቲ {EXIT_EXAM_AM}
            </h1>
            <p lang="am" className={`mt-3 text-xl text-white/90 sm:text-2xl ${AMHARIC_TEXT_CLASS}`}>
              {EXIT_EXAM_AM} {QUESTIONS_AND_ANSWERS_AM}
            </p>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-white/85 sm:text-lg">
              Find university Exit Exam practice by department. Choose your degree programme to see the
              published past and model exam sets currently available on Ofijan.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <a href="#departments" className="rounded-xl bg-white px-5 py-3 text-sm font-bold text-primary-dark hover:bg-white/90">
                Browse departments
              </a>
              <Link href="/exams/exit-exam" className="rounded-xl px-5 py-3 text-sm font-semibold text-white ring-1 ring-white/40 hover:bg-white/10">
                English Exit Exam directory
              </Link>
            </div>
            {departments.length > 0 && (
              <p className="mt-6 text-sm text-white/75">
                <strong className="text-white">{departments.length}</strong> departments with published exams ·{" "}
                <strong className="text-white">{totalExams.toLocaleString("en-US")}</strong> exam sets
              </p>
            )}
          </div>
        </div>
      </section>

      <section id="departments" aria-labelledby="departments-heading" className="scroll-mt-20">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <p lang="am" className={`text-sm font-semibold text-primary ${AMHARIC_TEXT_CLASS}`}>
              በትምህርት ክፍል
            </p>
            <h2 id="departments-heading" className="mt-2 font-display text-2xl font-bold text-ink sm:text-3xl">
              Choose your department
            </h2>
            <p className="mt-3 text-ink-soft">
              Department names remain in English so students can match the exact name of their degree programme.
              Open a department to review its available Exit Exam papers and practice material.
            </p>
          </div>

          {departments.length > 0 ? (
            <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department) => (
                <li key={department.id}>
                  <Link
                    href={department.path}
                    className="group flex h-full items-center justify-between gap-4 rounded-2xl border border-line bg-white p-5 transition hover:border-primary/40 hover:bg-mist focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                  >
                    <span>
                      <span className="block font-semibold text-ink group-hover:text-primary">{department.name}</span>
                      <span className="mt-1 block text-sm text-ink-soft">
                        {department.examsCount.toLocaleString("en-US")} available exam sets
                      </span>
                    </span>
                    <ChevronRight aria-hidden="true" className="h-5 w-5 shrink-0 text-ink-soft group-hover:text-primary" />
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-6 rounded-xl border border-line bg-mist p-5 text-sm text-ink-soft">
              The department list is temporarily unavailable. Please use the main Exit Exam directory.
            </p>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-mist/60">
        <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-ink">How to use the department directory</h2>
          <ol className="mt-5 grid gap-4 sm:grid-cols-2">
            <li className="rounded-xl border border-line bg-white p-5">
              <span className="font-semibold text-ink">1. Select your department</span>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Choose the department that matches your university degree programme.
              </p>
            </li>
            <li className="rounded-xl border border-line bg-white p-5">
              <span className="font-semibold text-ink">2. Open available exam sets</span>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Review the years and practice sets actually published for that department.
              </p>
            </li>
            <li className="rounded-xl border border-line bg-white p-5">
              <span className="font-semibold text-ink">3. Practise and check your answers</span>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Use the answer and explanation information shown with each question where available.
              </p>
            </li>
            <li className="rounded-xl border border-line bg-white p-5">
              <span className="font-semibold text-ink">4. Review your weak areas</span>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">
                Return to questions you missed and continue practising the topics that need attention.
              </p>
            </li>
          </ol>
        </div>
      </section>
    </main>
  );
}
