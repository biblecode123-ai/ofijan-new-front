import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import DepartmentExamsPage from "@apps/exams/pages/DepartmentExamsPage";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  let deptName = `Department #${id}`;
  let abbreviation = '';

  try {
    const res = await fetch(`${BACKEND_URL}/api/dept-list`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const arr = Array.isArray(json) ? json : (json?.data || []);
      const dept = arr.find((d: any) => String(d.id) === String(id));
      if (dept?.name) {
        deptName = dept.name;
        abbreviation = dept.abbreviation ? ` (${dept.abbreviation})` : '';
      }
    }
  } catch {}

  const title = `${deptName}${abbreviation} Exit Exam Questions and Answers – Mock Tests 2018 E.C.`;
  const description = `Practice ${deptName} exit exam questions with answers, timed mock exams and the official blueprint. Free to start on Ofijan.`;
  const canonicalUrl = `${siteUrl}/exams/department/${id}`;

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": siteUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Exams",
        "item": `${siteUrl}/exams`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Exit Exam",
        "item": `${siteUrl}/exams/exit-exam`
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": deptName,
        "item": canonicalUrl
      }
    ]
  };

  return {
    title,
    description,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      siteName: 'Ofijan',
      images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [`${siteUrl}/images/olml.png`],
    },
    other: {
      'script:ld+json': JSON.stringify(breadcrumbJsonLd),
    }
  };
}

export default async function Page({ params }: PageProps) {
  const { id } = await params;
  let deptName = `Department #${id}`;
  let exams: any[] = [];
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

  try {
    const res = await fetch(`${BACKEND_URL}/api/dept-list`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const arr = Array.isArray(json) ? json : (json?.data || []);
      const dept = arr.find((d: any) => String(d.id) === String(id));
      if (dept) {
        deptName = dept.name || deptName;
        exams = dept.exams || [];
      }
    }
  } catch {}

  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      {
        "@type": "ListItem",
        "position": 1,
        "name": "Home",
        "item": siteUrl
      },
      {
        "@type": "ListItem",
        "position": 2,
        "name": "Exams",
        "item": `${siteUrl}/exams`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": "Exit Exam",
        "item": `${siteUrl}/exams/exit-exam`
      },
      {
        "@type": "ListItem",
        "position": 4,
        "name": deptName,
        "item": `${siteUrl}/exams/department/${id}`
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="sr-only">
        <h1>{deptName} Exit Exam Questions and Answers</h1>
        <p>Practice {deptName} exit exam questions with answers, timed mock exams and the official blueprint. Free to start on Ofijan.</p>
        <nav aria-label="Department Exams">
          <ul>
            {exams.map((exam: any) => (
              <li key={exam.id}>
                <a href={`/exam/${exam.id}`}>{exam.exam_title || exam.name || `Exam ${exam.id}`}</a>
              </li>
            ))}
          </ul>
        </nav>
        <p>
          <a href="/exams/exit-exam">Back to Exit Exams Hub</a> | <a href={`/blueprint/department/${id}`}>View {deptName} Blueprint</a>
        </p>
      </div>
      <DepartmentExamsPage id={id} />
    </>
  );
}
