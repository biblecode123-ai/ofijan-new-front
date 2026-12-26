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
    <section aria-labelledby="home-study-tips-title" className="bg-white px-4 py-16 sm:px-6 sm:py-20 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <header className="mx-auto mb-10 max-w-2xl text-center sm:mb-12">
          <h2 id="home-study-tips-title" className="font-display text-3xl font-bold tracking-tight text-primary sm:text-4xl">
            Expert Study Tips
          </h2>
          <p className="mt-3 text-base leading-7 text-slate-500 sm:text-lg">
            Maximize your exam preparation with proven strategies
          </p>
        </header>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {TIPS.map((tip) => (
            <article key={tip.number} className="min-h-48 rounded-2xl border border-[#eceaf3] bg-white p-6 text-left shadow-[0_5px_22px_rgba(31,28,68,0.06)]">
              <p className="font-display text-3xl font-bold tracking-tight text-primary">{tip.number}</p>
              <h3 className="mt-5 text-lg font-bold text-slate-800">{tip.title}</h3>
              <p className="mt-3 text-left text-sm leading-6 text-slate-500">{tip.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
