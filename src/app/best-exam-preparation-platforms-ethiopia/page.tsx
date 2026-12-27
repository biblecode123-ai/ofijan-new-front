import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, ExternalLink } from "lucide-react";
import JsonLd from "@/components/SEO/JsonLd";
import { absoluteUrl, breadcrumbJsonLd, buildPageMetadata } from "@shared/lib/seo";

const pagePath = "/best-exam-preparation-platforms-ethiopia";
const reviewedDate = "27 December 2026";

export const metadata: Metadata = buildPageMetadata({
  title: "Ethiopian Exit Exam & NGAT/GAT Preparation Platforms",
  description:
    "Compare Ethiopian exam-preparation platforms by Exit Exam coverage, practice tools, explanations, language options, mobile access and study support.",
  path: pagePath,
  type: "article",
  keywords: [
    "best exam preparation platforms in Ethiopia",
    "best exam preparation website Ethiopia",
    "Ethiopian exam preparation platforms",
    "best university exit exam preparation app",
    "Exit Exam practice platforms Ethiopia",
    "online exam preparation Ethiopia",
  ],
});

const platforms = [
  {
    name: "Ofijan",
    url: "https://ofijan.com/",
    focus: "University Exit Exam and NGAT/GAT preparation",
    publishedFeatures:
      "Department-based practice, past and model exams, study and timed practice, and published department blueprints where available.",
    language:
      "The Exit Exam hub includes Amharic search wording. A fully localized Afaan Oromo interface or question bank is not verified here.",
    consider:
      "Students who want an Exit Exam-focused directory alongside NGAT/GAT preparation and department-based practice.",
  },
  {
    name: "UniExits",
    url: "https://uniexits.com/",
    focus: "University Exit Exam preparation",
    publishedFeatures:
      "Department selection, timed exam mode, question-by-question practice and review of missed questions.",
    language: "The public homepage reviewed for this comparison does not clearly state supported interface or explanation languages.",
    consider:
      "Students who want a department-led Exit Exam practice workflow with timed and untimed options.",
  },
  {
    name: "EthioExit",
    url: "https://www.ethioexit.com/",
    focus: "University Exit Exam, EHPLE and NGAT/GAT preparation",
    publishedFeatures:
      "The public homepage advertises 2015–2018 Exit Exam past papers, 2020–2025 NGAT/GAT past exams, university and Ministry model exams, study files, progress tracking and daily question challenges.",
    language: "The current public homepage reviewed for this comparison does not clearly specify its interface or explanation languages.",
    consider:
      "Students who want a broader exam archive that also includes EHPLE and NGAT/GAT preparation.",
  },
  {
    name: "Zehulu",
    url: "https://zehulu.net/",
    focus: "Exit Exam, Grade 12 entrance, COC, driving tests and job interviews",
    publishedFeatures:
      "Practice by exam category, step-by-step explanations and performance tracking are described on its public homepage.",
    language: "The public homepage advertises English and Amharic explanations.",
    consider:
      "Students preparing for more than one exam category who want the advertised explanation and progress features.",
  },
  {
    name: "DOIT Exams",
    url: "https://dexams.doittechs.com/en",
    focus: "Grade 6, Grade 8, Grade 12 and university Exit Exam models",
    publishedFeatures:
      "Practice exams, short notes, weekly challenges, AI explanations and offline access are described on its public site.",
    language: "The public site advertises Amharic, English, Somali and Afaan Oromo.",
    consider:
      "Students who want a broader exam catalogue and the advertised four-language options.",
  },
  {
    name: "Exit Exam Web",
    url: "https://www.exitexams.com/about",
    focus: "University Exit Exam preparation",
    publishedFeatures:
      "Department-based questions, quizzes, mock exams, explanations and progress analytics are described on its About page.",
    language: "The public About page reviewed for this comparison does not specify language coverage.",
    consider:
      "Students looking for an Exit Exam-specific practice and progress-tracking service.",
  },
];

