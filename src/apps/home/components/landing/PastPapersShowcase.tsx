import Image from "next/image";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { FIRST_EXIT_EXAM_YEAR } from "@shared/lib/exitExamYears";
import { HOME_HEADING } from "./homeLayout";
import SnapCarousel from "./SnapCarousel";

export interface PublishedPaper {
  slug: string;
  /** Ethiopian calendar year. */
  year: number;
}

/**
 * Free questions only (each paper's first ten), cropped to the question box.
 * The question is also written out as text, so it can be read on a phone, by a
 * screen reader and by search engines.
 */
const QUESTIONS = [
  {
    slug: "computer-science-exit-exam-mock-2016-ec",
    department: "Computer Science",
    year: 2016,
    image: "computer-science-exit-exam-question-2016",
    width: 809,
    height: 210,
    question: "At which level of the three-schema architecture would a database designer specify entities, relationships and data types?",
  },
  {
    slug: "nursing-exit-exam-mock-2018-ec",
    department: "Nursing",
    year: 2018,
    image: "nursing-exit-exam-question-2018",
    width: 692,
    height: 166,
    question: "Which diagnostic procedure is most commonly applied to determine the location of myocardial damage?",
  },
  {
    slug: "law-exit-exam-mock-2016-ec",
    department: "Law",
    year: 2016,
    image: "law-exit-exam-question-2016",
    width: 797,
    height: 185,
    question: "Which school of jurisprudence puts the judicial institution at the center of its philosophy of law?",
  },
  {
    slug: "accounting-and-finance-exit-exam-mock-2018-ec",
    department: "Accounting and Finance",
    year: 2018,
    image: "accounting-exit-exam-question-2018",
    width: 698,
    height: 190,
    question: "Which tactic amends a company's articles or bylaws to resist a hostile takeover?",
  },
  {
    slug: "pharmacy-exit-exam-mock-2016-ec",
    department: "Pharmacy",
    year: 2016,
    image: "pharmacy-exit-exam-question-2016",
    width: 797,
    height: 212,
    question: "Why do bottled gas, kerosene and alcohol need special storage conditions?",
  },
  {
    slug: "electrical-and-computer-engineering-exit-exam-mock-2016-ec",
    department: "Electrical and Computer Engineering",
    year: 2016,
    image: "electrical-engineering-exit-exam-question-2016",
    width: 796,
    height: 187,
    question: "Which operator represents the logical AND in C++?",
  },
];

/** Past papers on the homepage: a short history, then real questions to open. */
export default function PastPapersShowcase({ papers }: { papers: PublishedPaper[] }) {
  const published = new Set(papers.map((p) => p.slug));
  const questions = QUESTIONS.filter((q) => published.has(q.slug));
  if (questions.length === 0) return null;

  const perYear = new Map<number, number>();
  for (const { year } of papers) perYear.set(year, (perYear.get(year) ?? 0) + 1);
  const years = [...perYear].filter(([year]) => year > FIRST_EXIT_EXAM_YEAR).sort(([a], [b]) => a - b);

  return (
    <section aria-labelledby="home-past-papers" className="border-t border-line bg-white">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8 lg:py-20">
        <div className="grid gap-8 lg:grid-cols-2 lg:items-end lg:gap-16">
          <div>
            <h2 id="home-past-papers" className={`${HOME_HEADING} [text-wrap:balance]`}>
              Real Ethiopian Exit Exam past papers
            </h2>
            <p className="mt-3 max-w-xl text-lg leading-relaxed text-ink-soft">
              Ofijan has helped students since the first national Exit Exam in {FIRST_EXIT_EXAM_YEAR} E.C. Open the
              mock exam papers and see how the questions really look.
            </p>
          </div>
          <ol className="flex border-t-2 border-primary/25">
            <Milestone year={FIRST_EXIT_EXAM_YEAR} text="First Exit Exam" />
            {years.map(([year, count]) => (
              <Milestone key={year} year={year} text={`${count} ${count === 1 ? "paper" : "papers"}`} />
            ))}
          </ol>
        </div>

        <SnapCarousel label="Exit Exam past paper questions" className="mt-9 sm:mt-12">
          {questions.map((q) => (
            <li key={q.slug} className="w-[86%] shrink-0 snap-start sm:w-[30rem] lg:w-[34rem]">
              <Link
                href={`/past-papers/${q.slug}`}
                className="group flex h-full flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-line transition-shadow hover:ring-2 hover:ring-primary focus-visible:outline-3 focus-visible:outline-gold"
              >
                <span className="flex h-28 items-center bg-[#e7f3f5] p-3 sm:h-44 sm:p-4">
                  <Image
                    src={`/images/past-papers/${q.image}.webp`}
                    alt={`${q.department} Exit Exam mock question from ${q.year} E.C., as shown on the exam screen`}
                    width={q.width}
                    height={q.height}
                    sizes="(min-width: 1024px) 512px, (min-width: 640px) 448px, 80vw"
                    className="h-auto w-full"
                  />
                </span>
                <span className="flex flex-1 flex-col p-5 sm:p-6">
                  <span className="font-bold text-primary">
                    {q.department}, {q.year} E.C.
                  </span>
                  <span className="mt-1.5 text-lg leading-snug">{q.question}</span>
                  <span className="mt-auto inline-flex items-center gap-1 pt-4 font-bold group-hover:text-primary">
                    See the free questions
                    <ChevronRight aria-hidden="true" className="h-5 w-5" />
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </SnapCarousel>

        <Link
          href="/past-papers"
          className="mt-6 inline-flex min-h-12 items-center text-lg font-bold text-primary underline underline-offset-4 hover:text-primary-dark focus-visible:outline-3 focus-visible:outline-gold"
        >
          All past papers by department
        </Link>
      </div>
    </section>
  );
}

function Milestone({ year, text }: { year: number; text: string }) {
  return (
    <li className="relative flex-1 pr-2 pt-4 before:absolute before:-top-[7px] before:left-0 before:h-3 before:w-3 before:rounded-full before:bg-primary">
      <span className="block font-display text-xl font-semibold sm:text-2xl">{year}</span>
      <span className="block leading-snug text-ink-soft">{text}</span>
    </li>
  );
}
