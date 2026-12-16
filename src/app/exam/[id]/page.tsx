import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamContent } from './ExamClient';
import ExamSummary from './ExamSummary';
import Loader from '@shared/components/Loader';
import { buildPageMetadata } from '@shared/lib/seo';
import { findById } from '@shared/lib/exitExamDepartments';
import { getExitExamIndex, getPublicExamServer } from '@shared/lib/exitExamServer';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
  const found = await getPublicExamServer(id);
  if (found.status === 'missing') notFound();

  if (found.status !== 'ok') {
    return buildPageMetadata({
      title: `Exam #${id}`,
      description: `Practice and test your knowledge with exam #${id} on Ofijan Ethiopia.`,
      path: `/exam/${id}`,
    });
  }

  const { exam } = found;
  const dept = exam.departmentName ? ` - ${exam.departmentName}` : '';
  const count = exam.questions ? `${exam.questions} questions, ` : '';
  return buildPageMetadata({
    title: `${exam.title}${dept}`,
    description: `Practice ${exam.title}${dept} on Ofijan: ${count}timed test and study modes with answers and explanations.`,
    path: `/exam/${id}`,
  });
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  const found = await getPublicExamServer(id);
  // Only a definite 404 from the backend; an outage still renders the player.
  if (found.status === 'missing') notFound();

  let summary: React.ReactNode = null;
  if (found.status === 'ok') {
    const index = await getExitExamIndex();
    const department = found.exam.departmentId ? findById(index, found.exam.departmentId) : undefined;
    summary = <ExamSummary exam={found.exam} department={department} />;
  }

  return (
    <Suspense fallback={summary ?? <Loader />}>
      <ExamContent id={id} summary={summary} />
    </Suspense>
  );
}
