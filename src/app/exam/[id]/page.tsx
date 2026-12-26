import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamContent } from './ExamClient';
import ExamSummary from './ExamSummary';
import ExamSampleQuestions from './ExamSampleQuestions';
import Loader from '@shared/components/Loader';
import { buildPageMetadata } from '@shared/lib/seo';
import { findById } from '@shared/lib/exitExamDepartments';
import { getExamSampleServer, getExitExamIndex, getPublicExamServer } from '@shared/lib/exitExamServer';
import { isFocusExamCategory } from '@shared/lib/seoExamVisibility';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
  const found = await getPublicExamServer(id);
  if (found.status === 'missing') notFound();

  if (found.status !== 'ok') {
    return buildPageMetadata({
      title: 'Exam temporarily unavailable',
      description: 'This exam could not be verified right now. Please return to the relevant Exit Exam or NGAT preparation page.',
      path: `/exam/${id}`,
      noIndex: true,
    });
  }

  const { exam } = found;
  const exitDepartments = await getExitExamIndex();
  const belongsToExitExam = exam.departmentId
    ? exitDepartments.some((department) => department.id === exam.departmentId)
    : false;
  const isInFocus = exam.categoryId != null
    ? isFocusExamCategory(exam.categoryId)
    : belongsToExitExam;
  const dept = exam.departmentName ? ` - ${exam.departmentName}` : '';
  const count = exam.questions ? `${exam.questions} questions, ` : '';
  // A page with no question content (premium or locked exams) is thin, so it
  // stays out of the index; links on it are still followed. Only a definite
  // "no sample" counts: an outage or an older backend leaves pages indexable.
  const sample = await getExamSampleServer(id);
  const generatedDescription =
    sample.status === 'ok'
      ? `${exam.title}: ${sample.sample.questions.length} sample questions with answers and explanations, then all ${sample.sample.totalQuestions} as a timed test or in study mode.`
      : `Practice ${exam.title}${dept} on Ofijan: ${count}timed test and study modes with answers and explanations.`;
  const description = exam.seoDescription || generatedDescription;
  // Preserve the official title; append only verified course/year context.
  // Explicit CMS SEO overrides always take precedence.
  const titleHasDept =
    !!exam.departmentName && exam.title.toLowerCase().includes(exam.departmentName.toLowerCase());
  const baseTitle = titleHasDept ? exam.title.replace(/\\s*-\\s*$/, '') : `${exam.title}${dept}`;
  const titleHasCourse = !!exam.courseName && baseTitle.toLowerCase().includes(exam.courseName.toLowerCase());
  const titleHasYear = !!exam.year && baseTitle.toLowerCase().includes(exam.year.toLowerCase());
  const contextualTitle = [
    baseTitle,
    exam.courseName && !titleHasCourse ? exam.courseName : '',
    exam.year && !titleHasYear ? exam.year : '',
  ].filter(Boolean).join(' – ');
  const answerTitle =
    sample.status === 'ok' && !/answer/i.test(contextualTitle) && contextualTitle.length <= 48
      ? `${contextualTitle} with Answers`
      : contextualTitle;
  const title = exam.seoTitle || answerTitle;
  return buildPageMetadata({
    title,
    description,
    path: `/exam/${id}`,
    noIndex: !isInFocus || sample.status === 'none',
  });
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  const found = await getPublicExamServer(id);
  // Only a definite 404 from the backend; an outage still renders the player.
  if (found.status === 'missing') notFound();

  let summary: React.ReactNode = null;
  let placeholder: React.ReactNode = null;
  let samples: React.ReactNode = null;
  if (found.status === 'ok') {
    const [index, sample] = await Promise.all([getExitExamIndex(), getExamSampleServer(id)]);
    const department = found.exam.departmentId ? findById(index, found.exam.departmentId) : undefined;
    summary = <ExamSummary exam={found.exam} department={department} />;
    // The placeholder and the streamed player are both in the server HTML;
    // only the player's summary carries the h1.
    placeholder = <ExamSummary exam={found.exam} department={department} headingAs="p" />;
    if (sample.status === 'ok') {
      // Outside the player, so it stays on the page after the player loads.
      samples = (
        <ExamSampleQuestions
          exam={found.exam}
          sample={sample.sample}
          departmentName={department?.name ?? found.exam.departmentName}
        />
      );
    }
  }

  return (
    <>
      <Suspense fallback={placeholder ?? <Loader />}>
        <ExamContent id={id} summary={summary} />
      </Suspense>
      {samples}
    </>
  );
}
