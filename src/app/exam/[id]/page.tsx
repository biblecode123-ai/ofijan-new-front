import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { ExamContent } from './ExamClient';

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  
  // Fetch exam metadata (placeholder for backend API)
  // const exam = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/exams/${id}`).then(res => res.json());

  return {
    title: `Exam Preview`, // Replace with: exam.title
    description: `Take the exam on Ofijan platform`, // Replace with: exam.description
    openGraph: {
      title: `Exam Preview | Ofijan`,
      description: `Take this exam on Ofijan platform to test your knowledge!`,
    }
  };
}

export default async function PublicExamPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="p-8 text-center">Loading Exam...</div>}>
      <ExamContent id={id} />
    </Suspense>
  );
}
