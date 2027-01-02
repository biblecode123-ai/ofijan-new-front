import { NextRequest, NextResponse } from 'next/server';
import { createHash } from 'crypto';
import { BACKEND_URL } from '@shared/lib/config';
import { identifyMissedQuestionIds } from '@shared/lib/diagnosticService';

export const dynamic = 'force-dynamic';

/** In-memory store for custom practice sessions (keyed by sessionId) with 2-hour TTL */
interface PracticeSession {
  sessionId: string;
  sourceAttemptId: string | number;
  examId: string | number;
  examTitle: string;
  isRealExam: false;
  isPractice: true;
  createdAt: number;
  ownerTokenHash: string;
  questions: Array<{
    id: number | string;
    question_text: string;
    question_type?: string;
    media_url?: string | null;
    options: Array<{ id: number | string; text: string; is_correct?: boolean }>;
    explanation?: string | null;
    reference_source?: string | null;
    course_name?: string | null;
    topic_name?: string | null;
  }>;
}

const practiceSessions = new Map<string, PracticeSession>();

function tokenHash(authorization: string) {
  return createHash('sha256').update(authorization).digest('hex');
}

// Cleanup expired sessions older than 2 hours
function cleanupSessions() {
  const twoHoursAgo = Date.now() - 2 * 60 * 60 * 1000;
  for (const [id, session] of practiceSessions.entries()) {
    if (session.createdAt < twoHoursAgo) {
      practiceSessions.delete(id);
    }
  }
}

/**
 * POST /api/practice/custom
 * Initiates a secure custom practice session from missed questions of a submitted attempt.
 *
 * Security & Integrity:
 * - Requires authentication.
 * - Verifies attempt ownership on backend (using student's Bearer token).
 * - Never modifies the original attempt.
 * - Never creates an official Real Exam attempt (strictly marked practice).
 * - Never bypasses Real Exam restrictions.
 * - Validates that questions belong to the authorized attempt.
 */
