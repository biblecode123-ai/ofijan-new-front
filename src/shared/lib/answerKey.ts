/**
 * Answer-key resolution helpers shared by the exam runners (public test mode,
 * student study mode...). Pure functions only — no imports — so they can be
 * unit-tested directly under node:test.
 *
 * The authenticated questions payload strips `is_correct` and `answer`
 * entirely, so -1 ("unknown") is a normal outcome and must NEVER be turned
 * into a fabricated key (that is what made every unresolvable answer read as
 * option A / index 0).
 */

/** The backend's truthy spellings of `question_options.is_correct`. */
export const isCorrectOption = (opt: unknown): boolean => {
  if (!opt || typeof opt !== 'object') return false;
  const flag = (opt as { is_correct?: unknown }).is_correct;
  return flag === true || flag === 1 || flag === '1' || String(flag).toLowerCase() === 'true';
};

/** Display text of an option payload entry (object or plain string). */
export const optionText = (opt: unknown): string => {
  if (typeof opt === 'string') return opt;
  if (opt && typeof opt === 'object') {
    const o = opt as { option_text?: unknown; text?: unknown; label?: unknown; value?: unknown };
    return String(o.option_text ?? o.text ?? o.label ?? o.value ?? '');
  }
  return String(opt ?? '');
};

/**
 * Resolve an answer key to a 0-based option index.
 *
 * Accepts an index, an option's text, a bare letter ("B") or the backend's
 * labelled form ("B. Some option text"). Returns -1 when nothing resolves —
 * a missing key must NEVER be reported as option A (index 0).
 */
export const parseCorrectAnswerIndex = (rawAnswer: unknown, options: string[]): number => {
  if (rawAnswer === undefined || rawAnswer === null || rawAnswer === '') return -1;

  const inRange = (i: number) => (Number.isInteger(i) && i >= 0 && i < options.length ? i : -1);

  if (typeof rawAnswer === 'number') return inRange(rawAnswer);

  if (typeof rawAnswer === 'object') {
    // Some payloads ship the correct option object itself instead of a string.
    const text = optionText(rawAnswer);
    if (!text) return -1;
    rawAnswer = text;
  }

  if (typeof rawAnswer !== 'string') return -1;

  const trimmed = rawAnswer.trim();
  const normalized = trimmed.toLowerCase();
  if (!normalized) return -1;

  const byText = (text: string) =>
    options.findIndex((opt) => String(opt ?? '').trim().toLowerCase() === text.trim().toLowerCase());

  // Numeric index stored as a string: "2"
  if (/^\d+$/.test(normalized)) return inRange(Number(normalized));

  // The whole string is an option's text: "Start loading dose of MgSO4"
  const wholeText = byText(trimmed);
  if (wholeText >= 0) return wholeText;

  // "Option C" / "option c" with nothing after it
  const optPrefix = normalized.match(/^option\s*\(?\s*([a-j])\s*\)?$/);
  if (optPrefix) return inRange('abcdefghij'.indexOf(optPrefix[1]));

  // Labelled answer: "A", "(b)", "A. Kegel's exercise", "D) Start loading..."
  const labelMatch = normalized.match(/^(?:option\s*)?\(?([a-j])\)?(\s*[.):\-]\s*|\s+)(.*)$/);
  if (labelMatch) {
    const trailing = (labelMatch[3] || '').trim();
    if (trailing) {
      const trailingIndex = byText(trailing);
      if (trailingIndex >= 0) return trailingIndex;
      // Whitespace-only separation with text that matches no option ("A cat")
      // is free text that merely starts with a letter — never fall back to the
      // letter. A punctuation separator ("A. …") is an explicit label and may.
      if (!/[.):\-]/.test(labelMatch[2])) return -1;
    }
    return inRange('abcdefghij'.indexOf(labelMatch[1]));
  }

  // Bare letter: "a"
  if (/^[a-j]$/.test(normalized)) return inRange('abcdefghij'.indexOf(normalized));

  return -1;
};

/** A raw question payload entry, whichever wrapper it happens to arrive in. */
export type RawQuestionShape = {
  id?: number;
  options?: unknown;
  answer?: unknown;
  correct_answer?: unknown;
  correctAnswer?: unknown;
  question?: RawQuestionShape;
  [key: string]: unknown;
};

/**
 * Which option is correct for a raw question payload — or -1 when the payload
 * carries no key at all. Checks `is_correct` flags first, then every `answer`
 * field shape the API ships. Callers must treat -1 as "unknown" instead of
 * defaulting to option A.
 */
export const resolveCorrectIndex = (q: unknown, qItem: unknown, options: string[]): number => {
  const question = (q ?? {}) as RawQuestionShape;
  const wrapper = (qItem ?? {}) as RawQuestionShape;
  const rawOptions = question.options ?? wrapper.options ?? [];
  if (Array.isArray(rawOptions)) {
    const flagged = rawOptions.findIndex(isCorrectOption);
    if (flagged >= 0) return flagged;
  }
  for (const candidate of [
    question.answer,
    wrapper.answer,
    question.correct_answer,
    wrapper.correct_answer,
    question.correctAnswer,
  ]) {
    const idx = parseCorrectAnswerIndex(candidate, options);
    if (idx >= 0) return idx;
  }
  return -1;
};

/**
 * Safely extract an array of questions from any backend response shape:
 * - Direct array: [ ... ]
 * - Object with questions: { questions: [ ... ] }
 * - Object with data.questions: { data: { questions: [ ... ] } }
 * - Object with data as array: { data: [ ... ] }
 * - Object with nested data.data: { data: { data: [ ... ] } }
 * - Object with exam.questions: { exam: { questions: [ ... ] } }
 * - Object with exam_questions: { exam_questions: [ ... ] }
 * - Object with data.exam_questions: { data: { exam_questions: [ ... ] } }
 */
export const extractQuestionsArray = (payload: unknown): any[] => {
  if (!payload || typeof payload !== 'object') return [];
  if (Array.isArray(payload)) return payload;
  const obj = payload as Record<string, any>;
  if (Array.isArray(obj.questions)) return obj.questions;
  if (obj.data && typeof obj.data === 'object') {
    if (Array.isArray(obj.data.questions)) return obj.data.questions;
    if (Array.isArray(obj.data.data)) return obj.data.data;
    if (Array.isArray(obj.data.exam_questions)) return obj.data.exam_questions;
    if (Array.isArray(obj.data)) return obj.data;
  }
  if (obj.exam && typeof obj.exam === 'object' && Array.isArray(obj.exam.questions)) {
    return obj.exam.questions;
  }
  if (Array.isArray(obj.exam_questions)) return obj.exam_questions;
  return [];
};
