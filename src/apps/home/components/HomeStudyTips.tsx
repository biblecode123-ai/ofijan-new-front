const TIPS = [
  {
    number: "01",
    title: "Practice Daily",
    description: "Consistent daily practice strengthens retention and builds confidence.",
  },
  {
    number: "02",
    title: "Review Mistakes",
    description: "Study incorrect answers and explanations to understand concepts more deeply.",
  },
  {
    number: "03",
    title: "Manage Your Time",
    description: "Use timed practice sessions to improve your speed and exam readiness.",
  },
  {
    number: "04",
    title: "Study Together",
    description: "Discuss difficult topics with peers and learn from different perspectives.",
  },
];

export default function HomeStudyTips() {
  return (
    <section aria-labelledby="home-study-tips-title" className="bg-white px-4 py-14 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-[90rem]">
        <div className="mb-9 text-center sm:mb-11">
          <h2 id="home-study-tips-title" className="font-display text-3xl font-extrabold tracking-tight text-primary sm:text-4xl">
            Expert Study Tips
          </h2>
          <p className="mt-3 text-base text-ink-soft sm:text-lg">
            Maximize your exam preparation with proven strategies
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {TIPS.map((tip) => (
            <article key={tip.number} className="min-h-56 rounded-2xl border border-line bg-white p-6 shadow-[0_12px_34px_-25px_rgba(35,29,83,0.35)] transition hover:-translate-y-0.5 hover:shadow-[0_18px_38px_-24px_rgba(35,29,83,0.3)] sm:p-7">
              <p className="font-display text-3xl font-extrabold tracking-tight text-ink/70">{tip.number}</p>
              <h3 className="mt-5 text-lg font-bold text-ink">{tip.title}</h3>
              <p className="mt-3 text-sm leading-6 text-ink-soft">{tip.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
