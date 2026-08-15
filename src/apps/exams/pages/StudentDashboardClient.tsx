"use client";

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
      </div>
    </StudentDashboardPromoWrapper>
  );
}
