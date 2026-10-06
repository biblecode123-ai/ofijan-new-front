"use client";

import StudentLayout from "@shared/components/StudentLayout";
import StudyPlanToday from "../components/StudyPlanToday";

export default function StudyPlanTodayPage() {
  return (
    <StudentLayout>
      <div className="min-h-screen bg-gray-50/50 py-10 px-4 sm:px-6 lg:px-8">
        <StudyPlanToday />
      </div>
    </StudentLayout>
  );
}
