import type { Metadata } from 'next';
import { noIndexMetadata } from '@shared/lib/seo';
import { Suspense } from 'react';
import ScholarshipPreferences from '@apps/scholarships/pages/ScholarshipPreferences';
import Loader from '@shared/components/Loader';
import StudentLayout from '@shared/components/StudentLayout';

export const metadata: Metadata = noIndexMetadata(
  'Scholarship Preferences',
  'Manage your scholarship preferences and get personalized recommendations.',
);

export default function ScholarshipPreferencesPage() {
  return (
    <StudentLayout>
      <Suspense fallback={<Loader />}>
        <ScholarshipPreferences />
      </Suspense>
    </StudentLayout>
  );
}
