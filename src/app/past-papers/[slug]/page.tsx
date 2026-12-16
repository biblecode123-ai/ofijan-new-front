import type { Metadata } from 'next';
import Image from 'next/image';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crown, FileText, Lock } from 'lucide-react';
import StructuredData, { getBreadcrumbSchema } from '@/components/SEO/StructuredData';
import {
  SITE_URL,
  departmentPath,
  fetchPastPaperSet,
  fetchPastPaperSets,
  type PastPaperQuestion,
} from '@apps/past-papers/api';
import PremiumQuestions from '@apps/past-papers/PremiumQuestions';

export const revalidate = 3600;

type Props = { params: Promise<{ slug: string }> };

function describe(set: { title: string; question_count: number; free_count: number; department_name: string | null; year_ec: number; year_gc: string | null }) {
  const dept = set.department_name ?? 'your department';
  return `${set.question_count} ${dept} exit exam mock questions from ${set.year_ec} E.C.${set.year_gc ? ` (${set.year_gc})` : ''}, as set in the Ministry of Education online exam. Read ${set.free_count} questions free; unlock all with Ofijan Premium.`;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const set = await fetchPastPaperSet(slug);
  if (!set) return { title: 'Past paper not found | Ofijan', robots: { index: false } };
  const url = `${SITE_URL}/past-papers/${set.slug}`;
  const description = describe(set);
  const firstImage = set.questions.find((q) => q.is_free && q.images.length)?.images[0]?.url;
  return {
    title: `${set.title} | Ofijan`,
    description,
    keywords: [
      `${set.department_name} exit exam`,
      `${set.department_name} exit exam questions`,
      `${set.department_name} mock exam ${set.year_ec}`,
      `Ethiopian exit exam ${set.year_ec} E.C.`,
      'exit exam past papers Ethiopia',
      'MoE exit exam mock',
    ],
    alternates: { canonical: url },
    openGraph: {
      title: set.title,
      description,
      url,
      siteName: 'Ofijan',
      type: 'article',
      images: firstImage ? [{ url: firstImage, alt: `${set.title} — question 1` }] : [{ url: `${SITE_URL}/images/olml.png` }],
    },
    twitter: { card: 'summary_large_image', title: set.title, description },
  };
}

function altText(deptName: string | null, year: number, q: PastPaperQuestion) {
  const stem = (q.text ?? '').replace(/\s+/g, ' ').slice(0, 110);
  return `${deptName ?? ''} exit exam ${year} E.C. question ${q.number}${stem ? `: ${stem}` : ''}`.trim();
}