export async function POST(req: NextRequest) {
  cleanupSessions();

  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Authentication required to practice missed questions.' },
      { status: 401 }
    );
  }

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid JSON request body.' },
      { status: 400 }
    );
  }

  const { attemptId, questionIds, level } = body || {};

  // Difficulty retries are verified by the backend against this student's
  // latest answers and empirical question classifications before question
  // content or answer keys are returned.
  if (Array.isArray(questionIds) && ['Easy', 'Medium', 'Difficult'].includes(level)) {
    try {
      const practiceRes = await fetch(`${BACKEND_URL}/api/v1/insights/difficulty/practice-questions`, {
        method: 'POST',
        headers: {
          Authorization: authHeader,
          Accept: 'application/json',
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ level, question_ids: questionIds }),
        cache: 'no-store',
      });

      if (!practiceRes.ok) {
        const error = await practiceRes.json().catch(() => ({}));
        return NextResponse.json(
          { success: false, message: error.message || 'Could not prepare this practice set.' },
          { status: practiceRes.status }
        );
      }

      const response = await practiceRes.json();
      const data = response.data || response;
      const questions = Array.isArray(data.questions) ? data.questions : [];
      if (!questions.length) {
        return NextResponse.json({ success: false, message: 'There are no eligible questions in this practice set.' }, { status: 404 });
      }

      const sessionId = `psess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const sessionRecord: PracticeSession = {
        sessionId,
        sourceAttemptId: 0,
        examId: 0,
        examTitle: `${level} question practice`,
        isRealExam: false,
        isPractice: true,
        createdAt: Date.now(),
        ownerTokenHash: tokenHash(authHeader),
        questions,
      };
      practiceSessions.set(sessionId, sessionRecord);

      return NextResponse.json({
        success: true,
        sessionId,
        totalQuestions: questions.length,
        examTitle: sessionRecord.examTitle,
        source: 'difficulty',
        message: `Practice session created with ${questions.length} ${level.toLowerCase()} question(s).`,
      });
    } catch (err) {
      console.error('Failed to create difficulty practice session:', err);
      return NextResponse.json({ success: false, message: 'Could not prepare this practice set. Please try again.' }, { status: 500 });
    }
  }

  if (!attemptId) {
    return NextResponse.json(
      { success: false, message: 'Attempt ID is required.' },
      { status: 400 }
    );
  }

  try {
    // 1. Fetch authorized attempt result from backend using student's token
    let rawAttempt: any = null;
    let questionsReview: any[] = [];

    // Try student exams attempt result endpoint
    const resultRes = await fetch(`${BACKEND_URL}/api/student/exams/attempts/${attemptId}/result`, {
      headers: {
        Authorization: authHeader,
        Accept: 'application/json',
      },
      cache: 'no-store',
    });

    if (resultRes.ok) {
      const json = await resultRes.json();
      const data = json.data || json;
      rawAttempt = data.attempt || data;
      questionsReview = data.question_review || [];
    } else if (resultRes.status === 401 || resultRes.status === 403) {
      return NextResponse.json(
        { success: false, message: 'Unauthorized access to this attempt.' },
        { status: resultRes.status }
      );
    } else {
      // Fallback: try exam-attempts endpoint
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
        questionsReview = rawAttempt.questions || [];
      } else if (attemptRes.status === 401 || attemptRes.status === 403) {
        return NextResponse.json(
          { success: false, message: 'Unauthorized access to this attempt.' },
          { status: attemptRes.status }
        );
      } else {
        return NextResponse.json(
          { success: false, message: 'Attempt not found.' },
          { status: 404 }
        );
      }
    }

    if (!rawAttempt) {
      return NextResponse.json(
        { success: false, message: 'Attempt not found.' },
        { status: 404 }
      );
    }

    const examTitle =
      rawAttempt.exam_title ||
      rawAttempt.exam?.exam_title ||
      rawAttempt.exam?.title ||
      rawAttempt.exam?.name ||
      'Exam';
    const examId = rawAttempt.exam_id || rawAttempt.exam?.id || attemptId;

    // 2. Identify missed questions (incorrect or unanswered)
    const missedQuestions: any[] = [];
    const seenIds = new Set<string>();

    for (const qr of questionsReview) {
      const qId = qr.question_id || qr.id;
      const status =
        qr.student_answer?.answer_status ||
        (qr.student_answer?.is_correct === true ? 'correct' : qr.student_answer?.selected_option_id ? 'incorrect' : 'unanswered');

      if (status === 'incorrect' || status === 'unanswered') {
        const strId = String(qId);
        if (!seenIds.has(strId)) {
          seenIds.add(strId);
          // Format question for practice player
          const options = (qr.options || []).map((opt: any, optIdx: number) => ({
            id: opt.id ?? opt.option_id ?? optIdx,
            text: typeof opt === 'string' ? opt : (opt.option_text || opt.text || ''),
            is_correct: Boolean(opt.is_correct || (qr.correct_answer?.option_id && String(qr.correct_answer.option_id) === String(opt.id))),
          }));

          missedQuestions.push({
            id: qId,
            question_text: qr.question_text || qr.question || '',
            question_type: qr.question_type || 'multiple_choice',
            media_url: qr.media_url || qr.image_url || null,
            options,
            explanation: qr.explanation || null,
            reference_source: qr.reference_source || qr.reference || null,
            course_name: qr.academic_alignment?.course_name || qr.course || null,
            topic_name: qr.academic_alignment?.topic_name || qr.topic || null,
          });
        }
      }
    }

    if (missedQuestions.length === 0) {
      return NextResponse.json({
        success: true,
        sessionId: null,
        totalQuestions: 0,
        message: 'No missed questions found in this attempt! You scored 100% on scorable questions.',
      });
    }

    // 3. Create isolated practice session
    const sessionId = `psess_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    const sessionRecord: PracticeSession = {
      sessionId,
      sourceAttemptId: attemptId,
      examId,
      examTitle,
      isRealExam: false,
      isPractice: true,
      createdAt: Date.now(),
      ownerTokenHash: tokenHash(authHeader),
      questions: missedQuestions,
    };

    practiceSessions.set(sessionId, sessionRecord);

    return NextResponse.json({
      success: true,
      sessionId,
      totalQuestions: missedQuestions.length,
      examTitle,
      message: `Practice session created with ${missedQuestions.length} missed question(s).`,
    });
  } catch (err) {
    console.error('Failed to create practice session:', err);
    return NextResponse.json(
      { success: false, message: 'Server error while creating practice session.' },
      { status: 500 }
    );
  }
}

/**
 * GET /api/practice/custom?session={sessionId}
 * Fetches practice session questions and details.
 */
export async function GET(req: NextRequest) {
  cleanupSessions();

  const authHeader = req.headers.get('authorization');
  if (!authHeader) {
    return NextResponse.json(
      { success: false, message: 'Authentication required.' },
      { status: 401 }
    );
  }

  const { searchParams } = new URL(req.url);
  const sessionId = searchParams.get('session');

  if (!sessionId || !practiceSessions.has(sessionId)) {
    return NextResponse.json(
      { success: false, message: 'Practice session not found or expired.' },
      { status: 404 }
    );
  }

  const session = practiceSessions.get(sessionId)!;
  if (session.ownerTokenHash !== tokenHash(authHeader)) {
    return NextResponse.json({ success: false, message: 'You do not have access to this practice session.' }, { status: 403 });
  }
  return NextResponse.json({
    success: true,
    data: session,
  });
}
