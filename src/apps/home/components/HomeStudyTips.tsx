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
    title: "Time Management",
    description: "Use timed practice sessions to improve your speed and exam readiness.",
  },
  {
    number: "04",
    title: "Group Study",
    description: "Discuss difficult topics with peers and learn from different perspectives.",
  },
];

export default function HomeStudyTips() {
  return (
    <section aria-labelledby="home-study-tips-title" className="bg-white px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mx-auto mb-8 max-w-2xl text-center sm:mb-10">
          <h2 id="home-study-tips-title" className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">
            Expert Study Tips
          </h2>
          <p className="mt-2 text-base leading-7 text-ink-soft">
            Maximize your exam preparation with proven strategies
          </p>
        </header>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
          {TIPS.map((tip) => (
            <article key={tip.number} className="flex flex-col rounded-2xl border border-line bg-white p-6 text-left">
              <p className="font-display text-sm font-bold tracking-wider text-primary/70">{tip.number}</p>
              <h3 className="mt-3 text-base font-bold text-ink">{tip.title}</h3>
              <p className="mt-2 text-left text-sm leading-6 text-ink-soft">{tip.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
