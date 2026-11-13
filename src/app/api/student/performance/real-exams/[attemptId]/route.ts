import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_URL } from '@shared/lib/config';
import {
  evaluatePassFail,
  type DetailedRealExamReport,
  type ReviewQuestionItem,
} from '@shared/lib/realExamReportService';

export const dynamic = 'force-dynamic';

export async function GET(
  req: NextRequest,
  context: { params: Promise<{ attemptId: string }> }
) {
  const { attemptId } = await context.params;
  const authHeader = req.headers.get('authorization');

  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Authentication required.' },
      { status: 401 }
    );
  }

  let rawAttempt: any = null;
  let rawQuestions: any[] = [];

  try {
    // 1. Fetch attempt record from backend
    // Try /exam-attempts/{attemptId} or /real-exam-attempts/{attemptId}
    const attemptRes = await fetch(`${BACKEND_URL}/api/exam-attempts/${attemptId}`, {
      headers: {
        Authorization: authHeader,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (attemptRes.ok) {
      const json = await attemptRes.json();
      rawAttempt = json.data || json;
    } else {
      // Try real-exam-attempts endpoint
      const realAttemptRes = await fetch(`${BACKEND_URL}/api/real-exam-attempts/${attemptId}`, {
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
        },
        cache: 'no-store',
      });
      if (realAttemptRes.ok) {
        const json = await realAttemptRes.json();
        rawAttempt = json.data || json;
      }
    }

    // 2. Fetch questions for attempt if not embedded
    if (rawAttempt && Array.isArray(rawAttempt.questions) && rawAttempt.questions.length > 0) {
      rawQuestions = rawAttempt.questions;
    } else if (rawAttempt?.exam_id) {
      const qRes = await fetch(
        `${BACKEND_URL}/api/real-exam-attempts/${attemptId}/questions`,
        {
          headers: {
            Authorization: authHeader,
            Accept: 'application/json',
          },
          cache: 'no-store',
        }
      );
      if (qRes.ok) {
        const qJson = await qRes.json();
        rawQuestions = Array.isArray(qJson.data) ? qJson.data : Array.isArray(qJson) ? qJson : [];
      } else {
        // Fallback to exam public questions
        const pubQRes = await fetch(
          `${BACKEND_URL}/api/exams/public/${rawAttempt.exam_id}/questions`,
          {
            headers: {
              Authorization: authHeader,
              Accept: 'application/json',
            },
            cache: 'no-store',
          }
        );
        if (pubQRes.ok) {
          const pubQJson = await pubQRes.json();
          rawQuestions = Array.isArray(pubQJson.data) ? pubQJson.data : [];
        }
      }
    }
  } catch (err) {
    console.error('Error loading attempt detail:', err);
  }

  if (!rawAttempt) {
    return NextResponse.json(
      { success: false, message: 'Real exam attempt not found or unauthorized.' },
      { status: 404 }
    );
  }

  const status = (rawAttempt.status || 'completed').toLowerCase();
  const isFinalized = status === 'completed' || status === 'expired';

  const examId = rawAttempt.exam_id || rawAttempt.exam?.id;
  const examTitle =
    rawAttempt.exam_title ||
    rawAttempt.exam?.exam_title ||
    rawAttempt.exam?.title ||
    rawAttempt.exam?.name ||
    'Real Exam';

  const category = 'Real Exam';
  const department =
    rawAttempt.department ||
    rawAttempt.exam?.department?.name ||
    rawAttempt.exam?.department ||
    null;
  const university =
    rawAttempt.university ||
    rawAttempt.exam?.university?.name ||
    rawAttempt.exam?.university ||
    null;

  const attemptDate = rawAttempt.start_time || rawAttempt.created_at || new Date().toISOString();
  const startTime = rawAttempt.start_time || attemptDate;
  const endTime = rawAttempt.end_time || rawAttempt.completed_at || null;
  const actualDuration = Number(rawAttempt.time_taken || rawAttempt.duration_seconds || 0);
  const allowedMinutes = Number(rawAttempt.exam?.duration || rawAttempt.duration_minutes || 60);

  const passMark = Number(
    rawAttempt.pass_mark || rawAttempt.exam?.pass_mark || rawAttempt.exam?.passing_score || 50
  );

  // Map student answers if present
  const studentAnswersMap = new Map<number | string, any>();
  const answersList: any[] =
    rawAttempt.studentAnswers || rawAttempt.answers || rawAttempt.student_answers || [];
  answersList.forEach((a: any) => {
    if (a.question_id) studentAnswersMap.set(Number(a.question_id), a);
  });

  // Build question review items in attempted order
  const reviewQuestions: ReviewQuestionItem[] = rawQuestions.map((q: any, idx: number) => {
    const qId = q.id;
    const ans = studentAnswersMap.get(Number(qId));
    const selectedOptionId = ans?.selected_option_id ?? null;
    const selectedText = ans?.answer_text ?? ans?.selected_option ?? null;

    // Options mapping
    const rawOpts = q.options || [];
    const formattedOptions = rawOpts.map((opt: any, optIdx: number) => {
      const optText = typeof opt === 'string' ? opt : opt.text || opt.option_text || '';
      const optId = typeof opt === 'object' && opt?.id != null ? opt.id : optIdx;
      const isSelected =
        selectedOptionId != null
          ? String(optId) === String(selectedOptionId)
          : selectedText != null && selectedText === optText;

      const isCorrect = isFinalized
        ? Boolean(
            opt.is_correct ||
              (q.correct_answer && q.correct_answer === optText) ||
              (q.correct_option_id && String(q.correct_option_id) === String(optId))
          )
        : undefined;

      return {
        id: optId,
        text: optText,
        is_selected: isSelected,
        is_correct: isCorrect,
      };
    });

    const hasAnswered = selectedText != null || selectedOptionId != null;
    let questionStatus: 'correct' | 'incorrect' | 'unanswered' = 'unanswered';
    let marksAwarded = 0;
    const maxMarks = Number(q.points || q.marks || 1);

    if (!hasAnswered) {
      questionStatus = 'unanswered';
      marksAwarded = 0;
    } else if (!isFinalized) {
      questionStatus = 'answered' as any;
    } else {
      // Finalized grading evaluation
      const correctText = q.correct_answer || '';
      const isAnsCorrect = Boolean(
        ans?.is_correct ||
          (selectedText && correctText && selectedText.trim() === correctText.trim()) ||
          formattedOptions.some((o: any) => o.is_selected && o.is_correct)
      );

      if (isAnsCorrect) {
        questionStatus = 'correct';
        marksAwarded = maxMarks;
      } else {
        questionStatus = 'incorrect';
        marksAwarded = 0;
      }
    }

    return {
      question_number: idx + 1,
      id: qId,
      question_text: q.question || q.question_text || '',
      media_url: q.media_url || q.image_url || null,
      options: formattedOptions,
      selected_answer: selectedText,
      selected_option_id: selectedOptionId,
      correct_answer: isFinalized ? q.correct_answer || null : null,
      correct_option_id: isFinalized ? q.correct_option_id || null : null,
      status: questionStatus,
      marks_awarded: marksAwarded,
      max_marks: maxMarks,
      explanation: isFinalized ? q.explanation || null : null,
      topic: q.topic?.name || q.topic || null,
      course: q.course?.name || q.course || null,
    };
  });

  // Calculate totals and verify consistency: total = correct + incorrect + unanswered
  const totalQuestions = reviewQuestions.length > 0 ? reviewQuestions.length : Number(rawAttempt.total_questions || 0);
  const correctCount = reviewQuestions.filter((q) => q.status === 'correct').length;
  const incorrectCount = reviewQuestions.filter((q) => q.status === 'incorrect').length;
  const unansweredCount = reviewQuestions.filter((q) => q.status === 'unanswered').length;
  const answeredCount = correctCount + incorrectCount;

  const marksObtained = reviewQuestions.reduce((s, q) => s + q.marks_awarded, 0);
  const maxScore = reviewQuestions.reduce((s, q) => s + q.max_marks, 0) || totalQuestions || 1;
  const calculatedPercentage = Number(((marksObtained / maxScore) * 100).toFixed(1));

  const finalPercentage =
    rawAttempt.percentage != null ? Number(rawAttempt.percentage) : calculatedPercentage;
  const finalScore = rawAttempt.score != null ? Number(rawAttempt.score) : marksObtained;
  const result = evaluatePassFail(finalPercentage, passMark, status);

  const report: DetailedRealExamReport = {
    attempt_id: attemptId,
    exam_id: examId,
    exam_title: examTitle,
    category,
    department,
    university,
    attempt_date: attemptDate,
    start_time: startTime,
    end_time: endTime,
    actual_duration_seconds: actualDuration,
    allowed_duration_minutes: allowedMinutes,
    status: status as any,
    pass_mark: passMark,
    score: finalScore,
    max_score: maxScore,
    percentage: finalPercentage,
    result,
    summary: {
      total_questions: totalQuestions,
      answered: answeredCount,
      correct: correctCount,
      incorrect: incorrectCount,
      unanswered: unansweredCount,
      marks_obtained: marksObtained,
      marks_lost: Math.max(0, maxScore - marksObtained),
    },
    questions: reviewQuestions,
  };

  return NextResponse.json({
    success: true,
    data: report,
  });
}
