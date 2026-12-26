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
        <div className="mb-9 max-w-2xl sm:mb-11">
          <h2 id="home-study-tips-title" className="font-display text-3xl font-bold tracking-tight text-ink sm:text-4xl">
            Practical ways to prepare
          </h2>
          <p className="mt-3 text-base text-ink-soft sm:text-lg">
            Maximize your exam preparation with proven strategies
          </p>
        </div>
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {TIPS.map((tip) => (
            <article key={tip.number} className="min-h-48 border-t-2 border-primary bg-white px-1 py-5 sm:py-6">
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
