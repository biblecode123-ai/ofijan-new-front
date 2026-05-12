import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Grade 6 Exams | Ofijan',
  description: 'Practice Grade 6 national exams on Ofijan.',
};

export default function Grade6Page() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="grade-6" />
    </Suspense>
  );
}
