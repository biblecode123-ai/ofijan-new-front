import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Exit Exams | Ofijan',
  description: 'Practice comprehensive exit exams for graduating students on Ofijan.',
};

export default function ExitExamsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="exit-exam" />
    </Suspense>
  );
}
