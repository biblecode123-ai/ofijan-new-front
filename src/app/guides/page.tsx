import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, Clock3 } from "lucide-react";
import JsonLd from "@/components/SEO/JsonLd";
import { SEO_GUIDES } from "@shared/lib/seoGuides";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";

export const revalidate = 3600;

export const metadata: Metadata = buildPageMetadata({
  title: "Exam Preparation Guides for Ethiopia",
  description: "Practical Ethiopian university Exit Exam and NGAT preparation guides: study planning, blueprint use, reasoning practice and mock-test strategies.",
  path: "/guides",
  keywords: ["Ethiopian exit exam preparation guide", "NGAT preparation", "GAT study tips", "exit exam blueprint"]
});

export default function GuidesPage() {
  const structuredData = [
    breadcrumbJsonLd([{ name: "Home", path: "/" }, { name: "Guides", path: "/guides" }]),
    {
      "@context": "https://schema.org",
      "@type": "CollectionPage",
      name: "Ofijan Exam Preparation Guides",
      description: "Practical guides for Ethiopian university Exit Exam and NGAT preparation.",
      url: absoluteUrl("/guides"),
      mainEntity: {
        "@type": "ItemList",
        itemListElement: SEO_GUIDES.map((guide, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: guide.title,
          url: absoluteUrl(`/guides/${guide.slug}`)
        }))
      }
    }
  ];

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={structuredData} />
      <section className="border-b border-line bg-mist">
        <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 lg:px-8">
          <p className="text-sm font-bold uppercase tracking-[0.14em] text-primary">Ofijan learning resources</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
            Practical guides for your next exam
          </h1>
          <p className="mt-5 max-w-2xl text-lg leading-relaxed text-ink-soft">
            Clear, student-focused advice for preparing for Ethiopia&apos;s university Exit Exam and National Graduate Admission Test. Learn a strategy, practise it and measure your progress.
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid gap-5 md:grid-cols-2">
          {SEO_GUIDES.map((guide) => (
            <article key={guide.slug} className="flex h-full flex-col rounded-2xl border border-line bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between gap-3 text-xs font-semibold uppercase tracking-wide text-primary">
                <span>{guide.category}</span>
                <span className="inline-flex items-center gap-1 text-ink-soft normal-case tracking-normal">
                  <Clock3 className="h-3.5 w-3.5" aria-hidden="true" /> {guide.readTime}
                </span>
              </div>
              <h2 className="mt-4 font-display text-2xl font-bold leading-snug text-ink">{guide.title}</h2>
              <p className="mt-3 flex-1 leading-relaxed text-ink-soft">{guide.description}</p>
              <Link href={`/guides/${guide.slug}`} className="mt-6 inline-flex items-center gap-2 font-semibold text-primary hover:underline">
                Read guide <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </article>
          ))}
        </div>
        <p className="mt-10 text-lg text-ink-soft">
          Choosing where to practise?{" "}
          <Link href="/best-exam-preparation-platforms-ethiopia" className="font-semibold text-primary underline underline-offset-4 hover:text-primary-dark">
            Compare exam preparation platforms in Ethiopia
          </Link>
          .
        </p>
        <div className="mt-8 rounded-2xl bg-mist p-6 sm:p-8">
          <div className="flex items-start gap-4">
            <BookOpen className="mt-1 h-6 w-6 shrink-0 text-primary" aria-hidden="true" />
            <div>
              <h2 className="font-display text-xl font-bold text-ink">Put the advice into practice</h2>
              <p className="mt-2 leading-relaxed text-ink-soft">Choose your exam and department to find available practice materials on Ofijan.</p>
              <div className="mt-4 flex flex-wrap gap-3">
                <Link href="/exams/exit-exam" className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white hover:opacity-90">Exit Exam practice</Link>
                <Link href="/exams/gat" className="rounded-xl border border-line bg-white px-4 py-2.5 text-sm font-semibold text-ink hover:border-primary">NGAT / GAT practice</Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
