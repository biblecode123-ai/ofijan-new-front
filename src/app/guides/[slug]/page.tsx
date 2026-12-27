import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, Clock3 } from "lucide-react";
import JsonLd from "@/components/SEO/JsonLd";
import GuideResourceLink from "@shared/components/GuideResourceLink";
import { SEO_GUIDES, getSeoGuide, guideDate, guideSources } from "@shared/lib/seoGuides";
import { DEFAULT_OG_IMAGE, SITE_URL, absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return SEO_GUIDES.map((guide) => ({ slug: guide.slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const guide = getSeoGuide(slug);
  if (!guide) return { title: "Guide not found", robots: { index: false, follow: true } };
  return buildPageMetadata({
    title: guide.metaTitle ?? guide.title,
    description: guide.description,
    path: `/guides/${guide.slug}`,
    type: "article",
    keywords: [
      guide.category.toLowerCase(),
      "exam preparation Ethiopia",
      "Ofijan study guide",
      ...(guide.slug === "how-to-practise-exit-exam-questions-with-answers"
        ? ["Ethiopian Exit Exam mock test", "Exit Exam practice test", "timed Exit Exam questions"]
        : [])
    ]
  });
}

export default async function GuideDetailPage({ params }: Props) {
  const { slug } = await params;
  const guide = getSeoGuide(slug);
  if (!guide) notFound();

  const sources = guideSources(guide);
  const ownLinks = guide.relatedLinks.filter((link) => !sources.includes(link));
  const articleUrl = absoluteUrl(`/guides/${guide.slug}`);
  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Guides", path: "/guides" },
      { name: guide.title, path: `/guides/${guide.slug}` }
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: guide.title,
      description: guide.description,
      articleSection: guide.category,
      inLanguage: "en",
      mainEntityOfPage: articleUrl,
      datePublished: guide.published,
      dateModified: guide.updated,
      image: absoluteUrl(DEFAULT_OG_IMAGE),
      author: { "@id": `${SITE_URL}/#organization`, "@type": "Organization", name: "Ofijan", url: absoluteUrl("/about") },
      publisher: { "@id": `${SITE_URL}/#organization` },
      ...(sources.length > 0 ? { citation: sources.map((source) => source.href) } : {})
    }
  ];

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={structuredData} />
      <article className="mx-auto max-w-3xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li><Link href="/guides" className="hover:text-primary">Guides</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">{guide.category}</li>
          </ol>
        </nav>
        <header className="border-b border-line pb-8 pt-10">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-primary">{guide.category}</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold leading-tight text-ink sm:text-5xl">{guide.title}</h1>
          <p className="mt-5 text-lg leading-relaxed text-ink-soft">{guide.intro}</p>
          <p className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-1 text-base text-ink-soft">
            <span>By <Link href="/about" className="font-semibold text-primary hover:underline">Ofijan</Link></span>
            <span>Updated <time dateTime={guide.updated}>{guideDate(guide.updated)}</time></span>
            <span className="inline-flex items-center gap-2"><Clock3 className="h-4 w-4" aria-hidden="true" /> {guide.readTime}</span>
          </p>
        </header>
        <div className="prose prose-lg mt-8 max-w-none prose-headings:font-display prose-headings:text-ink prose-p:leading-relaxed prose-p:text-ink-soft prose-li:text-ink-soft prose-strong:text-ink">
          {guide.sections.map((section) => (
            <section key={section.heading} className="mb-9">
              <h2>{section.heading}</h2>
              {section.paragraphs.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
              {section.bullets && <ul>{section.bullets.map((bullet) => <li key={bullet}>{bullet}</li>)}</ul>}
            </section>
          ))}
        </div>
        {sources.length > 0 && (
          <section className="mt-12 border-t border-line pt-8" aria-labelledby="official-sources">
            <h2 id="official-sources" className="font-display text-2xl font-bold text-ink">Official sources</h2>
            <ul className="mt-4 space-y-4">
              {sources.map((source) => (
                <li key={source.href}>
                  <GuideResourceLink href={source.href} label={source.label} guideSlug={guide.slug} className="font-semibold text-primary hover:underline" />
                  <p className="mt-1 leading-relaxed text-ink-soft">{source.description}</p>
                </li>
              ))}
            </ul>
          </section>
        )}
        <section className="mt-12 rounded-2xl border border-line bg-mist p-6 sm:p-8" aria-labelledby="related-resources">
          <h2 id="related-resources" className="font-display text-2xl font-bold text-ink">Continue your preparation</h2>
          <div className="mt-5 space-y-4">
            {ownLinks.map((item) => (
              <div key={item.href} className="border-b border-line pb-4 last:border-0 last:pb-0">
                <GuideResourceLink href={item.href} label={item.label} guideSlug={guide.slug} className="font-semibold text-primary hover:underline" />
                <p className="mt-1 text-sm leading-relaxed text-ink-soft">{item.description}</p>
              </div>
            ))}
          </div>
        </section>
        <p className="mt-8 text-sm text-ink-soft">Explore more <Link href="/guides" className="font-semibold text-primary hover:underline">Ofijan preparation guides</Link>.</p>
      </article>
    </main>
  );
}