export default async function PastPaperSetPage({ params }: Props) {
  const { slug } = await params;
  const set = await fetchPastPaperSet(slug);
  if (!set) notFound();

  const url = `${SITE_URL}/past-papers/${set.slug}`;
  const free = set.questions.filter((q) => q.is_free);
  const premium = set.questions.filter((q) => !q.is_free);
  const related = ((await fetchPastPaperSets(set.department_id)) ?? []).filter((s) => s.slug !== set.slug);
  const deptHref = departmentPath({ department_id: set.department_id, department_name: set.department_name });

  // Quiz + paywall markup: Google sees the free questions as content and the
  // locked block as paywalled (not cloaking); AI assistants get clean Q/A text.
  const quizSchema = {
    '@context': 'https://schema.org',
    '@type': 'Quiz',
    name: set.title,
    description: describe(set),
    url,
    inLanguage: 'en',
    educationalLevel: 'Undergraduate',
    learningResourceType: 'Exit exam practice questions',
    about: { '@type': 'Thing', name: `${set.department_name} — Ethiopian national exit exam` },
    provider: { '@type': 'EducationalOrganization', name: 'Ofijan', url: SITE_URL },
    dateModified: set.updated_at ?? undefined,
    numberOfQuestions: set.question_count,
    isAccessibleForFree: false,
    hasPart: [
      ...free
        .filter((q) => q.text)
        .map((q) => ({
          '@type': 'Question',
          position: q.number,
          name: q.text,
          eduQuestionType: 'Multiple choice',
          suggestedAnswer: (q.options ?? []).map((o) => ({ '@type': 'Answer', text: `${o.label}. ${o.text}` })),
          image: q.images[0]?.url,
        })),
      { '@type': 'WebPageElement', isAccessibleForFree: false, cssSelector: '.premium-locked' },
    ],
  };

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <StructuredData data={quizSchema} />
      <StructuredData
        data={getBreadcrumbSchema([
          { name: 'Home', item: SITE_URL },
          { name: 'Exit exam past papers', item: `${SITE_URL}/past-papers` },
          { name: set.department_name ?? 'Department', item: `${SITE_URL}${deptHref}` },
          { name: set.title, item: url },
        ])}
      />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-gray-500">
        <Link href="/past-papers" className="hover:underline">Past papers</Link>
        <span className="mx-1.5">/</span>
        <Link href={deptHref} className="hover:underline">{set.department_name}</Link>
      </nav>

      <h1 className="text-2xl font-bold leading-tight text-gray-900 sm:text-3xl">{set.title}</h1>
      <p className="mt-3 text-gray-600">
        {set.question_count} multiple-choice questions from the {set.department_name} exit exam mock of{' '}
        {set.year_ec} E.C.{set.year_gc ? ` (${set.year_gc} G.C.)` : ''}, captured from the Ministry of Education&apos;s
        online exam system. The first {set.free_count} questions are free to read below. The other{' '}
        {set.premium_count} are part of Ofijan Premium for {set.department_name}.
      </p>

      <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-200">
          <dt className="text-xs text-gray-500">Total questions</dt>
          <dd className="text-xl font-bold text-gray-900">{set.question_count}</dd>
        </div>
        <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200">
          <dt className="text-xs text-emerald-700">Free</dt>
          <dd className="text-xl font-bold text-emerald-700">{set.free_count}</dd>
        </div>
        <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-300">
          <dt className="inline-flex items-center gap-1 text-xs text-amber-700"><Crown className="h-3.5 w-3.5" /> Premium</dt>
          <dd className="text-xl font-bold text-amber-700">{set.premium_count}</dd>
        </div>
      </dl>

      <section aria-labelledby="free-questions" className="mt-10">
        <h2 id="free-questions" className="mb-4 flex items-center gap-2 text-lg font-semibold text-gray-900">
          <FileText className="h-5 w-5 text-emerald-600" /> Free questions 1–{free.length}
        </h2>
        <ol className="space-y-6">
          {free.map((q, i) => (
            <li key={q.number} id={`q${q.number}`} className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200">
              <h3 className="text-sm font-semibold text-gray-500">Question {q.number}</h3>
              {q.text && <p className="mt-1 font-medium text-gray-900">{q.text}</p>}
              {q.options && q.options.length > 0 && (
                <ol className="mt-3 space-y-1.5 text-gray-700">
                  {q.options.map((o) => (
                    <li key={o.label} className="flex gap-2">
                      <span className="font-semibold">{o.label}.</span>
                      <span>{o.text}</span>
                    </li>
                  ))}
                </ol>
              )}
              {q.images.map((img, k) => (
                <details key={img.url} className="mt-3" open={!q.text}>
                  <summary className="cursor-pointer text-sm text-primary">View original screenshot{q.images.length > 1 ? ` (${k + 1}/${q.images.length})` : ''}</summary>
                  <Image
                    src={img.url}
                    alt={altText(set.department_name, set.year_ec, q)}
                    width={img.width ?? 900}
                    height={img.height ?? 240}
                    sizes="(max-width: 768px) 100vw, 720px"
                    loading={i < 2 ? 'eager' : 'lazy'}
                    className="mt-2 h-auto w-full rounded-lg ring-1 ring-gray-200"
                  />
                </details>
              ))}
            </li>
          ))}
        </ol>
      </section>

      <section aria-labelledby="premium-questions" className="premium-locked mt-12">
        <h2 id="premium-questions" className="mb-2 flex items-center gap-2 text-lg font-semibold text-gray-900">
          <Lock className="h-5 w-5 text-amber-600" /> Premium questions {free.length + 1}–{set.question_count}
        </h2>
        <PremiumQuestions
          slug={set.slug}
          departmentId={set.department_id}
          departmentName={set.department_name}
          numbers={premium.map((q) => q.number)}
        />
      </section>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-3 text-lg font-semibold text-gray-900">More {set.department_name} past papers</h2>
          <ul className="space-y-2">
            {related.map((r) => (
              <li key={r.slug}>
                <Link href={`/past-papers/${r.slug}`} className="text-primary hover:underline">{r.title}</Link>
                <span className="ml-2 text-sm text-gray-500">{r.question_count} questions</span>
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  );
}
