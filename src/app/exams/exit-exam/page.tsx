import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'University Exit Exams | Ofijan',
  description: 'Practice university exit exams on Ofijan. Prepare for graduation with comprehensive exam practice.',
  openGraph: {
    title: 'University Exit Exams | Ofijan',
    description: 'Practice university exit exams on Ofijan.',
  },
};

export default function ExamsExitExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="exit-exam" />
    </Suspense>
  );
}
