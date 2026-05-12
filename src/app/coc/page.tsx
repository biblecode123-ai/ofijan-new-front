import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'CoC Exams | Ofijan',
  description: 'Practice Certificate of Competency (CoC) exams on Ofijan.',
};

export default function CocPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="coc" />
    </Suspense>
  );
}
