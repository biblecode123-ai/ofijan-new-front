"use client";

import HomeInteractive from "@apps/home/components/HomeInteractive";
import HomeDepartmentsGrid from "@apps/home/components/home-server/HomeDepartmentsGrid";
import HomeWhySection from "@apps/home/components/home-server/HomeWhySection";
import HomeTestimonials from "@apps/home/components/home-server/HomeTestimonials";
import type { HomepageViewModel } from "@apps/home/lib/homeTypes";
import StudentDashboardPromoWrapper from "./StudentDashboardPromoWrapper";
import PendingPaymentBanner from "@shared/components/PendingPaymentBanner";
import QuizDashboardCard from "@shared/components/QuizDashboardCard";

interface StudentDashboardClientProps {
  data: HomepageViewModel;
}

export default function StudentDashboardClient({
  data,
}: StudentDashboardClientProps) {
  return (
    <StudentDashboardPromoWrapper>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <QuizDashboardCard />
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 pt-6">
          <PendingPaymentBanner />
        </div>
        <HomeInteractive
          data={data}
          departmentsView={
            <HomeDepartmentsGrid
              departments={data.departments}
              categories={data.categories}
            />
          }
        />
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
          <HomeWhySection />
          <div className="mt-20">
            <HomeTestimonials testimonials={data.testimonials} />
          </div>
        </div>
      </div>
    </StudentDashboardPromoWrapper>
  );
}
