"use client";

import Link from "next/link";
import { useMemo, useEffect, useState } from "react";
import type { HomeExam } from "../lib/homeTypes";
import { useAuth } from "@shared/contexts/AuthContext";
import { apiClient } from "@shared/lib/apiClient";

export default function HomeRealExams({ exams }: { exams: HomeExam[] }) {
  const { user } = useAuth();
  const [attempts, setAttempts] = useState<any[]>([]);

  useEffect(() => {
    const fetchAttempts = async () => {
      if (!user) return;
      try {
        const res = await apiClient.student.getExamAttempts();
        setAttempts(res.data || []);
      } catch (error) {
        console.warn("Failed to fetch attempts for RealExam filter", error);
      }
    };
    fetchAttempts();
  }, [user]);

  const realExams = useMemo(() => {
    if (!user) return [];
    return exams.filter((exam) => {
      const isReal = exam.category?.toLowerCase() === "real-exam" || (exam as any).is_real_exam;
      if (!isReal) return false;
      const matchesDept = !exam.department_id || user.department_id === exam.department_id;
      if (!matchesDept) return false;
      return !attempts.some((attempt) => attempt.exam_id === exam.id && attempt.status !== "abandoned");
    });
  }, [exams, user, attempts]);

  if (realExams.length === 0) return null;

  return (
    <section className="mb-12 sm:mb-14" aria-label="Real Exams">
      <div className="mb-6">
        <h2 className="font-display text-2xl font-bold tracking-tight text-ink sm:text-3xl">Real Exams</h2>
        <p className="mt-1.5 text-sm text-ink-soft sm:text-base">Official high-stakes practice environments.</p>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
        {realExams.map((exam) => {
          const id = String(exam.id);
          const name = exam.exam_title || exam.name || exam.title || `Exam #${id}`;
          const duration = exam.total_time || exam.duration || 0;
          return (
            <Link key={id} href={`/student/exam/${id}/select-mode`} className="group flex h-full flex-col rounded-2xl border border-line bg-white p-5 text-left transition-colors hover:border-primary/45">
              <span className="text-xs font-semibold text-primary">Real Exam</span>
              <h3 className="mt-3 min-h-[2.75rem] line-clamp-2 text-left text-sm font-bold text-ink group-hover:text-primary sm:text-base">{name}</h3>
              <p className="mt-3 text-xs text-ink-soft">{duration} minutes</p>
              <span className="mt-auto pt-4 text-sm font-semibold text-primary">View exam</span>
            </Link>
          );
        })}
      </div>
    </section>
  );
}
