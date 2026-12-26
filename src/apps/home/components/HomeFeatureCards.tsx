import Link from "next/link";
import { Award, BookOpen, Ruler } from "lucide-react";

const FEATURES = [
  {
    title: "Exit Exam",
    description: "Work through department-based past questions and model exams for your university Exit Exam.",
    href: "/exams/exit-exam",
    action: "Open Exit Exam",
    Icon: Award,
  },
  {
    title: "NGAT",
    description: "Practise verbal, quantitative and analytical reasoning for the National Graduate Admission Test.",
    href: "/exams/gat",
    action: "Open GAT practice",
    Icon: BookOpen,
  },
  {
    title: "Blueprint",
    description: "Check the topics and learning outcomes covered by your exam before you begin studying.",
    href: "/blueprint",
    action: "Open blueprint",
    Icon: Ruler,
  },
];

export default function HomeFeatureCards() {
  return (
    <section aria-label="Explore Ofijan exam resources" className="bg-white px-4 pb-4 sm:px-6 lg:px-8">
      <div className="mx-auto grid w-full max-w-7xl grid-cols-1 gap-4 sm:grid-cols-3 sm:gap-5">
        {FEATURES.map(({ title, description, href, action, Icon }) => (
          <Link
            key={title}
            href={href}
            className="group flex flex-col rounded-2xl border border-line bg-white p-6 text-left transition-colors hover:border-primary/45"
          >
            <span className="mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-accent text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="font-display text-lg font-bold text-ink">{title}</span>
            <span className="mt-2 block text-left text-sm leading-6 text-ink-soft">{description}</span>
            <span className="mt-auto pt-5 text-sm font-semibold text-primary group-hover:underline">{action}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
