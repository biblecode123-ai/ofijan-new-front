import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import { ExamContent } from './ExamClient';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';
  
  let examTitle = `Exam #${id}`;
  let examDesc = `Practice and test your knowledge with exam #${id} on Ofijan Ethiopia.`;
  let deptName = '';

  try {
    const res = await fetch(`${BACKEND_URL}/api/v1/exams/${id}`, {
      headers: { 'Content-Type': 'application/json' },
      next: { revalidate: 3600 },
    });
    if (res.ok) {
      const json = await res.json();
      const exam = json.data || json.exam || json;
      if (exam?.exam_title) {
        examTitle = exam.exam_title;
        deptName = exam.department?.name ? ` - ${exam.department.name}` : '';
        examDesc = `Practice ${exam.exam_title}${deptName} on Ofijan. Timed test and study modes with comprehensive explanations.`;
      }
    }
  } catch {
    // Fall back to clean default
  }

  const title = `${examTitle}${deptName}`;

  return {
    title,
    description: examDesc,
    alternates: {
      canonical: `${siteUrl}/exam/${id}`,
    },
    openGraph: {
      title: `${title} | Ofijan`,
      description: examDesc,
      url: `${siteUrl}/exam/${id}`,
      siteName: 'Ofijan',
      images: [{ url: `${siteUrl}/images/olml.png`, width: 1200, height: 630, alt: title }],
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: `${title} | Ofijan`,
      description: examDesc,
      images: [`${siteUrl}/images/olml.png`],
    },
  };
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="p-8 text-center text-gray-500">Loading Exam...</div>}>
      <ExamContent id={id} />
    </Suspense>
  );
}
