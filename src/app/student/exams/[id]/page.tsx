"use client";

import { redirect } from 'next/navigation';
import { useParams } from 'next/navigation';
import { useEffect } from 'react';

/**
 * Redirect /student/exams/[id] → /student/exam/[id]
 * This handles the plural "exams" route variant.
 */
export default function StudentExamsRedirect() {
  const params = useParams();
  const id = params.id as string;

  useEffect(() => {
    window.location.href = `/student/exam/${id}`;
  }, [id]);

  return (
    <div className="flex justify-center items-center min-h-screen">
      <p className="text-gray-500">Redirecting...</p>
    </div>
  );
}
