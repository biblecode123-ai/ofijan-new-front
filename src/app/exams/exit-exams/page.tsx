import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Exit Exams | Ofijan',
  description: 'Practice university exit exams on Ofijan. Prepare for graduation with comprehensive exam practice.',
  openGraph: {
    title: 'Exit Exams | Ofijan',
    description: 'Practice university exit exams on Ofijan.',
  },
};

export default function ExamsExitExamsPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="exit-exam" />
    </Suspense>
  );
}
