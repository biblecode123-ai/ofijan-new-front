import JsonLd from "@/components/SEO/JsonLd";
import RichMathContent from "@shared/components/RichMathContent";
import { absoluteUrl } from "@shared/lib/seo";
import type { ExamSample, PublicExamSummary } from "@shared/lib/exitExamServer";

/**
 * The first questions of a free exam, rendered on the server and kept on the
 * page after the exam player loads, so students and search engines see the
 * same content. Answers sit in a closed "Show answer" so they don't give
 * away the start of a timed test.
 */
export default function ExamSampleQuestions({
  exam,
  sample,
  departmentName,
}: {
  exam: PublicExamSummary;
  sample: ExamSample;
  departmentName?: string | null;
}) {
  const path = `/exam/${exam.id}`;
  const subject = departmentName ? `${departmentName} exit exam` : exam.title;

  // schema.org Quiz with one Question per sample, each with its accepted
  // (correct) and suggested (other) answers and the explanation as a comment.
  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    "@id": `${absoluteUrl(path)}#sample`,
    name: `${exam.title}: sample questions`,
    url: absoluteUrl(path),
    inLanguage: "en",
    educationalLevel: "Undergraduate",
    about: { "@type": "Thing", name: subject },
    hasPart: sample.questions.map((q) => {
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
        suggestedAnswer: q.options
          .filter((o) => !o.isCorrect)
          .map((o) => ({ "@type": "Answer", text: o.text })),
      };
    }),
  };

  return (
    <section aria-labelledby="sample-questions" className="border-t border-line bg-white">
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="sample-questions" className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Sample questions with answers
        </h2>
        <p className="mt-2 text-ink-soft">
          The first {sample.questions.length} of {sample.totalQuestions.toLocaleString("en-US")} questions in{" "}
          {exam.title.replace(/\.+$/, "")}. Try each one, then open the answer and explanation.
        </p>

        <ol className="mt-8 space-y-6">
          {sample.questions.map((q) => {
            const correct = q.options.find((o) => o.isCorrect)!;
            return (
              <li key={q.number} className="rounded-2xl border border-line p-5 sm:p-6">
                <div className="font-semibold leading-relaxed text-ink">
                  <span className="mr-2 text-primary">{q.number}.</span>
                  <RichMathContent>{q.question}</RichMathContent>
                </div>
                <ul className="mt-4 space-y-2">
                  {q.options.map((o) => (
                    <li key={o.label + o.text} className="flex gap-3 rounded-lg bg-mist px-3.5 py-2.5 text-[0.95rem] text-ink">
                      <span className="w-5 shrink-0 font-semibold text-ink-soft">{o.label}.</span>
                      <div className="min-w-0 flex-1"><RichMathContent>{o.text}</RichMathContent></div>
                    </li>
                  ))}
                </ul>
                <details className="group mt-4">
                  <summary className="inline-flex cursor-pointer list-none items-center rounded-lg px-1 text-sm font-semibold text-primary hover:text-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50 [&::-webkit-details-marker]:hidden">
                    <span className="group-open:hidden">Show answer</span>
                    <span className="hidden group-open:inline">Hide answer</span>
                  </summary>
                  <div className="mt-3 border-l-2 border-gold pl-4">
                    <div className="text-[0.95rem] text-ink">
                      <span className="font-semibold">Answer: {correct.label}.</span> <RichMathContent>{correct.text}</RichMathContent>
                    </div>
                    {q.explanation && (
                      <div className="mt-2 text-[0.95rem] leading-relaxed text-ink-soft"><RichMathContent>{q.explanation}</RichMathContent></div>
                    )}
                  </div>
                </details>
              </li>
            );
          })}
        </ol>

        {sample.totalQuestions > sample.questions.length && (
          <p className="mt-8 text-ink-soft">
            The other {(sample.totalQuestions - sample.questions.length).toLocaleString("en-US")} questions, with
            answers and explanations, are in the exam above, in study mode or as a timed test.
          </p>
        )}
      </div>
    </section>
  );
}
