import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Real Exam | Ofijan',
  description: 'Practice real exam questions and authentic assessments on Ofijan.',
};

export default function RealExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="real-exam" />
    </Suspense>
  );
}
