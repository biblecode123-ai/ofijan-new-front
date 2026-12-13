import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import BlueprintClient from './BlueprintClient';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  let deptName = `Department #${id}`;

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
      }
    }
  } catch {}

  const title = `${deptName} Exit Exam Blueprint and Core Competencies`;
  const description = `Official exit exam blueprint, breakdown of core competencies, modules and learning outcomes for ${deptName} in Ethiopia.`;
  const canonicalUrl = `${siteUrl}/blueprint/department/${id}`;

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
        "name": "Blueprint",
        "item": `${siteUrl}/blueprint`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": `${deptName} Blueprint`,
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
      if (dept?.name) {
        deptName = dept.name;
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
        "name": "Blueprint",
        "item": `${siteUrl}/blueprint`
      },
      {
        "@type": "ListItem",
        "position": 3,
        "name": `${deptName} Blueprint`,
        "item": `${siteUrl}/blueprint/department/${id}`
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
        <h1>{deptName} Exit Exam Blueprint and Core Competencies</h1>
        <p>Official exit exam blueprint, breakdown of core competencies, modules and learning outcomes for {deptName} in Ethiopia.</p>
        <p>
          <a href="/blueprint">All Blueprints</a> | <a href={`/exams/department/${id}`}>View {deptName} Exams</a>
        </p>
      </div>
      <BlueprintClient id={id} />
    </>
  );
}
