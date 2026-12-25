"use client";

import Link from "next/link";
import { ArrowUpRight, BookOpen, GraduationCap, FileText, ClipboardCheck } from "lucide-react";

const FEATURES = [
  {
    title: "Exit Exam",
    description: "Practice for Ethiopian university Exit Exams with department-based past questions and model exams.",
    href: "/exams/exit-exam",
    icon: BookOpen,
    tone: "text-primary bg-primary/10",
  },
  {
    title: "NGAT / GAT",
    description: "Build confidence with verbal, quantitative and analytical reasoning practice.",
    href: "/exams/gat",
    icon: GraduationCap,
    tone: "text-[#55b8c5] bg-[#55b8c5]/10",
  },
  {
    title: "EUEE",
    description: "Explore university entrance exam practice and available learning resources.",
    href: "/exams",
    icon: ClipboardCheck,
    tone: "text-[#159f91] bg-[#159f91]/10",
  },
  {
    title: "Blueprint",
    description: "Review exam topics and learning outcomes to guide your preparation.",
    href: "/blueprint",
    icon: FileText,
    tone: "text-[#d99b22] bg-[#d99b22]/10",
  },
];

export default function HomeFeatureCards() {
  return (
    <section aria-label="Explore Ofijan exam resources" className="mx-auto w-full max-w-[90rem] px-4 pb-14 sm:px-6 lg:px-8">
      <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
        {FEATURES.map(({ title, description, href, icon: Icon, tone }) => (
          <Link
            key={title}
            href={href}
            className="group flex min-h-52 flex-col rounded-[1.5rem] border border-line bg-white p-6 shadow-[0_10px_32px_-24px_rgba(35,29,83,0.35)] transition duration-200 hover:-translate-y-1 hover:border-primary/30 hover:shadow-[0_18px_38px_-22px_rgba(35,29,83,0.35)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
          >
            <span className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
              <Icon className="h-6 w-6" aria-hidden="true" />
            </span>
            <span className="mt-5 flex items-center justify-between gap-3">
              <span className="font-display text-xl font-bold text-ink">{title}</span>
              <ArrowUpRight className="h-5 w-5 shrink-0 text-ink-soft transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" aria-hidden="true" />
            </span>
            <span className="mt-2 text-sm leading-6 text-ink-soft">{description}</span>
          </Link>
        ))}
      </div>
    </section>
  );
}
