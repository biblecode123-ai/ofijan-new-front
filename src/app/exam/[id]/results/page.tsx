"use client";

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Loader2, AlertTriangle, ArrowLeft } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import DiagnosticDashboard from '@apps/exams/components/DiagnosticDashboard';
import StudentLayout from '@shared/components/StudentLayout';

/**
 * Diagnostic Results Page for /exam/:attemptId/results
 *
 * Supports loading by:
 * 1. Direct attemptId via apiClient.student.getAttemptResult(attemptId)
 * 2. Detailed attempt proxy via apiClient.performance.getAttemptDetail(attemptId)
 * 3. Fallback resolution if param is an examId: locates the latest completed attempt for this exam
 */
export default function ExamAttemptResultsPage() {
  const params = useParams();
  const router = useRouter();
  const idParam = params?.id as string;

  const [attemptData, setAttemptData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!idParam) return;

    let isCancelled = false;

    const fetchResult = async () => {
      setLoading(true);
      setError(null);

      try {
        // Strategy 1: Attempt result endpoint
        const res = await apiClient.student.getAttemptResult(idParam);
        if (res?.success && res?.data) {
          if (!isCancelled) {
            setAttemptData(res.data);
            setLoading(false);
          }
          return;
        }

        // Strategy 2: Performance attempt detail proxy endpoint
        const perfRes = await apiClient.performance.getAttemptDetail(idParam);
        if (perfRes?.success && perfRes?.data) {
          if (!isCancelled) {
            setAttemptData(perfRes.data);
            setLoading(false);
          }
          return;
        }

        // Strategy 3: Check if idParam is an examId and resolve the latest completed attempt
        const attemptsRes = await apiClient.student.getExamAttempts();
        const attempts = (attemptsRes?.data ?? attemptsRes ?? []) as any[];
        const latestCompleted = attempts
          .filter((a) => String(a.exam_id) === String(idParam) && a.status === 'completed')
          .sort((a, b) => new Date(b.end_time ?? 0).getTime() - new Date(a.end_time ?? 0).getTime())[0];

        if (latestCompleted) {
          const resolvedAttemptRes = await apiClient.student.getAttemptResult(latestCompleted.id);
          if (resolvedAttemptRes?.success && resolvedAttemptRes?.data) {
            if (!isCancelled) {
              setAttemptData(resolvedAttemptRes.data);
              setLoading(false);
            }
            return;
          }

          const resolvedPerfRes = await apiClient.performance.getAttemptDetail(latestCompleted.id);
          if (resolvedPerfRes?.success && resolvedPerfRes?.data) {
            if (!isCancelled) {
              setAttemptData(resolvedPerfRes.data);
              setLoading(false);
            }
            return;
          }
        }

        if (!isCancelled) {
          setError(
            (res as any)?.error ||
            (perfRes as any)?.error ||
            'Could not find a completed assessment attempt for this ID.'
          );
        }
      } catch (err: any) {
        if (!isCancelled) {
          setError(err.message || 'Failed to load assessment results.');
        }
      } finally {
        if (!isCancelled) {
          setLoading(false);
        }
      }
    };

    fetchResult();

    return () => {
      isCancelled = true;
    };
  }, [idParam]);

  if (loading) {
    return (
      <StudentLayout>
        <div className="min-h-[70vh] flex flex-col items-center justify-center p-4">
          <Loader2 className="w-10 h-10 animate-spin text-[#594fb6] mb-4" />
          <p className="text-gray-600 font-medium">Loading your diagnostic assessment report...</p>
        </div>
      </StudentLayout>
    );
  }

  if (error || !attemptData) {
    return (
      <StudentLayout>
        <div className="max-w-md mx-auto my-16 p-8 bg-white rounded-3xl border border-gray-200 shadow-sm text-center">
          <AlertTriangle className="w-12 h-12 text-rose-500 mx-auto mb-4" />
          <h1 className="text-xl font-bold text-gray-900 mb-2">Results Unavailable</h1>
          <p className="text-sm text-gray-600 mb-6">
            {error || 'No submitted exam attempt found. Ensure your attempt has been submitted.'}
          </p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => router.push('/exams')}
              className="px-5 py-2.5 bg-gray-100 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-200 transition"
            >
              Browse Exams
            </button>
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 bg-[#594fb6] text-white text-sm font-bold rounded-xl hover:bg-[#483ea3] transition"
            >
              Try Again
            </button>
          </div>
        </div>
      </StudentLayout>
    );
  }

  return (
    <StudentLayout>
      <DiagnosticDashboard attemptData={attemptData} backHref="/exams" />
    </StudentLayout>
  );
}
