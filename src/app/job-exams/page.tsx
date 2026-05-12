import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Job Exams | Ofijan',
  description: 'Practice job and employment exams on Ofijan.',
};

export default function JobExamsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="job-exam" />
    </Suspense>
  );
}
