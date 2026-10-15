import { NextRequest, NextResponse } from 'next/server';
import { BACKEND_URL } from '@shared/lib/config';
import {
  normalizeDetailedAttempt,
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

  let rawAttempt: Record<string, unknown> | null = null;
  let rawQuestions: Record<string, unknown>[] = [];

  try {
    // 1. Fetch the attempt record from backend.
    //    Try multiple endpoints since different attempt types may be stored
    //    in different backend resources.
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
    } else if (attemptRes.status === 401 || attemptRes.status === 403) {
      // 401/403 — the student doesn't own this attempt or auth failed
      return NextResponse.json(
        { success: false, message: 'Unauthorized or attempt not found.' },
        { status: attemptRes.status }
      );
    } else if (attemptRes.status === 404) {
      // Try real-exam-attempts endpoint for Real Exam attempts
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
      } else if (realAttemptRes.status === 404) {
        // Try quiz engine endpoint for quiz attempts
        const quizRes = await fetch(`${BACKEND_URL}/api/quizzes/attempts/${attemptId}/result`, {
          headers: {
            Authorization: authHeader,
            Accept: 'application/json',
          },
          cache: 'no-store',
        });
        if (quizRes.ok) {
          const json = await quizRes.json();
          rawAttempt = json.data || json;
        } else if (quizRes.status === 404) {
          return NextResponse.json(
            { success: false, message: 'Attempt not found.' },
            { status: 404 }
          );
        }
      }
    }

    if (!rawAttempt) {
      return NextResponse.json(
        { success: false, message: 'Attempt not found.' },
        { status: 404 }
      );
    }

    // 2. Fetch questions for the attempt if not embedded
    if (rawAttempt && Array.isArray(rawAttempt.questions) && rawAttempt.questions.length > 0) {
      rawQuestions = rawAttempt.questions;
    } else {
      const examObj = rawAttempt.exam as { id?: string | number } | undefined;
      const examId = rawAttempt.exam_id || examObj?.id;
      if (examId) {
        // Try standard exam questions endpoint
        const qRes = await fetch(
          `${BACKEND_URL}/api/exams/${examId}/questions`,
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
          rawQuestions = Array.isArray(qJson.data)
            ? qJson.data
            : Array.isArray(qJson)
            ? qJson
            : [];
        } else {
          // Fallback: try exam-attempts/{id}/questions
          const attemptQRes = await fetch(
            `${BACKEND_URL}/api/exam-attempts/${attemptId}/questions`,
            {
              headers: {
                Authorization: authHeader,
                Accept: 'application/json',
              },
              cache: 'no-store',
            }
          );
          if (attemptQRes.ok) {
            const qJson = await attemptQRes.json();
            rawQuestions = Array.isArray(qJson.data)
              ? qJson.data
              : Array.isArray(qJson)
              ? qJson
              : [];
          }
        }
      }
    }
  } catch (err) {
    console.error('Error loading attempt detail:', err);
    return NextResponse.json(
      { success: false, message: 'Internal server error.' },
      { status: 500 }
    );
  }

  // 3. Normalize into unified DetailedAttemptReport
  const report = normalizeDetailedAttempt({
    ...rawAttempt,
    questions: rawQuestions.length > 0 ? rawQuestions : rawAttempt.questions,
  });

  return NextResponse.json({
    success: true,
    data: report,
  });
}
