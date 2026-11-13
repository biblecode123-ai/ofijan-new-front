"use client";

import { useEffect } from 'react';

/**
 * Redirect /student/exams → /student/exam
 * This handles the plural "exams" route variant.
 */
export default function StudentExamsListRedirect() {
  useEffect(() => {
    window.location.href = '/student/exam';
  }, []);

  return (
    <div className="flex justify-center items-center min-h-screen">
      <p className="text-gray-500">Redirecting...</p>
    </div>
  );
}
