import StudentLayout from "@shared/components/StudentLayout";
import StudentDashboardSkeleton from "../components/student-dashboard/StudentDashboardSkeleton";
import { getStudentDashboardDataServer } from "@shared/lib/serverApi";
import StudentDashboardClient from "./StudentDashboardClient";

export const revalidate = 60;

async function StudentDashboardWithData() {
  const data = await getStudentDashboardDataServer();

  return (
    <StudentDashboardClient
      categories={data.categories}
      departments={data.departments}
      exams={data.exams}
      testimonials={data.testimonials}
    />
  );
}

export default function StudentDashboardPage() {
  return (
    <StudentLayout>
      <StudentDashboardWithData />
    </StudentLayout>
  );
}
