import { NextRequest, NextResponse } from 'next/server';
import { validateFeedbackSubmission, checkRateLimit } from '@shared/lib/feedbackService';
import { toPublicTestimonials } from '@shared/lib/publicTestimonials';
import { BACKEND_URL } from '@shared/lib/config';

/**
 * "Share your story" API for the testimonial popup.
 *
 * GET  → approved reviews from the backend, filtered to the Exit Exam and
 *        GAT (featured first). No fixed fallback reviews.
 * POST → forwards the student's review to the backend
 *        (POST /api/v1/student/testimonials), which stores it as pending
 *        until an admin approves it. The student must be logged in.
 *
 * Earlier versions kept submissions in this server's memory, which lost
 * them on every restart and never reached the homepage.
 */

export const dynamic = 'force-dynamic';

const TIMEOUT_MS = 15_000;

export async function GET() {
  try {
    const res = await fetch(
      `${BACKEND_URL}/api/v1/testimonials/published?per_page=20&featured_first=1`,
      {
        headers: { Accept: 'application/json' },
        next: { revalidate: 300 },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      }
    );
    if (!res.ok) throw new Error(`backend ${res.status}`);
    const json = (await res.json()) as { data?: unknown };
    return NextResponse.json({ success: true, data: toPublicTestimonials(json.data, 10) });
  } catch {
    // An empty list makes the popup open on the form instead of showing reviews.
    return NextResponse.json({ success: true, data: [] });
  }
}

export async function POST(req: NextRequest) {
  const ip =
    req.headers.get('x-forwarded-for')?.split(',')[0].trim() ||
    req.headers.get('x-real-ip') ||
    'anonymous';

  if (!checkRateLimit(ip, 5, 60_000)) {
    return NextResponse.json(
      { success: false, message: 'Too many submissions. Please wait a minute before trying again.' },
      { status: 429 }
    );
  }

  const authHeader = req.headers.get('authorization');
  if (!authHeader || !/^Bearer\s+\S+/.test(authHeader)) {
    return NextResponse.json(
      { success: false, message: 'Please log in to share your review.' },
      { status: 401 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ success: false, message: 'Invalid JSON payload.' }, { status: 400 });
  }

  const validation = validateFeedbackSubmission(body);
  if (!validation.valid || !validation.sanitized) {
    return NextResponse.json({ success: false, errors: validation.errors }, { status: 422 });
  }

  const { rating, category, message, display_name } = validation.sanitized;

  let remote: Response;
  try {
    remote = await fetch(`${BACKEND_URL}/api/v1/student/testimonials`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        Authorization: authHeader,
      },
      body: JSON.stringify({
        testimonial: message,
        rating,
        course_or_exam: category,
        // The name the student chose to show; no name means "Anonymous".
        ...(display_name ? { student_name: display_name } : { is_anonymous: true }),
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return NextResponse.json(
      { success: false, message: 'We could not reach Ofijan right now. Please try again in a moment.' },
      { status: 502 }
    );
  }

  if (remote.status === 401) {
    return NextResponse.json(
      { success: false, message: 'Your session has ended. Please log in again to share your review.' },
      { status: 401 }
    );
  }
  if (remote.status === 403) {
    return NextResponse.json(
      { success: false, message: 'Only student accounts can share a review.' },
      { status: 403 }
    );
  }
  if (remote.status === 422) {
    const json = (await remote.json().catch(() => ({}))) as { errors?: Record<string, unknown> };
    const errors: Record<string, string> = {};
    for (const [key, value] of Object.entries(json.errors ?? {})) {
      errors[key] = Array.isArray(value) ? String(value[0]) : String(value);
    }
    return NextResponse.json(
      {
        success: false,
        errors: Object.keys(errors).length ? errors : { _general: 'Please check your review and try again.' },
      },
      { status: 422 }
    );
  }
  if (!remote.ok) {
    return NextResponse.json(
      { success: false, message: 'Your review could not be saved. Please try again later.' },
      { status: 502 }
    );
  }

  return NextResponse.json(
    {
      success: true,
      message: 'Thank you! Your review was received and will appear after our team checks it.',
      data: { status: 'pending' },
    },
    { status: 201 }
  );
}
