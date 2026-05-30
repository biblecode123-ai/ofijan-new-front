import { Suspense } from "react";
import StudentLayout from "@shared/components/StudentLayout";
import StudentDashboardSkeleton from "../components/student-dashboard/StudentDashboardSkeleton";
import StudentDashboardHero from "../components/student-dashboard/StudentDashboardHero";
import StudentDashboardCategories from "../components/student-dashboard/StudentDashboardCategories";
import StudentDashboardDepartments from "../components/student-dashboard/StudentDashboardDepartments";
import StudentDashboardPracticeModes from "../components/student-dashboard/StudentDashboardPracticeModes";
import StudentDashboardFeaturedExams from "../components/student-dashboard/StudentDashboardFeaturedExams";
import StudentDashboardWhySection from "../components/student-dashboard/StudentDashboardWhySection";
import StudentDashboardTestimonials from "../components/student-dashboard/StudentDashboardTestimonials";
import { getStudentDashboardDataServer } from "@shared/lib/serverApi";
import PremiumPromoModal from "@shared/components/PremiumPromoModal";
import { usePremiumPromo } from "@shared/hooks/usePremiumPromo";

export const revalidate = 60;

async function StudentDashboardWithData() {
  const data = await getStudentDashboardDataServer();

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100">
      <div className="w-full px-3 sm:px-4 md:px-6 lg:px-8 xl:px-12 2xl:px-16 py-8 sm:py-10 md:py-12 lg:py-16">
        <StudentDashboardHero />
        <StudentDashboardCategories categories={data.categories} />
        <StudentDashboardDepartments departments={data.departments} />
        <StudentDashboardPracticeModes />
        <StudentDashboardFeaturedExams featuredExams={data.exams.slice(0, 8)} />
        <StudentDashboardWhySection />
        <StudentDashboardTestimonials testimonials={data.testimonials} />
      </div>
    </div>
  );
}

function StudentDashboardPromoWrapper() {
  const { showPromo, dismissPromo } = usePremiumPromo();

  return (
    <>
      <Suspense fallback={<StudentDashboardSkeleton />}>
        <StudentDashboardWithData />
      </Suspense>
      {showPromo && <PremiumPromoModal onClose={dismissPromo} />}
    </>
  );
}

export default function StudentDashboardPage() {
  return (
    <StudentLayout>
      <StudentDashboardPromoWrapper />
    </StudentLayout>
  );
}
