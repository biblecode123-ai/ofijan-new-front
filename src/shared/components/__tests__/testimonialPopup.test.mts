import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  isRouteExcluded,
  validateFeedbackSubmission,
  sanitizeString,
  checkRateLimit,
  fromBackendTestimonial,
  SUPPORTED_EXAM_CATEGORIES,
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

test('reviews can only be about the Exit Exam or the GAT', () => {
  assert.deepEqual([...SUPPORTED_EXAM_CATEGORIES], ['Exit Exam', 'GAT']);

  const offTopic = validateFeedbackSubmission({
    rating: 5,
    category: 'Grade 8',
    message: 'This is a valid long feedback message.',
    consent_to_publish: true,
  });
  assert.equal(offTopic.valid, false);
  assert.ok(offTopic.errors.category);
});

test('a review is only accepted when the student agrees to publication', () => {
  const base = { rating: 5, category: 'Exit Exam', message: 'This is a valid long feedback message.' };
  assert.equal(validateFeedbackSubmission({ ...base }).valid, false);
  assert.equal(validateFeedbackSubmission({ ...base, consent_to_publish: false }).valid, false);
  assert.equal(validateFeedbackSubmission({ ...base, consent_to_publish: 'yes' }).valid, false);
  assert.equal(validateFeedbackSubmission({ ...base, consent_to_publish: true }).valid, true);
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

test('sanitizeString keeps Amharic text', () => {
  assert.equal(sanitizeString('ኦፊጃን በጣም ጠቃሚ ነው።', 100), 'ኦፊጃን በጣም ጠቃሚ ነው።');
});

test('fromBackendTestimonial maps the backend resource for the admin panel', () => {
  const item = fromBackendTestimonial({
    id: 7,
    student_name: 'Hana',
    course_or_exam: 'GAT',
    testimonial: 'Helpful practice for the GAT.',
    rating: 4,
    is_approved: false,
    is_featured: false,
    created_at: '2026-12-01T10:00:00Z',
  });
  assert.equal(item.id, 7);
  assert.equal(item.student_name, 'Hana');
  assert.equal(item.is_approved, false);
  assert.equal(item.rating, 4);
});

test('checkRateLimit throttles burst submissions', () => {
  const testIp = '192.168.1.100';
  assert.equal(checkRateLimit(testIp, 2, 60_000), true);
  assert.equal(checkRateLimit(testIp, 2, 60_000), true);
  // Third request exceeds the limit of 2
  assert.equal(checkRateLimit(testIp, 2, 60_000), false);
});
