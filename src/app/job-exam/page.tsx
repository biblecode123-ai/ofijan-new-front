import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Job Exam | Ofijan',
  description: 'Practice job recruitment exams and employment tests on Ofijan.',
};

export default function JobExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="job-exam" />
    </Suspense>
  );
}
