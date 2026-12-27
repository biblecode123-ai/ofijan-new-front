/**
 * Chooses the one real question shown on the homepage. Pure (no React, no
 * server-only imports) so the rules can be unit tested.
 */

export interface HomeSampleOption {
  label: string;
  text: string;
  isCorrect: boolean;
}

export interface HomeSampleQuestion {
  question: string;
  options: HomeSampleOption[];
  explanation: string | null;
}

const MAX_QUESTION_LENGTH = 200;
const MAX_OPTION_LENGTH = 80;
const MAX_EXPLANATION_LENGTH = 320;

/** Markup, formulas and picture references need the full question renderer. */
const NEEDS_RICH_RENDERING = /<[a-z/!]|&[a-z#0-9]+;|\$|\\[a-z([]|!\[|https?:|\b(figure|diagram|table|graph|image|passage|picture)\b/i;

const isPlain = (text: string) => !NEEDS_RICH_RENDERING.test(text);

/** The first question that reads well as short, plain text on a small phone. */
export function pickHomeQuestion<T extends HomeSampleQuestion>(questions: T[]): T | null {
  return (
    questions.find(
      (q) =>
        q.question.length <= MAX_QUESTION_LENGTH &&
        isPlain(q.question) &&
        q.options.length >= 3 &&
        q.options.length <= 5 &&
        q.options.every((o) => o.text.length <= MAX_OPTION_LENGTH && isPlain(o.text)) &&
        q.options.filter((o) => o.isCorrect).length === 1,
    ) ?? null
  );
}

/** The explanation when it is short and plain enough to show, otherwise null. */
export function homeExplanation(explanation: string | null): string | null {
  if (!explanation || !isPlain(explanation)) return null;
  return explanation.length <= MAX_EXPLANATION_LENGTH ? explanation : null;
}
