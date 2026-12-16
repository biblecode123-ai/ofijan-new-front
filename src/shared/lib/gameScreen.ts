/**
 * Display helpers for the quiz game screen. Pure functions, no React, so they
 * run under node:test. They only read the game's state; scoring, checking and
 * submitting stay in the page and in gamingScore.ts.
 */

export type SegmentState = 'correct' | 'wrong' | 'unknown' | 'current' | 'todo';

type Verdict = 'correct' | 'wrong' | 'unknown';

/**
 * One progress segment per question: how it went if answered, 'current' for
 * the question on screen (unless already answered), 'todo' otherwise.
 */
export function answerSegments(
  questionIds: number[],
  verdicts: Record<number, { verdict: Verdict } | undefined>,
  currentIndex: number,
): SegmentState[] {
  return questionIds.map((id, i) => {
    const v = verdicts[id]?.verdict;
    if (v) return v;
    return i === currentIndex ? 'current' : 'todo';
  });
}

/** Tally of answered questions by verdict. */
export function verdictTally(segments: SegmentState[]): { correct: number; wrong: number; unknown: number; answered: number } {
  let correct = 0;
  let wrong = 0;
  let unknown = 0;
  for (const s of segments) {
    if (s === 'correct') correct += 1;
    else if (s === 'wrong') wrong += 1;
    else if (s === 'unknown') unknown += 1;
  }
  return { correct, wrong, unknown, answered: correct + wrong + unknown };
}

const norm = (s: unknown) => String(s ?? '').replace(/\s+/g, ' ').trim().toLowerCase();

/**
 * The index of the option whose text matches `answer` (spacing and case
 * ignored), or -1. Used to mark the right answer in the list after a wrong
 * pick, only when the server's text matches one option exactly.
 */
export function matchOptionIndex(answer: string | null | undefined, options: string[]): number {
  const a = norm(answer);
  if (!a) return -1;
  const hits = options.reduce<number[]>((acc, o, i) => (norm(o) === a ? [...acc, i] : acc), []);
  return hits.length === 1 ? hits[0] : -1;
}

/** "A", "B", ... for option rows (past "Z" it falls back to numbers). */
export function optionKey(index: number): string {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

/**
 * Map a pressed key to an option index: letters a–z or digits 1–9.
 * Returns -1 when the key picks nothing among `count` options.
 */
export function optionIndexForKey(key: string, count: number): number {
  if (key.length !== 1) return -1;
  const k = key.toLowerCase();
  let i = -1;
  if (k >= 'a' && k <= 'z') i = k.charCodeAt(0) - 97;
  else if (k >= '1' && k <= '9') i = Number(k) - 1;
  return i >= 0 && i < count ? i : -1;
}