const criteria = [
  {
    title: "Your exact department",
    detail:
      "Check that the platform has practice material for your own degree programme. A large total question count does not guarantee useful coverage for your department.",
  },
  {
    title: "Question quality and explanations",
    detail:
      "Try a sample. Check whether the answer is correct, whether the explanation teaches the underlying idea, and whether the questions match your course level.",
  },
  {
    title: "Timed and untimed practice",
    detail:
      "Untimed practice helps you learn. Timed mock exams help you practise pacing. Ideally, you can use both and review mistakes afterwards.",
  },
  {
    title: "Blueprint and curriculum alignment",
    detail:
      "Look for department-specific blueprint references and transparent mapping. Do not assume a platform's suggested course list is an official blueprint.",
  },
  {
    title: "Language and accessibility",
    detail:
      "Confirm the language of the interface, questions and explanations separately. Also check phone usability, data consumption and offline access if connectivity is a concern.",
  },
  {
    title: "Price and access rules",
    detail:
      "Check what is free, what requires registration, what is premium, how long access lasts and whether the same account works on your phone and computer.",
  },
];

export default function BestExamPreparationPlatformsPage() {
  const structuredData = [
    breadcrumbJsonLd([
      { name: "Home", path: "/" },
      { name: "Best exam preparation platforms in Ethiopia", path: pagePath },
    ]),
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: "Best Exam Preparation Platforms in Ethiopia: A Student Comparison",
      description:
        "A transparent guide to comparing Ethiopian exam-preparation platforms by coverage, practice tools, explanations, language and access.",
      dateModified: "2026-12-27",
      inLanguage: "en",
      mainEntityOfPage: absoluteUrl(pagePath),
      author: { "@type": "Organization", name: "Ofijan", url: absoluteUrl("/") },
      publisher: { "@type": "Organization", name: "Ofijan", url: absoluteUrl("/") },
    },
  ];

  return (
    <main className="min-h-screen bg-white">
      <JsonLd data={structuredData} />
      <article className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="text-sm text-ink-soft">
          <ol className="flex flex-wrap items-center gap-1.5">
            <li><Link href="/" className="hover:text-primary">Home</Link></li>
            <li aria-hidden="true"><ChevronRight className="h-3.5 w-3.5" /></li>
            <li aria-current="page" className="font-medium text-ink">Platform comparison</li>
          </ol>
        </nav>

        <header className="border-b border-line pb-8 pt-10">
          <p className="text-sm font-bold uppercase tracking-[0.12em] text-primary">Ethiopian student guide</p>
          <h1 className="mt-3 max-w-4xl font-display text-4xl font-extrabold leading-tight text-ink sm:text-5xl">
            Best Exam Preparation Platforms in Ethiopia: How to Compare Your Options
          </h1>
          <p className="mt-5 max-w-3xl text-lg leading-relaxed text-ink-soft">
            The right exam-preparation platform depends on your department, the quality of its questions,
            the explanations it provides, and how you prefer to study. This guide compares publicly described
            features so you can decide what fits your preparation.
          </p>
          <p className="mt-4 text-sm text-ink-soft">Public website review · Last checked {reviewedDate}</p>
        </header>

        <section className="prose prose-lg mt-8 max-w-none prose-headings:font-display prose-headings:text-ink prose-p:leading-relaxed prose-p:text-ink-soft prose-li:text-ink-soft prose-strong:text-ink">
          <h2>There is no single best platform for every student</h2>
          <p>
            A platform that works well for an Accounting student may not have enough relevant material for a
            Nursing or Civil Engineering student. Before choosing, confirm that your department is covered and
            try the actual questions and explanations. Treat advertised question totals and student counts as
            claims made by each provider unless independently verified.
          </p>
          <p>
            The comparison below is not an independently tested ranking and does not declare a universal winner.
            It summarises features that each provider describes publicly. Availability, prices and features can
            change, so check the provider's own site before registering or paying.
          </p>

          <h2>Platforms to consider</h2>
        </section>

        <div className="mt-6 space-y-4">
          {platforms.map((platform, index) => (
            <section key={platform.name} className="rounded-2xl border border-line p-5 sm:p-6" aria-labelledby={`platform-${index}`}>
              <div className="flex flex-wrap items-start justify-between gap-3">
                <h3 id={`platform-${index}`} className="font-display text-xl font-bold text-ink">{platform.name}</h3>
                <a href={platform.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                  Visit website <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                </a>
              </div>
              <p className="mt-2 text-sm font-semibold text-ink">{platform.focus}</p>
              <dl className="mt-4 grid gap-3 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Publicly described tools</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{platform.publishedFeatures}</dd>
                </div>
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">Language information</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{platform.language}</dd>
                </div>
                <div className="sm:col-span-2">
                  <dt className="text-xs font-bold uppercase tracking-wide text-ink-soft">May suit students who</dt>
                  <dd className="mt-1 text-sm leading-relaxed text-ink-soft">{platform.consider}</dd>
                </div>
              </dl>
            </section>
          ))}
        </div>

        <section className="prose prose-lg mt-10 max-w-none prose-headings:font-display prose-headings:text-ink prose-p:leading-relaxed prose-p:text-ink-soft prose-li:text-ink-soft prose-strong:text-ink">
          <h2>How to choose an exam-preparation platform</h2>
          {criteria.map((item) => (
            <section key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </section>
          ))}

          <h2>What to know about language support</h2>
          <p>
            Language support can mean several different things: translated menus, translated questions,
            explanations in another language, or an AI tutor that can respond in that language. These are
            not interchangeable. Ask which parts are actually available before choosing a platform.
          </p>
          <p>
            Ofijan's Exit Exam hub currently includes Amharic search wording alongside its English content.
            We have not verified a complete Afaan Oromo interface or a translated Afaan Oromo Exit Exam
            question bank, so this guide does not claim that Ofijan currently provides those features.
          </p>

          <h2>Where Ofijan fits</h2>
          <p>
            Ofijan focuses on Ethiopian university Exit Exam and NGAT/GAT preparation. Its public Exit Exam
            directory lets students browse available practice by department, and its preparation journey
            connects practice exams with published department blueprints where available. The wider Ofijan
            library covers more than Exit Exam alone; its overall question and department totals should not
            be mistaken for Exit Exam-only coverage.
          </p>
          <p>
            If you are preparing for a university Exit Exam, start by checking whether your department has
            published practice material and whether the questions suit your course. You can explore the
            <Link href="/exams/exit-exam"> Ofijan Exit Exam department directory</Link> and compare its
            resources against the criteria above.
          </p>

          <h2>Questions students should ask before paying</h2>
          <ul>
            <li>Can I see sample questions before subscribing?</li>
            <li>Does my exact department have enough relevant questions?</li>
            <li>Are explanations available, and have answers been reviewed?</li>
            <li>Can I practise without a timer and take timed mock exams?</li>
            <li>Does the platform support my preferred language for questions and explanations?</li>
            <li>What is included in the free plan, and what does the paid plan unlock?</li>
            <li>Can I use it reliably on my Android phone and with my available internet connection?</li>
          </ul>

          <h2>How this comparison was prepared</h2>
          <p>
            We reviewed the public pages linked above on {reviewedDate}. The feature descriptions reflect
            what providers publish about their own services; they are not a hands-on quality test, a security
            audit or an independent verification of question-bank totals. We will update this page when
            providers publish material changes or when a feature can be checked directly.
          </p>
        </section>

        <section className="mt-10 rounded-2xl border border-line bg-mist p-6 sm:p-8" aria-labelledby="start-preparing">
          <h2 id="start-preparing" className="font-display text-2xl font-bold text-ink">Start with your department</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink-soft">
            Compare the available resources, then choose practice that matches your programme and the topics you need to strengthen.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link href="/exams/exit-exam" className="inline-flex rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white hover:bg-primary-dark">
              Browse Exit Exam departments
            </Link>
            <Link href="/exams/gat" className="inline-flex rounded-xl border border-line bg-white px-5 py-3 text-sm font-semibold text-ink hover:border-primary/40">
              Explore NGAT/GAT preparation
            </Link>
          </div>
        </section>
      </article>
    </main>
  );
}
