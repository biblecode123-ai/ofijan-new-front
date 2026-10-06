import { Suspense } from 'react';
import CategoryExamsPage from '@apps/exams/pages/CategoryExamsPage';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'GAT Exams | Ofijan',
  description: 'Practice Graduate Aptitude Test (GAT) exams on Ofijan. Prepare for postgraduate entrance assessments.',
  openGraph: {
    title: 'GAT Exams | Ofijan',
    description: 'Practice Graduate Aptitude Test (GAT) exams on Ofijan.',
  },
};

export default function ExamsGatPage() {
  return (
    <Suspense fallback={<Loader />}>
      <CategoryExamsPage slug="gat" />
    </Suspense>
  );
}
