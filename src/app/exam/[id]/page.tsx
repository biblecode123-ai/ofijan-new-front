import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamContent } from './ExamClient';
import ExamSummary from './ExamSummary';
import ExamSampleQuestions from './ExamSampleQuestions';
import Loader from '@shared/components/Loader';
import { buildPageMetadata } from '@shared/lib/seo';
import { examSeoTitle } from '@shared/lib/examSeoTitle';
import { findById } from '@shared/lib/exitExamDepartments';
import { getExamSampleServer, getExitExamIndex, getPublicExamServer } from '@shared/lib/exitExamServer';
import { isFocusExamCategory } from '@shared/lib/seoExamVisibility';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
  // These lookups are independent. Run them together instead of making
  // metadata wait through three sequential backend round trips.
  const [found, exitDepartments, sample] = await Promise.all([
    getPublicExamServer(id),
    getExitExamIndex(),
    getExamSampleServer(id),
  ]);
  if (found.status === 'missing') notFound();

  if (found.status !== 'ok') {
    // The backend is down, which says nothing about this exam. "noindex" here
    // would drop good pages from Google during a short outage, so the page
    // keeps its address and only its details are missing.
    return buildPageMetadata({
      title: 'Practice Exam',
      description: 'Practise this exam on Ofijan in study mode or as a timed test. Its details could not be loaded just now.',
      path: `/exam/${id}`,
    });
  }

  const { exam } = found;
  const belongsToExitExam = exam.departmentId
    ? exitDepartments.some((department) => department.id === exam.departmentId)
    : false;
  const hasExplicitCategory = Boolean(exam.categoryId && exam.categoryId !== "0");
  const isInFocus = hasExplicitCategory
    ? isFocusExamCategory(exam.categoryId)
    : belongsToExitExam;
  const dept = exam.departmentName ? ` - ${exam.departmentName}` : '';
  const count = exam.questions ? `${exam.questions} questions, ` : '';
  // A page with no question content (premium or locked exams) is thin, so it
  // stays out of the index; links on it are still followed. Only a definite
  // "no sample" counts: an outage or an older backend leaves pages indexable.
  const generatedDescription =
    sample.status === 'ok'
      ? `${exam.title}: ${sample.sample.questions.length} sample questions, with the full question set available in study mode or as a timed test.`
      : `Practice ${exam.title}${dept} on Ofijan: ${count}study mode with feedback after submission and a timed test with a score.`;
  const description = exam.seoDescription || generatedDescription;
  // The exam's own name, plus the year and department when they fit. An
  // explicit CMS SEO title takes precedence.
  const title = examSeoTitle({
    title: exam.seoTitle || exam.title,
    departmentName: exam.departmentName,
    courseName: exam.courseName,
    year: exam.year,
    hasAnswers: false,
  });
  return buildPageMetadata({
    title,
    description,
    path: `/exam/${id}`,
    noIndex: !isInFocus || sample.status === 'none',
  });
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  // Start the independent server lookups together to avoid a request waterfall.
  const [found, index, sample] = await Promise.all([
    getPublicExamServer(id),
    getExitExamIndex(),
    getExamSampleServer(id),
  ]);
  // Only a definite 404 from the backend; an outage still renders the player.
  if (found.status === 'missing') notFound();

  let summary: React.ReactNode = null;
  let placeholder: React.ReactNode = null;
  let samples: React.ReactNode = null;
  if (found.status === 'ok') {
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
