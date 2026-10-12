import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRouteExcluded,
  validateFeedbackSubmission,
  sanitizeString,
  REFERENCE_TESTIMONIALS,
  addFeedbackSubmission,
  getAllFeedbackSubmissions,
  getApprovedPublicTestimonials,
  moderateFeedbackItem,
  checkRateLimit,
} from '../../lib/feedbackService.ts';

test('isRouteExcluded bails out on all active exam and authentication paths', () => {
  // Active exams / critical attempt runners MUST be excluded
  assert.equal(isRouteExcluded('/exam/123'), true);
  assert.equal(isRouteExcluded('/exam'), true);
  assert.equal(isRouteExcluded('/student/exam/456'), true);
  assert.equal(isRouteExcluded('/student/exam/456/real-exam'), true);
  assert.equal(isRouteExcluded('/real-exam/789'), true);
  assert.equal(isRouteExcluded('/real-exam'), true);
  assert.equal(isRouteExcluded('/attempts/12'), true);

  // Auth and onboarding workflows MUST be excluded
  assert.equal(isRouteExcluded('/login'), true);
  assert.equal(isRouteExcluded('/register'), true);
  assert.equal(isRouteExcluded('/auth/google/callback'), true);
  assert.equal(isRouteExcluded('/forgot-password'), true);
  assert.equal(isRouteExcluded('/reset-password'), true);
  assert.equal(isRouteExcluded('/verify-email'), true);
  assert.equal(isRouteExcluded('/onboarding'), true);
  assert.equal(isRouteExcluded('/onboarding/profile'), true);

  // Public & hub routes MUST be permitted
  assert.equal(isRouteExcluded('/'), false);
  assert.equal(isRouteExcluded('/about'), false);
  assert.equal(isRouteExcluded('/pricing'), false);
  assert.equal(isRouteExcluded('/exams'), false);
  assert.equal(isRouteExcluded('/student/dashboard'), false);
  assert.equal(isRouteExcluded('/student/profile'), false);
  assert.equal(isRouteExcluded('/blog'), false);
});

test('REFERENCE_TESTIMONIALS contains verified canonical students only', () => {
  assert.equal(REFERENCE_TESTIMONIALS.length, 3);

  const salah = REFERENCE_TESTIMONIALS.find((t) => t.student_name === 'Salah Mo');
  assert.ok(salah, 'Salah Mo testimonial must exist');
  assert.equal(salah.course_or_exam, 'Exit Exam');
  assert.equal(salah.rating, 5);

  const isayas = REFERENCE_TESTIMONIALS.find((t) => t.student_name === 'Isayas Mo');
  assert.ok(isayas, 'Isayas Mo testimonial must exist');
  assert.equal(isayas.course_or_exam, 'Grade 8');
  assert.equal(isayas.rating, 5);

  const dame = REFERENCE_TESTIMONIALS.find((t) => t.student_name === 'Dame');
  assert.ok(dame, 'Dame testimonial must exist');
  assert.equal(dame.course_or_exam, 'GAT');
  assert.equal(dame.rating, 4);
});

test('validateFeedbackSubmission validates star ratings (1 to 5)', () => {
  const invalidLow = validateFeedbackSubmission({
    rating: 0,
    category: 'Exit Exam',
    message: 'This is a valid long feedback message.',
    consent_to_publish: true,
  });
  assert.equal(invalidLow.valid, false);
  assert.ok(invalidLow.errors.rating);

  const invalidHigh = validateFeedbackSubmission({
    rating: 6,
    category: 'Exit Exam',
    message: 'This is a valid long feedback message.',
    consent_to_publish: true,
  });
  assert.equal(invalidHigh.valid, false);
  assert.ok(invalidHigh.errors.rating);

  const valid = validateFeedbackSubmission({
    rating: 5,
    category: 'Exit Exam',
    message: 'This is a valid long feedback message.',
    consent_to_publish: true,
  });
  assert.equal(valid.valid, true);
  if (!valid.sanitized) throw new Error('Expected valid.sanitized');
  assert.equal(valid.sanitized.rating, 5);
});

test('validateFeedbackSubmission enforces minimum and maximum feedback message length', () => {
  // Too short (< 15 chars)
  const tooShort = validateFeedbackSubmission({
    rating: 4,
    category: 'GAT',
    message: 'Good app!',
    consent_to_publish: true,
  });
  assert.equal(tooShort.valid, false);
  assert.ok(tooShort.errors.message);

  // Too long (> 600 chars)
  const tooLong = validateFeedbackSubmission({
    rating: 4,
    category: 'GAT',
    message: 'a'.repeat(601),
    consent_to_publish: true,
  });
  assert.equal(tooLong.valid, false);
  assert.ok(tooLong.errors.message);

  // Valid length
  const valid = validateFeedbackSubmission({
    rating: 4,
    category: 'GAT',
    message: 'Ofijan helped me practice questions with great pacing and clarity.',
    consent_to_publish: true,
  });
  assert.equal(valid.valid, true);
  if (!valid.sanitized) throw new Error('Expected valid.sanitized');
  assert.equal(valid.sanitized.message.length > 15, true);
});

test('sanitizeString strips malicious HTML tags', () => {
  const dirty = '<script>alert("hack")</script><b>Great platform!</b>';
  const clean = sanitizeString(dirty, 100);
  assert.equal(clean, 'alert("hack")Great platform!');
});

test('addFeedbackSubmission keeps submissions pending moderation by default', () => {
  const submission = {
    rating: 5,
    category: 'Exit Exam',
    message: 'Passed my exit exam with flying colors thanks to Ofijan practice mode!',
    display_name: 'Test Student',
    consent_to_publish: true,
  };

  const saved = addFeedbackSubmission(submission, 'student_123');
  assert.equal(saved.is_approved, false, 'New submissions must be unapproved by default');
  assert.equal(saved.student_name, 'Test Student');
  assert.equal(saved.course_or_exam, 'Exit Exam');

  // Verify it does NOT appear in public approved testimonials
  const publicApproved = getApprovedPublicTestimonials();
  assert.ok(!publicApproved.some((item) => item.id === saved.id));

  // Admin approves it
  const approved = moderateFeedbackItem(saved.id, 'approve');
  assert.equal(approved?.is_approved, true);

  // Now it appears in public approved testimonials
  const publicApprovedAfter = getApprovedPublicTestimonials();
  assert.ok(publicApprovedAfter.some((item) => item.id === saved.id));
});

test('checkRateLimit throttles burst submissions', () => {
  const testIp = '192.168.1.100';
  assert.equal(checkRateLimit(testIp, 2, 60_000), true);
  assert.equal(checkRateLimit(testIp, 2, 60_000), true);
  // Third request exceeds the limit of 2
  assert.equal(checkRateLimit(testIp, 2, 60_000), false);
});
