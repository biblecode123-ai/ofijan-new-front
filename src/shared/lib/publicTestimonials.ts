/**
 * Public student reviews ("What our students say").
 *
 * The backend (`GET /v1/testimonials/published`) returns every approved
 * testimonial, whatever exam the student wrote it about. Ofijan only serves
 * the University Exit Exam and the Graduate Admission Test (GAT, also called
 * NGAT), so only reviews tagged with one of those two exams are shown.
 *
 * Nothing here invents content: no fallback reviews, names or ratings. When
 * there are no matching reviews the caller shows an invitation instead.
 */

export type PublicReviewExam = 'Exit Exam' | 'GAT';

export interface PublicTestimonial {
  id: string;
  studentName: string;
  exam: PublicReviewExam;
  testimony: string;
  /** 1–5 as the student gave it, or null when the record has no rating. */
  rating: number | null;
  isFeatured: boolean;
}

/** Exams a student can choose when sharing a review. */
export const REVIEW_EXAM_OPTIONS: readonly PublicReviewExam[] = ['Exit Exam', 'GAT'];

/**
 * Map a free-text `course_or_exam` value to one of the two exams Ofijan
 * serves, or null when it is about something else (Grade 8, COC, …).
 */
export function classifyReviewExam(value: unknown): PublicReviewExam | null {
  if (typeof value !== 'string') return null;
  const text = value.toLowerCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ').trim();
  if (!text) return null;
  if (/\bexit\b/.test(text)) return 'Exit Exam';
  if (/\bn?gat\b/.test(text) || text.includes('graduate admission')) return 'GAT';
  return null;
}

function cleanText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/\s+/g, ' ').trim() : '';
}

function toRating(value: unknown): number | null {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 1) return null;
  return Math.min(5, Math.round(n));
}

function toBool(value: unknown): boolean {
  return value === true || value === 1 || value === '1' || value === 'true';
}

/**
 * Turn raw backend rows into display-ready reviews about the Exit Exam or
 * GAT. Featured reviews come first, then the backend's own order (newest
 * first). Rows without text, duplicate ids and off-topic rows are dropped.
 */
export function toPublicTestimonials(raw: unknown, limit = 3): PublicTestimonial[] {
  if (!Array.isArray(raw)) return [];

  const seen = new Set<string>();
  const items: PublicTestimonial[] = [];

  raw.forEach((row, index) => {
    if (!row || typeof row !== 'object') return;
    const item = row as Record<string, unknown>;

    const exam = classifyReviewExam(item.course_or_exam ?? item.exam ?? item.title);
    if (!exam) return;

    const testimony = cleanText(item.testimonial ?? item.testimony ?? item.content ?? item.message);
    if (testimony.length < 10) return;

    // Unapproved rows must never reach the public page, even if an endpoint
    // returns them by mistake.
    if (item.is_approved !== undefined && !toBool(item.is_approved)) return;

    const id = item.id !== undefined && item.id !== null ? String(item.id) : `row-${index}`;
    if (seen.has(id)) return;
    seen.add(id);

    items.push({
      id,
      studentName: cleanText(item.student_name ?? item.name) || 'Ofijan student',
      exam,
      testimony,
      rating: toRating(item.rating),
      isFeatured: toBool(item.is_featured),
    });
  });

  // Stable sort: featured first, otherwise keep the backend's order.
  const ordered = items
    .map((item, i) => ({ item, i }))
    .sort((a, b) => Number(b.item.isFeatured) - Number(a.item.isFeatured) || a.i - b.i)
    .map(({ item }) => item);

  return ordered.slice(0, Math.max(0, limit));
}
