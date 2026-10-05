import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Grade 12 Exams | Ofijan',
  description: 'Practice Grade 12 national exams on Ofijan. Prepare for your exit exam with comprehensive practice materials.',
  openGraph: {
    title: 'Grade 12 Exams | Ofijan',
    description: 'Practice Grade 12 national exams on Ofijan.',
  },
};

export default function ExamsGrade12Page() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="grade-12" />
    </Suspense>
  );
}
