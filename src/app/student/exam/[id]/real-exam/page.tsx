"use client";

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { toast } from 'sonner';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { FileText, Clock, AlertTriangle, CheckCircle, Lock } from 'lucide-react';
import { apiClient } from '@shared/lib/apiClient';
import { trackExamComplete, trackExamStart } from '@shared/lib/analytics';
import { SubmitAnswerRequest } from '@shared/lib/apiTypes';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import { useAuth } from '@shared/contexts/AuthContext';
import {
  clearExamAutosave,
  submitRejectionMessage,
  countUnanswered,
  hasTimeLimit,
  loadExamAutosave,
  resolveExamDeadline,
  restoreAnswers,
} from '@shared/lib/examAutosave';
import { browserStorage, formatClock, useAutosaveWriter, useDeadlineCountdown, useServerAnswerSync } from '@apps/exams/hooks/useExamSession';
import { toSyncAnswers } from '@shared/lib/answerSync';
import AnswerSyncStatus from '@apps/exams/components/AnswerSyncStatus';
import FinishExamDialog from '@apps/exams/components/FinishExamDialog';
import TimerAnnouncer from '@apps/exams/components/TimerAnnouncer';
import LazyMathText from '@shared/components/LazyMathText';

const AUTOSAVE_MODE = 'real-exam';
import ExamFeedbackModal from '@shared/components/ExamFeedbackModal';
import QuestionFeedbackButton from '@shared/components/QuestionFeedbackButton';

interface Question {
  id: number;
  type: 'multiple_choice' | 'true_false' | 'essay' | 'matching';
  question: string;
  options?: string[];
  /** Real question_option ids, aligned by index with `options`. */
  optionIds?: number[];
  correct_answer?: string;
  explanation?: string;
  points: number;
}

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  hasGamingMode: boolean;
  isPremium: boolean;
}

interface ExamAttempt {
  id: number;
  exam_id: number;
  start_time: string;
  expires_at?: string | null;
  end_time?: string;
  score?: number;
  status: 'started' | 'completed' | 'expired';
}

const RealExamMode: React.FC = () => {
  const params = useParams();
  const router = useRouter();
  const examId = params.id as string;
  
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [attempt, setAttempt] = useState<ExamAttempt | null>(null);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  /** Epoch ms when time runs out; null = no time limit / not resolved yet. */
  const [deadline, setDeadline] = useState<number | null>(null);
  const submittingRef = useRef(false);
  /** Attempt submitted successfully — stops the timer and the autosave. */
  const [completed, setCompleted] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [showFinishDialog, setShowFinishDialog] = useState(false);
  /** Local autosave restored (or nothing to restore) — writing may start. */
  const [autosaveReady, setAutosaveReady] = useState(false);
  const [restoredCount, setRestoredCount] = useState(0);
  const { user, isLoading: authLoading } = useAuth();
  const userId = user?.id ?? null;
  const [loading, setLoading] = useState(true);
  /** Exam requires a plan the user doesn't have — show the upgrade gate. */
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [examStarted, setExamStarted] = useState(false);
  const [showFeedback, setShowFeedback] = useState(false);
  /** Guest question cap + real total from the backend limit_info payload. */
  const [limitInfo, setLimitInfo] = useState<{
    question_limit?: number;
    total_questions?: number;
    has_limit?: boolean;
  } | null>(null);
  const [showLoginModal, setShowLoginModal] = useState(false);

  useEffect(() => {
    const initializeRealExam = async () => {
      try {
        setLoading(true);
        
        // Fetch exam details
        const examRes = await apiClient.student.getExam(examId);
        if (!examRes.data) {
          // A plan-gated exam surfaces here as an error message from the
          // (both-gated) detail endpoints — show the upgrade gate, not a
          // silent redirect.
          if ((examRes as any).require_premium || /subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(String(examRes.error))) {
            setPremiumLocked(true);
            return;
          }
          router.push('/student/exam');
          return;
        }
        
        const examData = examRes.data as Exam;
        setExam(examData);
        
        // Start attempt (exam_id is required by the student route