import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'COC Exams | Ofijan',
  description: 'Practice COC certification exams on Ofijan.',
};

export default function COCPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="coc" />
    </Suspense>
  );
}
