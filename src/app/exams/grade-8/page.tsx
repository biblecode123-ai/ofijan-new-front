import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Grade 8 Exams | Ofijan',
  description: 'Practice Grade 8 national exams on Ofijan. Access comprehensive study materials and mock tests.',
  openGraph: {
    title: 'Grade 8 Exams | Ofijan',
    description: 'Practice Grade 8 national exams on Ofijan.',
  },
};

export default function ExamsGrade8Page() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="grade-8" />
    </Suspense>
  );
}
