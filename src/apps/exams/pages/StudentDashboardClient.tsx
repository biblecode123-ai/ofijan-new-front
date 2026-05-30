"use client";

import { Suspense } from "react";
import StudentDashboardSkeleton from "../components/student-dashboard/StudentDashboardSkeleton";
import StudentDashboardHero from "../components/student-dashboard/StudentDashboardHero";
import StudentDashboardCategories from "../components/student-dashboard/StudentDashboardCategories";
import StudentDashboardDepartments from "../components/student-dashboard/StudentDashboardDepartments";
import StudentDashboardPracticeModes from "../components/student-dashboard/StudentDashboardPracticeModes";
import StudentDashboardFeaturedExams from "../components/student-dashboard/StudentDashboardFeaturedExams";
import StudentDashboardWhySection from "../components/student-dashboard/StudentDashboardWhySection";
import StudentDashboardTestimonials from "../components/student-dashboard/StudentDashboardTestimonials";
import StudentDashboardPromoWrapper from "./StudentDashboardPromoWrapper";

interface StudentDashboardClientProps {
  categories: any[];
  departments: any[];
  exams: any[];
  testimonials: any[];
}

export default function StudentDashboardClient({
  categories,
  departments,
  exams,
  testimonials,
}: StudentDashboardClientProps) {
  return (
    <StudentDashboardPromoWrapper>
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
        <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
          <StudentDashboardHero />
          <StudentDashboardCategories categories={categories} />
          <StudentDashboardDepartments departments={departments} />
          <StudentDashboardPracticeModes />
          <StudentDashboardFeaturedExams featuredExams={exams.slice(0, 8)} />
          <StudentDashboardWhySection />
          <StudentDashboardTestimonials testimonials={testimonials} />
        </div>
      </div>
    </StudentDashboardPromoWrapper>
  );
}
