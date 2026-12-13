import { Suspense } from 'react';
import ExamsCategoriesPage from "@apps/exams/pages/ExamsCategoriesPage";
import type { Metadata } from 'next';

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

export const metadata: Metadata = {
  title: 'Ethiopian Exam Categories – Exit Exams, GAT, COC & National Exams',
  description: 'Browse all Ethiopian exam categories on Ofijan: university exit exams, NGAT/GAT, COC, Grade 12, Grade 8, Grade 6, job exams and freshman mock tests.',
  alternates: {
    canonical: `${siteUrl}/exams`,
  },
  openGraph: {
    title: 'Ethiopian Exam Categories – Exit Exams, GAT, COC & National Exams | Ofijan',
    description: 'Browse all Ethiopian exam categories on Ofijan: university exit exams, NGAT/GAT, COC, Grade 12, Grade 8, Grade 6, job exams and freshman mock tests.',
    url: `${siteUrl}/exams`,
    siteName: 'Ofijan',
    images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: 'Exam Categories' }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Ethiopian Exam Categories – Exit Exams, GAT, COC & National Exams | Ofijan',
    description: 'Browse all Ethiopian exam categories on Ofijan: university exit exams, NGAT/GAT, COC, Grade 12, Grade 8, Grade 6, job exams and freshman mock tests.',
    images: [`${siteUrl}/images/olml.png`],
  },
};

export default function Exams() {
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
        <h1>Ethiopian Exam Categories – Exit Exams, GAT, COC & National Exams</h1>
        <p>Browse all Ethiopian exam categories on Ofijan: university exit exams, NGAT/GAT, COC, Grade 12, Grade 8, Grade 6, job exams and freshman mock tests.</p>
        <nav>
          <a href="/exams/exit-exam">University Exit Exams</a>
          <a href="/exams/gat">NGAT / GAT Exams</a>
          <a href="/exams/grade-12">Grade 12 Exams</a>
          <a href="/exams/grade-8">Grade 8 Exams</a>
          <a href="/exams/grade-6">Grade 6 Exams</a>
          <a href="/exams/job-exam">Job Exams</a>
          <a href="/exams/freshman-exam">Freshman Exam</a>
        </nav>
      </div>
      <Suspense fallback={<div>Loading Exam Categories...</div>}>
        <ExamsCategoriesPage />
      </Suspense>
    </>
  );
}
