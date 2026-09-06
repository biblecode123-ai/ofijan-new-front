"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@shared/contexts/AuthContext";
import { Suspense } from "react";
import StudentDashboardPage from "@apps/exams/pages/StudentDashboardPage";
import StudentDashboardSkeleton from "@apps/exams/components/student-dashboard/StudentDashboardSkeleton";
import Loader from "@shared/components/Loader";

export default function StudentDashboardRoute() {
  const { isLoggedIn, isLoading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!isLoading && !isLoggedIn) {
      router.replace("/");
    }
  }, [isLoggedIn, isLoading, router]);

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <Loader />
      </div>
    );
  }

  if (!isLoggedIn) {
    return null;
  }

  return (
    <Suspense fallback={<StudentDashboardSkeleton />}>
      <StudentDashboardPage />
    </Suspense>
  );
}
