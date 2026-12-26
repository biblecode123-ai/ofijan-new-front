import Link from "next/link";
import JsonLd from "./JsonLd";
import { absoluteUrl } from "@shared/lib/seo";
import type { DepartmentSampleGroup } from "@shared/lib/exitExamServer";
import { examLinkTitle } from "@shared/lib/examLinkTitle";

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
    <section aria-labelledby="department-sample-questions" className="border-t border-gray-200 bg-white">
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="department-sample-questions" className="text-2xl font-bold text-gray-900 sm:text-3xl">
          {heading ?? `${departmentName} ${assessmentLabel} questions and answers`}
        </h2>
        <p className="mt-2 text-gray-600">
          {total} free sample {total === 1 ? "question" : "questions"} from Ofijan&apos;s {departmentName} practice exams. Try each one, then open the answer and explanation.
        </p>

        {groups.map(({ exam, sample, premium }, groupIndex) => (
          <div key={exam.id} className="mt-10">
            <h3 className="text-lg font-semibold text-gray-900">
              <Link href={`/exam/${exam.id}`} className="hover:text-primary">
                {examLinkTitle(exam, departmentName)}
              </Link>
            </h3>
            <ol className="mt-4 space-y-6">
              {sample.questions.map((q, i) => {
                const number = offsets[groupIndex] + i + 1;
                const correct = q.options.find((o) => o.isCorrect)!;
                return (
                  <li key={`${exam.id}-${q.number}`} className="rounded-2xl border border-gray-200 p-5 sm:p-6">
                    <p className="font-semibold leading-relaxed text-gray-900">
                      <span className="mr-2 text-primary">{number}.</span>
                      {q.question}
                    </p>
                    <ul className="mt-4 space-y-2">
                      {q.options.map((o) => (
                        <li
                          key={o.label + o.text}
                          className="flex gap-3 rounded-lg bg-gray-50 px-3.5 py-2.5 text-[0.95rem] text-gray-900"
                        >
                          <span className="w-5 shrink-0 font-semibold text-gray-500">{o.label}.</span>
                          <span>{o.text}</span>
                        </li>
                      ))}
                    </ul>
                    <details className="group mt-4">
                      <summary className="inline-flex cursor-pointer list-none items-center rounded-lg px-1 text-sm font-semibold text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
                        <span className="group-open:hidden">Show answer</span>
                        <span className="hidden group-open:inline">Hide answer</span>
                      </summary>
                      <div className="mt-3 border-l-2 border-amber-400 pl-4">
                        <p className="text-[0.95rem] text-gray-900">
                          <span className="font-semibold">Answer: {correct.label}.</span> {correct.text}
                        </p>
                        {q.explanation && (
                          <p className="mt-2 text-[0.95rem] leading-relaxed text-gray-600">{q.explanation}</p>
                        )}
                      </div>
                    </details>
                  </li>
                );
              })}
            </ol>
            {sample.totalQuestions > sample.questions.length && (
              <p className="mt-4 text-sm text-gray-600">
                <Link href={`/exam/${exam.id}`} className="font-semibold text-primary hover:underline">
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
