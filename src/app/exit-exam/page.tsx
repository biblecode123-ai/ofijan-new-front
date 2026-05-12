import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Exit Exam | Ofijan',
  description: 'Practice exit exams and final assessments on Ofijan.',
};

export default function ExitExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="exit-exam" />
    </Suspense>
  );
}
