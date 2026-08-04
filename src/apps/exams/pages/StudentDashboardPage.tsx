import StudentLayout from "@shared/components/StudentLayout";
import { getHomepageDataServer } from "@shared/lib/serverApi";
import StudentDashboardClient from "./StudentDashboardClient";

export const revalidate = 60;

async function StudentDashboardWithData() {
  try {
    const data = await getHomepageDataServer();

    return <StudentDashboardClient data={data} />;
  } catch (error) {
    console.error("Failed to fetch dashboard data:", error);
    return (
      <StudentDashboardClient
        data={{
          categories: [],
          exams: [],
          posts: [],
          scholarships: [],
          testimonials: [],
          departments: [],
          stats: { examCount: 0, categoryCount: 0, questionCount: 0, studentCount: 0 },
        }}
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
