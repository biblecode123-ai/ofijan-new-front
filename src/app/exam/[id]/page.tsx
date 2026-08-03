"use client";

import React, { useEffect, useState, Suspense, use } from 'react';
import { useSearchParams } from 'next/navigation';
import RealExamMode from '@shared/components/RealExamMode';
import PublicTestMode from '@/apps/exams/pages/PublicTestMode';
import { apiClient } from '@shared/lib/apiClient';

function ExamContent({ id }: { id: string }) {
  const searchParams = useSearchParams();
  const mode = searchParams?.get('mode');

  const [exam, setExam] = useState<any>(null);
  const [questions, setQuestions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  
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
          setExam(examData);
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
        console.error('Failed to load real exam:', err);
      } finally {
        setLoading(false);
      }
    };

    loadExam();
  }, [id, isRealMode]);

  if (isRealMode) {
    if (loading) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50">
          <div className="w-12 h-12 border-4 border-red-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      );
    }
    
    return (
      <RealExamMode
        examId={id}
        duration={exam?.duration ? exam.duration * 60 : 3600}
        questions={questions as any}
        onSubmit={(answers: any) => {
          console.log('Exam submitted', answers);
          alert('Exam submitted successfully! Score tracking requires a free account.');
          window.location.href = `/exam/${id}`;
        }}
        onAutoSave={(answers: any) => {
          console.log('Auto-saved answers', answers);
        }}
      />
    );
  }

  // Fallback to the existing test mode component
  return <PublicTestMode examId={id} />;
}

export default function PublicExamPage({ params }: { params: Promise<{ id: string }> }) {
  const resolvedParams = use(params);
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading Exam...</div>}>
      <ExamContent id={resolvedParams.id} />
    </Suspense>
  );
}
