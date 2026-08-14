import { Suspense } from "react";
import StudentDashboardPage from "@apps/exams/pages/StudentDashboardPage";
import StudentDashboardSkeleton from "@apps/exams/components/student-dashboard/StudentDashboardSkeleton";
 
export default function StudentDashboardRoute() {
  return (
    <Suspense fallback={<StudentDashboardSkeleton />}>
      <StudentDashboardPage />
    </Suspense>
  );
}
