import { Suspense } from 'react';
import ScholarshipPreferences from '@apps/scholarships/pages/ScholarshipPreferences';
import Loader from '@shared/components/Loader';

export const metadata = {
  title: 'Scholarship Preferences | Ofijan',
  description: 'Manage your scholarship preferences and get personalized recommendations.',
};

export default function ScholarshipPreferencesPage() {
  return (
    <Suspense fallback={<Loader />}>
      <ScholarshipPreferences />
    </Suspense>
  );
}
