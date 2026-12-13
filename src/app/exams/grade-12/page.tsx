import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';
import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
const title = 'Grade 12 National Exam Questions and Answers – Model Tests';
const description = 'Grade 12 national exam preparation for Ethiopian high school students. Practice model exams with complete answers.';
const canonicalUrl = `${siteUrl}/exams/grade-12`;

export const metadata: Metadata = {
  title,
  description,
  alternates: {
    canonical: canonicalUrl,
  },
  openGraph: {
    title: `${title} | Ofijan`,
    description,
    url: canonicalUrl,
    siteName: 'Ofijan',
    images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: title }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: `${title} | Ofijan`,
    description,
    images: [`${siteUrl}/images/olml.png`],
  },
};

export default function ExamsGrade12Page() {
  const breadcrumbJsonLd = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Home", "item": siteUrl },
      { "@type": "ListItem", "position": 2, "name": "Exams", "item": `${siteUrl}/exams` },
      { "@type": "ListItem", "position": 3, "name": "Grade 12 Exam", "item": canonicalUrl }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <div className="sr-only">
        <h1>{title}</h1>
        <p>{description}</p>
        <p><a href="/exams">All Exams</a> | <a href="/exams/grade-12-natural">Natural Science</a> | <a href="/exams/grade-12-social">Social Science</a></p>
      </div>
      <Suspense fallback={<Loader />}>
        <CategoryExamsPage slug="grade-12" />
      </Suspense>
    </>
  );
}
