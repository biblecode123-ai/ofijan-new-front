import type { Metadata } from "next";
import { buildPageMetadata } from "@shared/lib/seo";
import { Suspense } from 'react';
import UniversityListPage from '@apps/universities/pages/UniversityListPage';
import StudentLayout from '@shared/components/StudentLayout';

export const metadata: Metadata = buildPageMetadata({
  title: "Ethiopian Universities",
  description: "Explore Ethiopian universities: campuses, programmes, student life and reviews, to help you choose where to study.",
  path: "/student/universities",
});

export default function UniversitiesRoute() {
  return (
    <StudentLayout>
      <Suspense
        fallback={
          <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
            <div className="bg-gradient-to-r from-[#594fb6] to-[#7c6fd4] text-white">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
                <div className="h-8 bg-white/20 rounded w-48 animate-pulse" />
                <div className="h-4 bg-white/10 rounded w-72 mt-2 animate-pulse" />
              </div>
            </div>
          </div>
        }
      >
        <UniversityListPage />
      </Suspense>
    </StudentLayout>
  );
}
