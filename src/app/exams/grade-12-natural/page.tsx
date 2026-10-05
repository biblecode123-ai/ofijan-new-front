import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Grade 12 Natural Sciences Exams | Ofijan',
  description: 'Practice Grade 12 Natural Sciences national exams on Ofijan. Prepare for your exit exam with targeted practice.',
  openGraph: {
    title: 'Grade 12 Natural Sciences Exams | Ofijan',
    description: 'Practice Grade 12 Natural Sciences national exams on Ofijan.',
  },
};

export default function ExamsGrade12NaturalPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="grade-12-natural" />
    </Suspense>
  );
}
