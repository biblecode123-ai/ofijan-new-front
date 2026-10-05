import { Suspense } from 'react';
import UniversityDetailPage from '@apps/universities/pages/UniversityDetailPage';
import StudentLayout from '@shared/components/StudentLayout';

export const metadata = {
  title: 'University | Ofijan',
  description: 'University details, reviews, and information.',
};

interface PageProps {
  params: Promise<{ slug: string }>;
}

export default async function UniversityDetailRoute({ params }: PageProps) {
  const { slug } = await params;

  return (
    <StudentLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
            <div className="h-64 bg-gray-200 animate-pulse" />
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="h-8 bg-gray-200 rounded w-1/3 animate-pulse" />
              <div className="h-4 bg-gray-200 rounded w-1/2 mt-4 animate-pulse" />
            </div>
          </div>
        }
      >
        <UniversityDetailPage universityId={slug} />
      </Suspense>
    </StudentLayout>
  );
}
