/**
 * Feedback & Testimonials Service
 *
 * Handles validation, sanitization, rate-limiting, and persistence
 * for student feedback and testimonials.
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
];

export function isRouteExcluded(pathname: string): boolean {
  if (!pathname) return false;
  return EXCLUDED_ROUTE_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

export interface FeedbackValidationResult {
  valid: boolean;
  errors: Record<string, string>;
  sanitized?: FeedbackSubmissionInput;
}

/** Supported exam categories in Ofijan */
export const SUPPORTED_EXAM_CATEGORIES = [
  'Exit Exam',
  'GAT',
  'COC',
  'Grade 8',
  'Grade 12 Natural',
  'Grade 12 Social',
  'Freshman',
  'Job Exam',
  'Other',
] as const;

/** Canonical verified reference testimonials */
export const REFERENCE_TESTIMONIALS: TestimonialItem[] = [
  {
    id: 1,
    student_name: 'Salah Mo',
    course_or_exam: 'Exit Exam',
    testimonial:
      'This platform helped me prepare for my exit exam efficiently. The practice questions were very close to the actual exam!',
    rating: 5,
    is_approved: true,
    is_featured: true,
    consent_to_publish: true,
    created_at: '2026-09-19T08:47:47.000Z',
  },
  {
    id: 2,
    student_name: 'Isayas Mo',
    course_or_exam: 'Grade 8',
    testimonial:
      'I improved my Grade 8 scores significantly after using the study materials and practice exams here. Highly recommended!',
    rating: 5,
    is_approved: true,
    is_featured: true,
    consent_to_publish: true,
    created_at: '2026-09-19T08:47:47.000Z',
  },
  {
    id: 3,
    student_name: 'Dame',
    course_or_exam: 'GAT',
    testimonial:
      'Great variety of exams and the gaming mode makes studying fun. My confidence has grown a lot since I started practicing here.',
    rating: 4,
    is_approved: true,
    is_featured: true,
    consent_to_publish: true,
    created_at: '2026-09-19T08:47:47.000Z',
  },
];

/** Basic sanitization to strip dangerous tags and normalize strings */
export function sanitizeString(input: string, maxLength: number): string {
  if (!input || typeof input !== 'string') return '';
  return input
    .replace(/<[^>]*>/g, '') // remove HTML tags
    .replace(/[^\w\s.,!?'"()\-–—:@/&]/g, '') // strip uncommon control characters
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
  } else if (
    !SUPPORTED_EXAM_CATEGORIES.includes(categoryRaw as any) &&
    categoryRaw.length > 50
  ) {
    errors.category = 'Invalid exam category.';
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
  const consent = Boolean(raw.consent_to_publish);
  if (raw.consent_to_publish !== undefined && typeof raw.consent_to_publish !== 'boolean') {
    errors.consent_to_publish = 'Consent must be a boolean.';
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

/** In-memory store for feedback submissions awaiting moderation */
const localFeedbackStore: TestimonialItem[] = [...REFERENCE_TESTIMONIALS];

export function addFeedbackSubmission(
  submission: FeedbackSubmissionInput,
  studentId?: string | number
): TestimonialItem {
  const item: TestimonialItem = {
    id: `fb_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    student_name: submission.display_name || 'Anonymous Student',
    course_or_exam: submission.category,
    testimonial: submission.message,
    rating: submission.rating,
    is_approved: false, // Pending moderation by default!
    is_featured: false,
    consent_to_publish: submission.consent_to_publish,
    created_at: new Date().toISOString(),
    student_id: studentId || null,
  };

  localFeedbackStore.unshift(item);
  return item;
}

export function getAllFeedbackSubmissions(): TestimonialItem[] {
  return [...localFeedbackStore];
}

export function getApprovedPublicTestimonials(): TestimonialItem[] {
  return localFeedbackStore.filter((item) => item.is_approved && item.consent_to_publish);
}

export function moderateFeedbackItem(
  id: string | number,
  action: 'approve' | 'reject' | 'feature' | 'unfeature',
  updatedName?: string
): TestimonialItem | null {
  const item = localFeedbackStore.find((t) => String(t.id) === String(id));
  if (!item) return null;

  if (action === 'approve') {
    item.is_approved = true;
  } else if (action === 'reject') {
    item.is_approved = false;
  } else if (action === 'feature') {
    item.is_approved = true;
    item.is_featured = true;
  } else if (action === 'unfeature') {
    item.is_featured = false;
  }

  if (updatedName && updatedName.trim()) {
    item.student_name = sanitizeString(updatedName, 50);
  }

  item.updated_at = new Date().toISOString();
  return item;
}
