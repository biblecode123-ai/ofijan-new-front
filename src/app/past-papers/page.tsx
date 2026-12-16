import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Crown } from 'lucide-react';
import StructuredData, { getBreadcrumbSchema } from '@/components/SEO/StructuredData';
import { SITE_URL, departmentPath, fetchPastPaperDepartments } from '@apps/past-papers/api';

export const revalidate = 3600;

/**
 * The page is hidden (404, not indexed) until the backend serves past papers,
 * so it never shows "0 questions for 0 departments". It comes back by itself
 * within the hour once the past-papers API returns departments.
 */
function hasPastPapers(depts: { questions: number }[]): boolean {
  return depts.some((d) => d.questions > 0);
}

export async function generateMetadata(): Promise<Metadata> {
  const depts = (await fetchPastPaperDepartments()) ?? [];
  if (!hasPastPapers(depts)) return { title: 'Past papers', robots: { index: false, follow: true } };
  const total = depts.reduce((s, d) => s + d.questions, 0);
  const description = `${total ? total.toLocaleString('en-US') + ' ' : ''}Ethiopian exit exam mock questions for ${depts.length || 'every'} departments (2016–2018 E.C.), from the Ministry of Education online exam. Free sample questions for every paper.`;
  return {
    title: 'Ethiopian Exit Exam Past Papers & Mock Questions by Department | Ofijan',
    description,
    alternates: { canonical: `${SITE_URL}/past-papers` },
    openGraph: { title: 'Exit Exam Past Papers by Department', description, url: `${SITE_URL}/past-papers`, siteName: 'Ofijan', type: 'website' },
  };
}

export default async function PastPapersIndex() {
  const depts = (await fetchPastPaperDepartments()) ?? [];
  if (!hasPastPapers(depts)) notFound();
  const total = depts.reduce((s, d) => s + d.questions, 0);
  const free = depts.reduce((s, d) => s + d.free_questions, 0);

  return (
    <main className="mx-auto max-w-4xl px-4 py-8 sm:py-12">
      <StructuredData
        data={{
          '@context': 'https://schema.org',
          '@type': 'CollectionPage',
          name: 'Ethiopian exit exam past papers by department',
          url: `${SITE_URL}/past-papers`,
          mainEntity: {
            '@type': 'ItemList',
            numberOfItems: depts.length,
            itemListElement: depts.map((d, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: `${d.department_name} exit exam past papers`,
              url: `${SITE_URL}${departmentPath(d)}`,
            })),
          },
        }}
      />
      <StructuredData data={getBreadcrumbSchema([
        { name: 'Home', item: SITE_URL },
        { name: 'Exit exam past papers', item: `${SITE_URL}/past-papers` },
      ])} />

      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Ethiopian exit exam past papers by department</h1>
      <p className="mt-3 text-gray-600">
        {total.toLocaleString('en-US')} mock exit exam questions for {depts.length} departments, taken from the Ministry of
        Education&apos;s online exam system (2016–2018 E.C.). Every paper has {free ? 'free sample questions' : 'sample questions'} you can read
        without an account; Ofijan Premium unlocks the rest for your department.
      </p>

      <ul className="mt-8 grid gap-3 sm:grid-cols-2">
        {depts.map((d) => (
          <li key={d.department_id}>
            <Link href={departmentPath(d)} className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 transition hover:ring-primary">
              <h2 className="font-semibold text-gray-900">{d.department_name}</h2>
              <p className="mt-1 text-sm text-gray-600">
                {d.sets} {d.sets === 1 ? 'paper' : 'papers'} · {d.questions} questions ·{' '}
                <span className="text-emerald-700">{d.free_questions} free</span> ·{' '}
                <span className="inline-flex items-center gap-0.5 text-amber-700"><Crown className="h-3 w-3" />{d.premium_questions} Premium</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
