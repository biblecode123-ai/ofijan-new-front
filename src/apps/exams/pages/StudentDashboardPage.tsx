import StudentLayout from "@shared/components/StudentLayout";
import StudentDashboardSkeleton from "../components/student-dashboard/StudentDashboardSkeleton";
import { getStudentDashboardDataServer } from "@shared/lib/serverApi";
import StudentDashboardClient from "./StudentDashboardClient";

export const revalidate = 60;

async function StudentDashboardWithData() {
  try {
    const data = await getStudentDashboardDataServer();

    return (
      <StudentDashboardClient
        categories={data.categories}
        departments={data.departments}
        exams={data.exams}
        testimonials={data.testimonials}
      />
    );
  } catch (error) {
    console.error('Failed to fetch dashboard data:', error);
    return (
      <StudentDashboardClient
        categories={[]}
        departments={[]}
        exams={[]}
        testimonials={[]}
      />
    );
  }
}

export default function StudentDashboardPage() {
  return (
    <StudentLayout>
      <StudentDashboardWithData />
    </StudentLayout>
  );
}
