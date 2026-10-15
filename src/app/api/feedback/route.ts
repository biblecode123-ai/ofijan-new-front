import { NextRequest, NextResponse } from 'next/server';
import {
  validateFeedbackSubmission,
  checkRateLimit,
  addFeedbackSubmission,
  getApprovedPublicTestimonials,
} from '@shared/lib/feedbackService';
import { BACKEND_URL } from '@shared/lib/config';

export const dynamic = 'force-dynamic';

export async function GET() {
  const testimonials = getApprovedPublicTestimonials();
  return NextResponse.json({
    success: true,
    data: testimonials,
  });
}

export async function POST(req: NextRequest) {
  // 1. Rate limiting by IP or Forwarded header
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

  // 2. Parse & validate body
  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { success: false, message: 'Invalid JSON payload.' },
      { status: 400 }
    );
  }

  const validation = validateFeedbackSubmission(body);
  if (!validation.valid || !validation.sanitized) {
    return NextResponse.json(
      { success: false, errors: validation.errors },
      { status: 422 }
    );
  }

  const { rating, category, message, display_name, consent_to_publish } =
    validation.sanitized;

  // 3. Optional remote sync with Laravel backend if user is authenticated
  const authHeader = req.headers.get('authorization');
  let remoteSynced = false;

  if (authHeader) {
    try {
      const remoteRes = await fetch(`${BACKEND_URL}/api/v1/student/testimonials`, {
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
        }),
      });
      if (remoteRes.ok) {
        remoteSynced = true;
      }
    } catch {
      // Remote sync failure does not block local recording
    }
  }

  // 4. Save in local moderation store (defaults to is_approved: false)
  const saved = addFeedbackSubmission(
    {
      rating,
      category,
      message,
      display_name,
      consent_to_publish,
    }
  );

  return NextResponse.json(
    {
      success: true,
      message:
        'Thank you! Your feedback has been received and will be reviewed before publishing.',
      data: {
        id: saved.id,
        status: 'pending',
        remoteSynced,
      },
    },
    { status: 201 }
  );
}
