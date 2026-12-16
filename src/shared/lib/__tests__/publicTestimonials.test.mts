import { test } from 'node:test';
import assert from 'node:assert/strict';
import { classifyReviewExam, toPublicTestimonials } from '../publicTestimonials.ts';

test('classifyReviewExam keeps only Exit Exam and GAT/NGAT reviews', () => {
  assert.equal(classifyReviewExam('Exit Exam'), 'Exit Exam');
  assert.equal(classifyReviewExam('exit-exam'), 'Exit Exam');
  assert.equal(classifyReviewExam('University Exit Exam 2026'), 'Exit Exam');
  assert.equal(classifyReviewExam('GAT'), 'GAT');
  assert.equal(classifyReviewExam('NGAT'), 'GAT');
  assert.equal(classifyReviewExam('Graduate Admission Test'), 'GAT');
  assert.equal(classifyReviewExam('Grade 8'), null);
  assert.equal(classifyReviewExam('COC'), null);
  assert.equal(classifyReviewExam('Grade 12 Natural'), null);
  assert.equal(classifyReviewExam(''), null);
  assert.equal(classifyReviewExam(null), null);
  // "gate" or "category" must not count as GAT
  assert.equal(classifyReviewExam('Gate exam'), null);
});

const rows = [
  { id: 1, student_name: 'Salah mo', course_or_exam: 'Exit Exam', testimonial: 'This platform helped me prepare for my exit exam efficiently.', rating: 5, is_approved: true, is_featured: false },
  { id: 2, student_name: 'isayas mo', course_or_exam: 'Grade 8', testimonial: 'I improved my Grade 8 scores significantly here.', rating: 5, is_approved: true },
  { id: 3, student_name: 'dame', course_or_exam: 'GAT', testimonial: 'Great variety of exams for GAT practice every day.', rating: 4, is_approved: true, is_featured: true },
  { id: 4, student_name: 'Pending', course_or_exam: 'Exit Exam', testimonial: 'Not approved yet so it must stay hidden.', rating: 5, is_approved: false },
  { id: 1, student_name: 'Duplicate', course_or_exam: 'Exit Exam', testimonial: 'Same id as the first row, dropped.', rating: 5 },
  { id: 5, student_name: '', course_or_exam: 'NGAT', testimonial: 'ጥሩ የመለማመጃ ጥያቄዎች አሉት።', rating: null },
  { id: 6, course_or_exam: 'Exit Exam', testimonial: 'short' },
];

test('toPublicTestimonials drops off-topic, unapproved, duplicate and empty rows', () => {
  const out = toPublicTestimonials(rows, 10);
  assert.deepEqual(out.map((t) => t.id), ['3', '1', '5']);
  assert.ok(!out.some((t) => t.testimony.includes('Grade 8')));
});

test('toPublicTestimonials puts featured first and respects the limit', () => {
  const out = toPublicTestimonials(rows, 2);
  assert.equal(out.length, 2);
  assert.equal(out[0].id, '3');
  assert.equal(out[0].isFeatured, true);
});

test('toPublicTestimonials never invents a rating and keeps Amharic text', () => {
  const amharic = toPublicTestimonials(rows, 10).find((t) => t.id === '5');
  assert.ok(amharic);
  assert.equal(amharic.rating, null);
  assert.equal(amharic.exam, 'GAT');
  assert.equal(amharic.studentName, 'Ofijan student');
  assert.match(amharic.testimony, /ጥሩ/);
});

test('toPublicTestimonials handles bad input', () => {
  assert.deepEqual(toPublicTestimonials(undefined), []);
  assert.deepEqual(toPublicTestimonials({}), []);
  assert.deepEqual(toPublicTestimonials([null, 3, 'x']), []);
});
