import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { BACKEND_URL } from '@shared/lib/config';
import { ExamContent } from './ExamClient';
import Loader from '@shared/components/Loader';
import { buildPageMetadata } from '@shared/lib/seo';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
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

  return buildPageMetadata({
    title: `${examTitle}${deptName}`,
    description: examDesc,
    path: `/exam/${id}`,
  });
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  return (
    <Suspense fallback={<Loader />}>
      <ExamContent id={id} />
    </Suspense>
  );
}
