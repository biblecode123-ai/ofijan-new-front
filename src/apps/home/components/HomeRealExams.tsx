"use client";

import Link from "next/link";
import { useMemo, useEffect, useState } from "react";
import { FileText, Clock, Lock } from "lucide-react";
import type { HomeExam } from "../lib/homeTypes";
import { useAuth } from "@shared/contexts/AuthContext";
import { apiClient } from "@shared/lib/apiClient";

/**
 * Real Exam grid — highlighted Real Exams for the student's department.
 */
export default function HomeRealExams({ exams }: { exams: HomeExam[] }) {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<any[]>([]);

  useEffect(() => {
    const fetchAttempts = async () => {
      if (user) {
        try {
          const res = await apiClient.student.getExamAttempts();
          setAttempts(res.data || []);
        } catch (e) {
          console.warn("Failed to fetch attempts for RealExam filter", e);
        }
      }
    };
    fetchAttempts();
  }, [user]);

  const realExams = useMemo(() => {
    if (!user) return [];
    return exams.filter((e) => {
      // 1. Is it a Real Exam?
      const isReal = e.category?.toLowerCase() === 'real-exam' || (e as any).is_real_exam;
      if (!isReal) return false;

      // 2. Is it for the student's department?
      const matchesDept = !e.department_id || (user.department_id === e.department_id);
      if (!matchesDept) return false;

      // 3. Has the student already attempted it?
      const hasAttempted = attempts.some(a => a.exam_id === e.id && a.status !== 'abandoned');
      return !hasAttempted;
    });
  }, [exams, user, attempts]);

  if (realExams.length === 0) return null;

  return (
    <section className="mb-12 sm:mb-16" aria-label="Real Exams">
      <div className="flex items-end justify-between gap-4 mb-6 sm:mb-8">
        <div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-ink flex items-center gap-2.5">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-lg bg-red-50">
              <Lock className="w-5 h-5 text-red-600" />
            </span>
            Real Exams
          </h2>
          <p className="text-sm sm:text-base text-ink-soft mt-1.5 ml-[46px]">
            Official high-stakes practice environments
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {realExams.map((exam) => {
          const id = String(exam.id);
          const name = exam.exam_title || exam.name || exam.title || `Exam #${id}`;
          const duration = exam.total_time || exam.duration || 0;
          return (
            <Link
              key={id}
              href={`/student/exam/${id}/select-mode`}
              className="block bg-white rounded-xl p-5 border border-red-100 shadow-sm hover:shadow-md hover:border-red-200 transition-all duration-200"
            >
              <div className="flex items-center justify-between mb-3">
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-semibold bg-red-50 text-red-700">
                  Real Exam
                </span>
                <FileText className="w-4 h-4 text-red-400" />
              </div>
              <h3 className="text-sm font-bold text-ink mb-2 line-clamp-2 min-h-[2.5rem]">
                {name}
              </h3>
              <div className="flex items-center gap-2 text-xs text-ink-soft">
                <Clock className="w-3.5 h-3.5" />
                {duration} minutes
              </div>
              <span className="mt-4 block w-full text-center py-2 rounded-lg border border-red-100 text-red-700 text-sm font-semibold hover:bg-red-50 transition-colors">
                View Exam
              </span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
