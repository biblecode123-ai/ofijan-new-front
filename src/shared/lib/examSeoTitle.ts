/**
 * The <title> of an exam page: the exam's own name, shortened only where that
 * loses nothing a student searches by.
 *
 * The old rule replaced long names with "{department} Model Exam", so a
 * networking exam was titled "Computer Science Model Exam" and several exams
 * of one department shared a title.
 *
 * Pure, so it can be unit tested.
 */
const MAX_LENGTH = 50; // " | Ofijan" is added after it.

interface ExamTitleParts {
  title: string;
  departmentName?: string | null;
  courseName?: string | null;
  year?: string | null;
  /** The page shows sample questions with their answers. */
  hasAnswers?: boolean;
}

const tidy = (value: string) =>
  value
    .replace(/\s+/g, " ")
    .replace(/\s+([,.:;])/g, "$1")
    .replace(/^[\s\-–—:,.]+|[\s\-–—:,.]+$/g, "")
    .trim();

/** Shorter wording with the same meaning, tried in this order until the name fits. */
const SHORTENERS: ((title: string) => string)[] = [
  (t) => t.replace(/\((?:\d+\s+)?(?:questions?|mcqs?)[^)]*\)/gi, " "),
  (t) => t.replace(/\bexaminations?\b/gi, "Exam"),
  (t) => t.replace(/\b(comprehensive|advanced|official)\s+/gi, ""),
  (t) => t.replace(/\band\b/gi, "&"),
  (t) => t.replace(/^(?:the\s+)?ethiopian?\s+(?:national\s+)?/i, ""),
];

export function examSeoTitle({ title, departmentName, courseName, year, hasAnswers }: ExamTitleParts): string {
  let name = tidy(title);
  for (const shorten of SHORTENERS) {
    if (name.length <= MAX_LENGTH) break;
    name = tidy(shorten(name));
  }

  if (name.length > MAX_LENGTH) {
    const cut = name.slice(0, MAX_LENGTH - 1);
    const lastSpace = cut.lastIndexOf(" ");
    return `${(lastSpace > 30 ? cut.slice(0, lastSpace) : cut).replace(/[\s\-–—:,&(]+$/, "")}…`;
  }

  // Add context only while all of it fits.
  const has = (value: string) => name.toLowerCase().includes(value.toLowerCase());
  const add = (value: string) => {
    if (name.length + value.length <= MAX_LENGTH) name += value;
  };
  const cleanYear = year?.trim() ?? "";
  if (cleanYear && !has(cleanYear) && !/\b(?:19|20)\d{2}\b/.test(name)) add(` ${cleanYear}`);
  if (departmentName?.trim() && !has(departmentName.trim())) add(` - ${tidy(departmentName)}`);
  if (courseName?.trim() && !has(courseName.trim())) add(` - ${tidy(courseName)}`);
  if (hasAnswers && !has("answer")) add(" with Answers");
  return name.charAt(0).toUpperCase() + name.slice(1);
}
