"use client";

import Link from "next/link";
import { BookOpen, GraduationCap, FileText } from "lucide-react";

const FEATURES = [
  {
    title: "Exit Exam",
    description: "Work through department-based past questions and model exams for your university Exit Exam.",
    href: "/exams/exit-exam",
    icon: BookOpen,
  },
  {
    title: "NGAT / GAT",
    description: "Practise verbal, quantitative and analytical reasoning for the National Graduate Admission Test.",
    href: "/exams/gat",
    icon: GraduationCap,
  },
  {
    title: "Exam blueprints",
    description: "Check the topics and learning outcomes covered by your exam before you begin studying.",
    href: "/blueprint",
    icon: FileText,
  },
];

export default function HomeFeatureCards() {
  return (
    <section aria-label="Explore Ofijan exam resources" className="mx-auto w-full max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="grid gap-4 border-y border-line py-5 sm:grid-cols-2 xl:grid-cols-3">
        {FEATURES.map(({ title, description, href, icon: Icon }) => (
          <Link
            key={title}
            href={href}
            className="group flex min-h-40 gap-4 border-b border-line py-5 last:border-b-0 sm:border-b-0 sm:border-r sm:pr-5 sm:last:border-r-0 xl:min-h-36"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-accent text-primary">
              <Icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-base font-bold text-ink group-hover:text-primary">{title}</span>
              <span className="mt-2 block text-sm leading-6 text-ink-soft">{description}</span>
              <span className="mt-3 inline-block text-sm font-semibold text-primary underline-offset-4 group-hover:underline">View resources</span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}
