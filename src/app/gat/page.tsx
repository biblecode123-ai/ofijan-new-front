import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'GAT Exams | Ofijan',
  description: 'Practice Graduate Admission Test (GAT) on Ofijan.',
};

export default function GATPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="gat" />
    </Suspense>
  );
}
