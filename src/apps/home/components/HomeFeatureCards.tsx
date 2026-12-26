import Link from "next/link";

const FEATURES = [
  {
    title: "Exit Exam",
    description: "Work through department-based past questions and model exams for your university Exit Exam.",
    href: "/exams/exit-exam",
    titleClass: "text-[#594fb6]",
  },
  {
    title: "NGAT",
    description: "Practise verbal, quantitative and analytical reasoning for the National Graduate Admission Test.",
    href: "/exams/gat",
    titleClass: "text-[#58a9df]",
  },
  {
    title: "EUEE",
    description: "Browse available EUEE exam resources and practice materials.",
    href: "/exams",
    titleClass: "text-[#159b91]",
  },
  {
    title: "Blue Print",
    description: "Check the topics and learning outcomes covered by your exam before you begin studying.",
    href: "/blueprint",
    titleClass: "text-[#df913b]",
  },
];

export default function HomeFeatureCards() {
  return (
    <section aria-label="Explore Ofijan exam resources" className="bg-white px-4 pb-12 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map(({ title, description, href, titleClass }) => (
          <Link
            key={title}
            href={href}
            className="group flex min-h-44 flex-col rounded-2xl border border-[#eceaf3] bg-white p-6 text-left shadow-[0_5px_22px_rgba(31,28,68,0.07)] transition-colors hover:border-primary/35"
          >
            <span className={`font-display text-xl font-bold ${titleClass}`}>{title}</span>
            <span className="mt-3 block text-left text-sm leading-6 text-slate-600">{description}</span>
            <span className="mt-auto pt-5 text-sm font-semibold text-primary">View resources</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
