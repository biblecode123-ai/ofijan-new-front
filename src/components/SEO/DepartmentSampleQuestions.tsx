import Link from "next/link";
import JsonLd from "./JsonLd";
import { absoluteUrl } from "@shared/lib/seo";
import type { DepartmentSampleGroup } from "@shared/lib/exitExamServer";

/**
 * Free answered questions on a department page, rendered on the server so
 * searchers and AI crawlers see real questions for "[department] exit exam
 * questions and answers". The questions come from exams that are already
 * free (the same sample each exam's own page shows) or, for a department
 * with no free sample, from one premium exam, grouped by exam with a link to
 * the rest. Answers sit in a closed "Show answer", as on the exam pages.
 */
export default function DepartmentSampleQuestions({
  departmentName,
  departmentPath,
  groups,
  heading,
}: {
  departmentName: string;
  departmentPath: string;
  groups: DepartmentSampleGroup[];
  /** Section heading; the department page's default when not given. */
  heading?: string;
}) {
  if (groups.length === 0) return null;
  const total = groups.reduce((n, g) => n + g.sample.questions.length, 0);

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    "@id": `${absoluteUrl(departmentPath)}#sample-questions`,
    name: heading ? `${heading}: free sample questions` : `${departmentName} exit exam: free sample questions with answers`,
    url: absoluteUrl(departmentPath),
    inLanguage: "en",
    educationalLevel: "Undergraduate",
    about: { "@type": "Thing", name: `${departmentName} exit exam` },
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
          {heading ?? `${departmentName} exit exam questions and answers`}
        </h2>
        <p className="mt-2 text-gray-600">
          {total} free sample {total === 1 ? "question" : "questions"} from Ofijan&apos;s {departmentName} practice
          exams. Try each one, then open the answer and explanation.
        </p>

        {groups.map(({ exam, sample, premium }, groupIndex) => (
          <div key={exam.id} className="mt-10">
            <h3 className="text-lg font-semibold text-gray-900">
              <Link href={`/exam/${exam.id}`} className="hover:text-primary">
                {exam.title.replace(/\.+$/, "")}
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
