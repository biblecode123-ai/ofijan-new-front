import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Job Exams | Ofijan',
  description: 'Practice job entrance exams on Ofijan. Prepare for employment assessments and certifications.',
  openGraph: {
    title: 'Job Exams | Ofijan',
    description: 'Practice job entrance exams on Ofijan.',
  },
};

export default function ExamsJobExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="job-exam" />
    </Suspense>
  );
}
