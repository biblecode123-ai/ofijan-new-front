import JsonLd from "@/components/SEO/JsonLd";
import { absoluteUrl } from "@shared/lib/seo";
import type { ExamSample, PublicExamSummary } from "@shared/lib/exitExamServer";

/** Public samples show question text and choices only, never answer keys. */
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

  const structuredData = {
    "@context": "https://schema.org",
    "@type": "Quiz",
    "@id": `${absoluteUrl(path)}#sample`,
    name: `${exam.title}: sample questions`,
    url: absoluteUrl(path),
    inLanguage: "en",
    educationalLevel: "Undergraduate",
    about: { "@type": "Thing", name: subject },
    hasPart: sample.questions.map((q) => ({
      "@type": "Question",
      eduQuestionType: "Multiple choice",
      text: q.question,
      suggestedAnswer: q.options.map((o) => ({ "@type": "Answer", text: o.text })),
    })),
  };

  return (
    <section aria-labelledby="sample-questions" className="border-t border-line bg-white">
      <JsonLd data={structuredData} />
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
        <h2 id="sample-questions" className="font-display text-2xl font-bold text-ink sm:text-3xl">
          Sample questions
        </h2>
        <p className="mt-2 text-ink-soft">
          The first {sample.questions.length} of {sample.totalQuestions.toLocaleString("en-US")} questions in{" "}
          {exam.title.replace(/\\.+$/, "")}. Use these to preview the question style before opening the exam.
        </p>

        <ol className="mt-8 space-y-6">
          {sample.questions.map((q) => (
            <li key={q.number} className="rounded-2xl border border-line p-5 sm:p-6">
              <p className="font-semibold leading-relaxed text-ink">
                <span className="mr-2 text-primary">{q.number}.</span>
                {q.question}
              </p>
              <ul className="mt-4 space-y-2">
                {q.options.map((o) => (
                  <li key={o.label + o.text} className="flex gap-3 rounded-lg bg-mist px-3.5 py-2.5 text-[0.95rem] text-ink">
                    <span className="w-5 shrink-0 font-semibold text-ink-soft">{o.label}.</span>
                    <span>{o.text}</span>
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ol>

        {sample.totalQuestions > sample.questions.length && (
          <p className="mt-8 text-ink-soft">
            The other {(sample.totalQuestions - sample.questions.length).toLocaleString("en-US")} questions are available in the exam.
            Submit an answer in study mode to receive feedback, or take a timed test to see your score.
          </p>
        )}
      </div>
    </section>
  );
}
