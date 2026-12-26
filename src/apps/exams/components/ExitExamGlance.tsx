import Link from "next/link";

/*
 * Server-rendered parts of /exams/exit-exam that carry facts a student (or a
 * search or answer engine) can quote: the pass mark drawn as 100 marks, and a
 * short "at a glance" list. Every statement here is one the site already
 * makes elsewhere (category copy, FAQs); the counts come from the live index.
 */

export interface GlanceCounts {
  departments: number;
  exams: number;
}

/** "Exit exam at a glance": plain facts in a definition list. */
export function ExitExamAtAGlance({ counts }: { counts: GlanceCounts }) {
  const facts: { term: string; detail: React.ReactNode }[] = [
    {
      term: "Who takes it",
      detail: "Undergraduate students in Ethiopia, before they graduate.",
    },
    {
      term: "Who sets it",
      detail: "The Ministry of Education, one exam per department. Students in the same department sit the same exam, whichever university they attend.",
    },
    {
    {
      term: "What it covers",
      detail: (
        <>
          The core courses of your department. Where the Ministry has published one, the{" "}
          <Link href="/blueprint" className="font-medium text-primary underline-offset-2 hover:underline">
            exam blueprint
          </Link>{" "}
          shows how the questions are shared between courses.
        </>
      ),
    },
    ...(counts.departments > 0
      ? [
          {
            term: "Practice on Ofijan",
            detail: (
              <>
                {counts.exams.toLocaleString("en-US")} past and model exams with answers, across {counts.departments}{" "}
                departments. See which{" "}
                <Link href="/insights/exit-exam" className="font-medium text-primary underline-offset-2 hover:underline">
                  courses students get wrong most
                </Link>
                .
              </>
            ),
          },
        ]
      : []),
  ];

  return (
    <section aria-labelledby="exit-exam-glance" className="border-b border-line bg-white">
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:px-6 sm:py-12 lg:grid-cols-[minmax(0,18rem)_1fr] lg:gap-16 lg:px-8">
        <div>
          <h2 id="exit-exam-glance" className="font-display text-2xl font-bold text-ink sm:text-3xl">
            The exit exam at a glance
          </h2>
          <p lang="am" className="mt-2 font-[family-name:var(--font-ethiopic)] text-base text-ink-soft">
            የዩኒቨርሲቲ መውጫ ፈተና በአጭሩ
          </p>
        </div>
        <dl className="grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {facts.map(({ term, detail }) => (
            <div key={term} className="border-t-2 border-primary/15 pt-3">
              <dt className="text-sm font-semibold text-primary">{term}</dt>
              <dd className="mt-1.5 text-[0.95rem] leading-relaxed text-ink">{detail}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
