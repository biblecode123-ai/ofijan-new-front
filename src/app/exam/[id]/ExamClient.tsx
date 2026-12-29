"use client";

import React, { lazy, useEffect, useState, Suspense, useSyncExternalStore } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { apiClient } from '@shared/lib/apiClient';
import { denialFromErrorCode } from '@shared/lib/accessRules';
import { useAuth } from '@shared/contexts/AuthContext';

// Lazy-load heavy exam mode components to keep initial bundle small
const RealExamMode = dynamic(() => import('@shared/components/RealExamMode'), { ssr: false, loading: () => <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div> });
// Rendered only after hydration, so it never runs on the server.
const PublicTestMode = lazy(() => import('@/apps/exams/pages/PublicTestMode'));
const PremiumExamGate = dynamic(() => import('@shared/components/PremiumExamGate'), { ssr: false });

const noopSubscribe = () => () => {};

/**
 * `summary` is the server-rendered exam summary (title, department, facts).
 * It is what crawlers and the first paint see; the interactive test, which
 * only runs in the browser, replaces it once the page has hydrated.
 */
export function ExamContent({ id, summary, initialExam }: { id: string; summary?: React.ReactNode; initialExam?: { id: string; title: string; departmentId: string | null; departmentName: string | null; durationMinutes: number | null; isPremium: boolean; hasPassword: boolean } }) {
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);
  const searchParams = useSearchParams();
  const mode = searchParams?.get('mode');

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [denial, setDenial] = useState<string | null>(null);
  const { user } = useAuth();

  const isRealMode = mode === 'real-mode' || mode === 'real-exam';

  useEffect(() => {
    if (!isRealMode) {
      setLoading(false);
      return;
    }

    const loadExam = async () => {
      try {
        setLoading(true);
        const examRes: any = await apiClient.exam.getById(id);
        const examData = examRes?.exam || examRes?.data || examRes;

        if (examData) {
          let isPremium = Boolean(examData.is_premium || examData.isPremium);
          if (!isPremium) {
            const fullRes: any = await apiClient.student.getExam(id);
            isPremium = Boolean(fullRes?.data?.isPremium);
          }
          setExam({ ...examData, isPremium });
        }

        const questionsRes = await apiClient.exam.getQuestions(id, 'test');
        const qData = (questionsRes as any)?.questions || (questionsRes as any)?.data || [];
        
        const formattedQuestions = qData.map((q: any, idx: number) => ({
          id: q.id || idx,
          text: q.question_text || q.question || 'No question text',
          options: q.options || [],
          correctAnswer: q.correct_answer ?? q.correctAnswer ?? -1
        }));
        
        setQuestions(formattedQuestions);
      } catch (err: any) {
        const d = denialFromErrorCode(err?.code);
        if (d) setDenial(d);
      } finally {
        setLoading(false);
      }
    };

    loadExam();
  }, [id, isRealMode]);

  const premiumLocked =
    !!(exam?.isPremium || exam?.is_premium) && !(user?.is_premium === true)
    || denial === 'PREMIUM_REQUIRED'
    || denial === 'PREMIUM_SUBSCRIPTION_REQUIRED'
    || denial === 'PREMIUM_SUBSCRIPTION_EXPIRED';

  if (isRealMode) {
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }

    if (premiumLocked) {
      return <PremiumExamGate examName={exam?.name || exam?.exam_title} backHref="/exams" />;
    }

    return (
      <RealExamMode examId={id} />
    );
  }

  // The summary stays until the exam is ready to start. The space is reserved,
  // so the sample questions below don't jump when one replaces the other.
  const waiting = summary ?? (
    <div role="status" className="flex min-h-[32rem] items-center justify-center text-lg text-ink-soft">
      Loading exam…
    </div>
  );
  return (
    <div className="min-h-[32rem] bg-mist">
      {hydrated ? (
        <Suspense fallback={waiting}>
          <PublicTestMode examId={id} loading={waiting} initialExam={initialExam} />
        </Suspense>
      ) : (
        waiting
      )}
    </div>
  );
}
