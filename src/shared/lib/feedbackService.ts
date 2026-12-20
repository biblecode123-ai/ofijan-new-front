/**
 * Feedback & Testimonials Service
 *
 * Validation, sanitization and rate-limiting for the "Share your story"
 * form. Reviews are stored and moderated by the Laravel backend
 * (student_testimonials table); this module keeps no copies of its own, so
 * nothing is lost on restart and every app instance sees the same data.
 */

export interface TestimonialItem {
  id: number | string;
  student_name: string;
  course_or_exam: string;
  testimonial: string;
  rating: number;
  is_approved: boolean;
  is_featured?: boolean;
  consent_to_publish: boolean;
  created_at: string;
  updated_at?: string;
  student_id?: number | string | null;
}

export interface FeedbackSubmissionInput {
  rating: number;
  category: string;
  message: string;
  display_name?: string;
  consent_to_publish: boolean;
  student_id?: number | string;
}

// Excluded paths where popup MUST NEVER appear automatically
export const EXCLUDED_ROUTE_PREFIXES = [
  '/exam',
  '/student/exam',
  '/real-exam',
  '/attempts',
  '/login',
  '/register',
  '/auth',
  '/forgot-password',
  '/reset-password',
  '/verify-email',
  '/onboarding',
  // Live quiz show: stream stage screen and phone game.
  '/live',
  '/play',
];

export function isRouteExcluded(pathname: string): boolean {
  if (!pathname) return false;
  // The league live board runs on TikTok streams.
  if (/^\/leagues\/[^/]+\/live\/?$/.test(pathname)) return true;
  return EXCLUDED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export interface FeedbackValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized?: FeedbackSubmissionInput;
}

/** Exams a student can write a review about: Ofijan serves only these two. */
export const SUPPORTED_EXAM_CATEGORIES = ['Exit Exam', 'GAT'] as const;

/**
 * Map a backend testimonial row (StudentTestimonialResource) to the shape
 * the admin moderation panel uses. `consent_to_publish` is true because the
 * form only submits a review after the student agrees to publication.
 */
export function fromBackendTestimonial(raw: Record<string, unknown>): TestimonialItem {
  return {
    id: raw.id as number | string,
    student_name: String(raw.student_name || 'Anonymous student'),
    course_or_exam: String(raw.course_or_exam || ''),
    testimonial: String(raw.testimonial || ''),
    rating: Number(raw.rating) || 0,
    is_approved: Boolean(raw.is_approved),
    is_featured: Boolean(raw.is_featured),
    consent_to_publish: true,
    created_at: String(raw.created_at || ''),
    updated_at: raw.updated_at ? String(raw.updated_at) : undefined,
  };
}

/** Basic sanitization to strip dangerous tags and normalize strings */
export function sanitizeString(input: string, maxLength: number): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '') // remove HTML tags
    .replace(/[^\p{L}\p{M}\p{N}\s.,!?'"()\-–—:@/&።፣፤፥፦፧]/gu, '') // keep letters in any script (Amharic too), drop symbols and control characters
    .trim()
    .slice(0, maxLength);
}

/** Validate feedback submission */
export function validateFeedbackSubmission(
  input: unknown
): FeedbackValidationResult {
  const errors: Record<string, string> = {};

  if (!input || typeof input !== 'object') {
    return { valid: false, errors: { _general: 'Invalid payload.' } };
  }

  const raw = input as Record<string, unknown>;

  // 1. Rating validation (1 to 5)
  const rating = Number(raw.rating);
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
    errors.rating = 'Rating must be an integer between 1 and 5 stars.';
  }

  // 2. Category validation
  const categoryRaw = typeof raw.category === 'string' ? raw.category.trim() : '';
  if (!categoryRaw) {
    errors.category = 'Please select an exam category.';
  } else if (!(SUPPORTED_EXAM_CATEGORIES as readonly string[]).includes(categoryRaw)) {
    errors.category = 'Please choose the Exit Exam or the GAT.';
  }

  // 3. Message validation (min 15 chars, max 600 chars)
  const messageRaw = typeof raw.message === 'string' ? raw.message.trim() : '';
  if (!messageRaw) {
    errors.message = 'Please provide your written feedback.';
  } else if (messageRaw.length < 15) {
    errors.message = 'Feedback must be at least 15 characters long.';
  } else if (messageRaw.length > 600) {
    errors.message = 'Feedback cannot exceed 600 characters.';
  }

  // 4. Publication consent
  // A review is only sent for publication when the student agrees to it.
  const consent = raw.consent_to_publish === true;
  if (!consent) {
    errors.consent_to_publish = 'Please agree that Ofijan may publish your review.';
  }

  // 5. Display name (optional, max 50 chars)
  const displayNameRaw =
    typeof raw.display_name === 'string' ? raw.display_name.trim() : '';
  if (displayNameRaw.length > 50) {
    errors.display_name = 'Display name cannot exceed 50 characters.';
  }

  if (Object.keys(errors).length > 0) {
    return { valid: false, errors };
  }

  return {
    valid: true,
    errors: {},
    sanitized: {
      rating,
      category: sanitizeString(categoryRaw, 50),
      message: sanitizeString(messageRaw, 600),
      display_name: displayNameRaw ? sanitizeString(displayNameRaw, 50) : undefined,
      consent_to_publish: consent,
      student_id: raw.student_id ? String(raw.student_id) : undefined,
    },
  };
}

/** Rate limiter in memory for submissions (keyed by IP or identifier) */
const submissionTimestamps = new Map<string, number[]>();

export function checkRateLimit(key: string, maxRequests = 3, windowMs = 60_000): boolean {
  const now = Date.now();
  const times = submissionTimestamps.get(key) || [];
  const recent = times.filter((t) => now - t < windowMs);

  if (recent.length >= maxRequests) {
    return false; // Rate limit exceeded
  }

  recent.push(now);
  submissionTimestamps.set(key, recent);
  return true;
}
