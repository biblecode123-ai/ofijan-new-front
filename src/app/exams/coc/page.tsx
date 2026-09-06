import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'COC Exams | Ofijan',
  description: 'Practice Center of Competency (COC) exams on Ofijan. Technical and vocational education preparation.',
  openGraph: {
    title: 'COC Exams | Ofijan',
    description: 'Practice Center of Competency (COC) exams on Ofijan.',
  },
};

export default function ExamsCocPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="coc" />
    </Suspense>
  );
}
