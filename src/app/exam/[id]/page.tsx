"use client";

import React, { useEffect, useState, Suspense, use } from 'react';
import { useSearchParams } from 'next/navigation';
import dynamic from 'next/dynamic';
import { apiClient } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';

// Lazy-load heavy exam mode components to keep initial bundle small
const RealExamMode = dynamic(() => import('@shared/components/RealExamMode'), { ssr: false, loading: () => <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div> });
const PublicTestMode = dynamic(() => import('@/apps/exams/pages/PublicTestMode'), { ssr: false, loading: () => <div className="min-h-screen flex items-center justify-center"><div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" /></div> });
const PremiumExamGate = dynamic(() => import('@shared/components/PremiumExamGate'), { ssr: false });

function ExamContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const mode = searchParams?.get('mode');

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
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
          // The public detail endpoint omits is_premium — resolve it from the
          // full exam payload (/exams/{id}) so premium exams stay locked.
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
          correctAnswer: q.correct_answer || q.correctAnswer || 0
        }));
        
        setQuestions(formattedQuestions);
      } catch (err) {
      } finally {
        setLoading(false);
      }
    };

    loadExam();
  }, [id, isRealMode]);

  // Derive the lock during render from the fetched flag + auth state, so it
  // self-heals when auth hydrates without re-fetching the exam.
  const premiumLocked =
    !!(exam?.isPremium || exam?.is_premium) && !(user?.is_premium === true);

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
      <RealExamMode
        examId={id}
        duration={exam?.duration ? exam.duration * 60 : 3600}
        questions={questions as any}
        onSubmit={(answers: any) => {
          alert('Exam submitted successfully! Score tracking requires a free account.');
          window.location.href = `/exam/${id}`;
        }}
        onAutoSave={(answers: any) => {
        }}
      />
    );
  }

  // Fallback to the existing test mode component
  return <PublicTestMode examId={id} />;
}

export default function PublicExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading Exam...</div>}>
      <ExamContent id={id} />
    </Suspense>
  );
}
