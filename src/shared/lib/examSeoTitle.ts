/**
 * Reads well and stays unique in search results: keeps the real exam title
 * first, adds department, course and year context only when it fits, and
 * never builds strings like "Electrical & Exam Exam".
 *
 * Pure functions only, so the rules are unit-testable.
 */

/** Long enough for the full real title in nearly every case, short enough to read. */
export const MAX_EXAM_SEO_TITLE = 62;

const SEPARATOR = " - ";
const ANSWER_SUFFIX = " with Answers";

export interface ExamSeoTitleInput {
  /** Official exam title from the backend. */
  title: string;
  departmentName?: string | null;
  courseName?: string | null;
  year?: string | null;
}

/** One space between words, no edge spaces. */
function collapse(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * Removes words that appear twice in a row ("Model  Exam Exam" -> "Model Exam")
 * and normalises the department name the same way the page shows it.
 */
export function cleanExamPhrase(value: string): string {
  const words = collapse(value).split(" ").filter(Boolean);
  const kept: string[] = [];
  for (const word of words) {
    const previous = kept[kept.length - 1];
    if (previous && previous.toLowerCase() === word.toLowerCase()) continue;
    kept.push(word);
  }
  return kept.join(" ");
}

function cleanDepartment(value: string): string {
  return cleanExamPhrase(
    value
      .replace(/^Life Long Learning/i, "Lifelong Learning")
      .replace(/\s+and\s+/gi, " & ")
      .replace(/\s*\/\s*/g, " & "),
  );
}

/** True when `part` already appears in `text` as whole words (case-insensitive). */
function containsPart(text: string, part: string): boolean {
  if (!part) return true;
  const normalize = (value: string) => ` ${value.toLowerCase().replace(/[^a-z0-9 ]+/g, " ").replace(/\s+/g, " ").trim()} `;
  return normalize(text).includes(normalize(part));
}

/** Join without repeating a word that the left side already ends with. */
function join(left: string, right: string): string {
  const next = collapse(right);
  if (!left) return next;
  if (!next) return left;
  const leftWords = left.toLowerCase().split(" ");
  const rightWords = next.toLowerCase().split(" ");
  // "Exam" after "Exit Exam" would read "Exam Exam"; drop the repeated tail words.
  let start = 0;
  while (start < rightWords.length && leftWords[leftWords.length - 1 - start] === rightWords[start]) {
    start += 1;
  }
  const trimmed = next.split(" ").slice(start).join(" ");
  return trimmed ? `${left}${SEPARATOR}${trimmed}` : left;
}

/** Cut at a word boundary and mark the cut, so the title never ends mid-word. */
export function trimExamTitle(value: string, max = MAX_EXAM_SEO_TITLE): string {
  const text = collapse(value);
  if (text.length <= max) return text;
  const sliced = text.slice(0, max - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const cut = lastSpace > max * 0.6 ? sliced.slice(0, lastSpace) : sliced;
  return `${cut.trimEnd()}…`;
}

/**
 * Builds the exam page title. Order of preference:
 * title + department + course + year, then shorter mixes, then the title alone.
 * The real exam words always survive; context is added only when it fits.
 */
export function buildExamSeoTitle({
  title,
  departmentName,
  courseName,
  year,
}: ExamSeoTitleInput): string {
  const examTitle = cleanExamPhrase(title) || "Exam";
  const department = cleanDepartment(departmentName ?? "");
  const course = cleanExamPhrase(courseName ?? "");
  const academicYear = cleanExamPhrase(year ?? "");

  const context: string[] = [];
  if (department && !containsPart(examTitle, department)) context.push(department);
  if (course && !containsPart(examTitle, course)) context.push(course);
  if (academicYear && !containsPart(examTitle, academicYear)) context.push(academicYear);

  // Most specific first, then drop one context piece at a time, then the title alone.
  const order = [
    context,
    context.filter((part) => part !== course),
    context.filter((part) => part !== academicYear),
    context.filter((part) => part !== department),
    course || academicYear ? [course || academicYear] : [],
    [],
  ];

  for (const parts of order) {
    const candidate = parts.reduce((text, part) => join(text, part), examTitle);
    if (candidate.length <= MAX_EXAM_SEO_TITLE) return candidate;
  }

  return trimExamTitle(examTitle);
}

/** Adds "with Answers" only when the result still reads and fits. */
export function withAnswersSuffix(title: string): string {
  if (/answer/i.test(title)) return title;
  const next = `${title}${ANSWER_SUFFIX}`;
  return next.length <= MAX_EXAM_SEO_TITLE ? next : title;
}

/**
 * When two exams in one department share a title, number them by id order:
 * "Accounting & Finance Model Exam (Part 1)", "(Part 2)".
 * Titles stay unique and readable without showing raw ids on most pages.
 */
export function disambiguateExamTitle(
  title: string,
  id: string,
  siblings: { id: string; title: string }[],
): string {
  const sameTitle = siblings
    .filter((sibling) => sibling.title.toLowerCase() === title.toLowerCase())
    .map((sibling) => sibling.id)
    .concat(id)
    .sort((a, b) => {
      const left = Number(a);
      const right = Number(b);
      if (Number.isFinite(left) && Number.isFinite(right)) return left - right;
      return a.localeCompare(b);
    });
  const unique = [...new Set(sameTitle)];
  if (unique.length < 2) return title;
  const position = unique.indexOf(id);
  return `${title} (Part ${position >= 0 ? position + 1 : unique.length})`;
}
