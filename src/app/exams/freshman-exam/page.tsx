import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Freshman Exams | Ofijan',
  description: 'Practice freshman course exams on Ofijan. Midterm and final exams for first-year university courses.',
  openGraph: {
    title: 'Freshman Exams | Ofijan',
    description: 'Practice freshman course exams on Ofijan.',
  },
};

export default function ExamsFreshmanExamPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="freshman-exam" />
    </Suspense>
  );
}
