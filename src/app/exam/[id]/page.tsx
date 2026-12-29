import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ExamContent } from './ExamClient';
import ExamSummary from './ExamSummary';
import ExamSampleQuestions from './ExamSampleQuestions';
import Loader from '@shared/components/Loader';
import { buildPageMetadata } from '@shared/lib/seo';
import { examSeoTitle } from '@shared/lib/examSeoTitle';
import { getExamSampleServer, getExitExamIndex, getPublicExamServer, type PublicExamSummary } from '@shared/lib/exitExamServer';
import { isFocusExamCategory } from '@shared/lib/seoExamVisibility';

interface ExamPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ExamPageProps): Promise<Metadata> {
  const { id } = await params;
  // These lookups are independent. Run them together instead of making
  // metadata wait through three sequential backend round trips.
  const found = await getPublicExamServer(id);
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
  const hasExplicitCategory = Boolean(exam.categoryId && exam.categoryId !== "0");
  // Most exam records include their category. Only consult the department
  // directory for legacy records that omit it; the directory is not needed
  // to render the exam itself.
  const isInFocus = hasExplicitCategory
    ? isFocusExamCategory(exam.categoryId)
    : exam.departmentId
      ? (await getExitExamIndex()).some((department) => department.id === exam.departmentId)
      : false;
  const dept = exam.departmentName ? ` - ${exam.departmentName}` : '';
  const count = exam.questions ? `${exam.questions} questions, ` : '';
  // A page with no question content (premium or locked exams) is thin, so it
  // stays out of the index; links on it are still followed. Only a definite
  // "no sample" counts: an outage or an older backend leaves pages indexable.
  const generatedDescription =
    `Practice ${exam.title}${dept} on Ofijan: ${count}study mode with feedback after submission and a timed test with a score.`;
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
    // Do not block metadata generation on the optional sample endpoint. Exams
    // that are premium, password-locked, or have no known question count stay
    // out of the index; public focus-category exams remain discoverable.
    noIndex: !isInFocus || exam.isPremium || exam.hasPassword === true || !exam.questions,
  });
}

export default async function PublicExamPage({ params }: ExamPageProps) {
  const { id } = await params;
  // Only the exam summary is required for the first response. The directory
  // is used only for an optional breadcrumb, and sample questions are
  // supporting content; neither should delay the exam page's first screen.
  const found = await getPublicExamServer(id);
  // Only a definite 404 from the backend; an outage still renders the player.
  if (found.status === 'missing') notFound();

  let summary: React.ReactNode = null;
  let placeholder: React.ReactNode = null;
  let samples: React.ReactNode = null;
  if (found.status === 'ok') {
    summary = <ExamSummary exam={found.exam} />;
    // The placeholder and the streamed player are both in the server HTML;
    // only the player's summary carries the h1.
    placeholder = <ExamSummary exam={found.exam} headingAs="p" />;
    samples = (
      <Suspense fallback={null}>
        <ExamSampleSection exam={found.exam} />
      </Suspense>
    );
  }

  return (
    <>
      <Suspense fallback={placeholder ?? <Loader />}>
        <ExamContent id={id} summary={summary} initialExam={found.status === 'ok' ? found.exam : undefined} />
      </Suspense>
      {samples}
    </>
  );
}

async function ExamSampleSection({ exam }: { exam: PublicExamSummary }) {
  const sample = await getExamSampleServer(exam.id);
  if (sample.status !== "ok") return null;
  return (
    <ExamSampleQuestions
      exam={exam}
      sample={sample.sample}
      departmentName={exam.departmentName}
    />
  );
}
