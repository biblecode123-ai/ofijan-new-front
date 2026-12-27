import Link from "next/link";
import JsonLd from "./JsonLd";
import { absoluteUrl } from "@shared/lib/seo";
import type { DepartmentSampleGroup, SampleQuestion } from "@shared/lib/exitExamServer";

/** Questions shown open; the rest are one tap away so the page stays short. */
const OPEN_QUESTIONS = 3;
const openCount = (groupIndex: number) => (groupIndex === 0 ? OPEN_QUESTIONS : 0);
const moreLabel = (n: number) => `Show ${n} more ${n === 1 ? "question" : "questions"}`;

function SampleItem({ q, number }: { q: SampleQuestion; number: number }) {
  const correct = q.options.find((o) => o.isCorrect)!;
  return (
    <li className="rounded-2xl bg-white p-5 ring-1 ring-line sm:p-6">
      <p className="text-lg font-bold leading-relaxed">
        <span className="mr-2 text-primary">{number}.</span>
        {q.question}
      </p>
      <ul className="mt-3">
        {q.options.map((o) => (
          <li
            key={o.label + o.text}
            className="flex gap-3 rounded-lg px-1 py-1.5 text-lg"
          >
            <span className="w-5 shrink-0 font-semibold text-primary">{o.label}.</span>
            <span>{o.text}</span>
          </li>
        ))}
      </ul>
      <details className="group mt-4">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center rounded-lg px-1 text-lg font-bold text-primary underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">Show answer</span>
          <span className="hidden group-open:inline">Hide answer</span>
        </summary>
        <div className="mt-2 rounded-xl bg-[#e6f5ee] px-4 py-3">
          <p className="text-lg">
            <span className="font-semibold">Answer: {correct.label}.</span> {correct.text}
          </p>
          {q.explanation && (
            <p className="mt-2 leading-relaxed text-ink">{q.explanation}</p>
          )}
        </div>
      </details>
    </li>
  );
}

/**
 * Public answered sample questions, rendered on the server so students and
 * search crawlers can see real practice content. The assessment label and
 * educational level are configurable so this shared section can serve both
 * department Exit Exam pages and category pages such as NGAT/GAT. Answers
 * sit in a closed "Show answer" disclosure.
 */
export default function DepartmentSampleQuestions({
  departmentName,
  departmentPath,
  groups,
  heading,
  assessmentLabel = "exit exam",
  educationalLevel = "Undergraduate",
}: {
  departmentName: string;
  departmentPath: string;
  groups: DepartmentSampleGroup[];
  /** Section heading; defaults to the department's assessment questions. */
  heading?: string;
  /** Assessment type shown in visible copy and structured data. */
  assessmentLabel?: string;
  /** Schema.org educational level appropriate to the assessment audience. */
  educationalLevel?: string;
}) {
  if (groups.length === 0) return null;
  const total = groups.reduce((n, g) => n + g.sample.questions.length, 0);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    "@id": `${absoluteUrl(departmentPath)}#sample-questions`,
    name: heading ? `${heading}: free sample questions` : `${departmentName} ${assessmentLabel}: free sample questions with answers`,
    url: absoluteUrl(departmentPath),
    inLanguage: "en",
    educationalLevel,
    about: { "@type": "Thing", name: `${departmentName} ${assessmentLabel}` },
    hasPart: groups.flatMap(({ sample }) =>
      sample.questions.map((q) => {
        const correct = q.options.find((o) => o.isCorrect)!;
        return {
          "@type": "Question",
          eduQuestionType: "Multiple choice",
          text: q.question,
          acceptedAnswer: {
            "@type": "Answer",
            text: correct.text,
            ...(q.explanation ? { answerExplanation: { "@type": "Comment", text: q.explanation } } : {}),
          },
          suggestedAnswer: q.options.filter((o) => !o.isCorrect).map((o) => ({ "@type": "Answer", text: o.text })),
        };
      }),
    ),
  };

  // Questions are numbered straight through the page, across exams.
  const offsets = groups.map((_, i) =>
    groups.slice(0, i).reduce((n, g) => n + g.sample.questions.length, 0),
  );
  return (
    <section aria-labelledby="department-sample-questions" className="bg-mist text-ink">
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="department-sample-questions" className="font-display text-2xl font-semibold sm:text-3xl">
          {heading ?? `${departmentName} ${assessmentLabel} questions and answers`}
        </h2>
        <p className="mt-2 text-lg text-ink-soft">
          {total} free sample {total === 1 ? "question" : "questions"} from Ofijan&apos;s {departmentName} practice exams. Try each one, then open the answer and explanation.
        </p>

        {groups.map(({ exam, sample, premium }, groupIndex) => (
          <div key={exam.id} className="mt-10">
            <h3 className="text-xl font-bold">
              <Link href={`/exam/${exam.id}`} className="hover:text-primary">
                {exam.title.replace(/\.+$/, "")}
              </Link>
            </h3>
            <ol className="mt-4 space-y-4">
              {sample.questions.slice(0, openCount(groupIndex)).map((q, i) => (
                <SampleItem key={`${exam.id}-${q.number}`} q={q} number={offsets[groupIndex] + i + 1} />
              ))}
            </ol>
            {sample.questions.length > openCount(groupIndex) && (
              // Folded, not removed: the questions stay in the server HTML.
              <details className="mt-4">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-center rounded-xl border-2 border-primary px-5 text-center text-lg font-bold text-primary hover:bg-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-gold [&::-webkit-details-marker]:hidden">
                  {moreLabel(sample.questions.length - openCount(groupIndex))}
                </summary>
                <ol className="mt-4 space-y-4">
                  {sample.questions.slice(openCount(groupIndex)).map((q, i) => (
                    <SampleItem
                      key={`${exam.id}-${q.number}`}
                      q={q}
                      number={offsets[groupIndex] + openCount(groupIndex) + i + 1}
                    />
                  ))}
                </ol>
              </details>
            )}
            {sample.totalQuestions > sample.questions.length && (
              <p className="mt-4 text-lg">
                <Link href={`/exam/${exam.id}`} className="inline-flex min-h-11 items-center font-semibold text-primary hover:underline">
                  {premium
                    ? `Get all ${sample.totalQuestions.toLocaleString("en-US")} questions in this premium exam`
                    : `Practise all ${sample.totalQuestions.toLocaleString("en-US")} questions in this exam`}
                </Link>
              </p>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
