import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Quiz Exams | Ofijan',
  description: 'Practice quiz exams and test your knowledge on Ofijan.',
};

export default function QuizPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="quiz" />
    </Suspense>
  );
}
