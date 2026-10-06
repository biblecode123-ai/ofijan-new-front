import LeaderboardPage from "@shared/pages/LeaderboardPage";
import StudentLayout from "@shared/components/StudentLayout";

export default function StudentLeaderboardPage() {
  return (
    <StudentLayout>
      <LeaderboardPage useStudentLayout={true} />
    </StudentLayout>
  );
}
