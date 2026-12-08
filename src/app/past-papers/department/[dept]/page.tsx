import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, permanentRedirect } from 'next/navigation';
import { Crown } from 'lucide-react';
import StructuredData, { getBreadcrumbSchema } from '@/components/SEO/StructuredData';
import { SITE_URL, departmentPath, fetchPastPaperDepartments, fetchPastPaperSets } from '@apps/past-papers/api';

export const revalidate = 3600;

type Props = { params: Promise<{ dept: string }> };

async function load(param: string) {
  const id = parseInt(param, 10);
  if (!id) return null;
  const dept = ((await fetchPastPaperDepartments()) ?? []).find((d) => d.department_id === id);
  if (!dept) return null;
  const sets = (await fetchPastPaperSets(id)) ?? [];
  return { dept, sets };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { dept: param } = await params;
  const data = await load(param);
  if (!data) return { title: 'Not found | Ofijan', robots: { index: false } };
  const { dept } = data;
  const title = `${dept.department_name} Exit Exam Questions & Past Papers (${dept.years_ec[0]}–${dept.years_ec[1]} E.C.) | Ofijan`;
  const description = `${dept.questions} ${dept.department_name} exit exam mock questions from the Ministry of Education online exam, ${dept.years_ec[0]}–${dept.years_ec[1]} E.C. ${dept.free_questions} free sample questions; all ${dept.questions} with Ofijan Premium.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}${departmentPath(dept)}` },
    openGraph: { title, description, url: `${SITE_URL}${departmentPath(dept)}`, siteName: 'Ofijan', type: 'website' },
  };
}

export default async function DepartmentPastPapers({ params }: Props) {
  const { dept: param } = await params;
  const data = await load(param);
  if (!data) notFound();
  const { dept, sets } = data;
  const canonical = departmentPath(dept);
  if (`/past-papers/department/${param}` !== canonical) permanentRedirect(canonical);

  return (
    <main className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <StructuredData data={getBreadcrumbSchema([
        { name: 'Home', item: SITE_URL },
        { name: 'Exit exam past papers', item: `${SITE_URL}/past-papers` },
        { name: dept.department_name, item: `${SITE_URL}${canonical}` },
      ])} />
      <StructuredData data={{
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: `${dept.department_name} exit exam past papers`,
        itemListElement: sets.map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.title, url: `${SITE_URL}/past-papers/${s.slug}` })),
      }} />

      <nav aria-label="Breadcrumb" className="mb-4 text-sm text-gray-500">
        <Link href="/past-papers" className="hover:underline">Past papers</Link>
      </nav>
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">{dept.department_name} exit exam questions and past papers</h1>
      <p className="mt-3 text-gray-600">
        {dept.questions} questions in {dept.sets} mock exit {dept.sets === 1 ? 'exam' : 'exams'} for {dept.department_name},
        captured from the Ministry of Education&apos;s online exam ({dept.years_ec[0]}–{dept.years_ec[1]} E.C.).
      </p>

      <dl className="mt-5 grid grid-cols-3 gap-3 text-center">
        <div className="rounded-xl bg-gray-50 p-3 ring-1 ring-gray-200"><dt className="text-xs text-gray-500">Total questions</dt><dd className="text-xl font-bold">{dept.questions}</dd></div>
        <div className="rounded-xl bg-emerald-50 p-3 ring-1 ring-emerald-200"><dt className="text-xs text-emerald-700">Free</dt><dd className="text-xl font-bold text-emerald-700">{dept.free_questions}</dd></div>
        <div className="rounded-xl bg-amber-50 p-3 ring-1 ring-amber-300"><dt className="inline-flex items-center gap-1 text-xs text-amber-700"><Crown className="h-3.5 w-3.5" />Premium</dt><dd className="text-xl font-bold text-amber-700">{dept.premium_questions}</dd></div>
      </dl>

      <ul className="mt-8 space-y-3">
        {sets.map((s) => (
          <li key={s.slug}>
            <Link href={`/past-papers/${s.slug}`} className="block rounded-2xl bg-white p-4 shadow-sm ring-1 ring-gray-200 hover:ring-primary">
              <h2 className="font-semibold text-gray-900">{s.title}</h2>
              <p className="mt-1 text-sm text-gray-600">
                {s.question_count} questions · <span className="text-emerald-700">{s.free_count} free</span> ·{' '}
                <span className="text-amber-700">{s.premium_count} Premium</span>
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}
