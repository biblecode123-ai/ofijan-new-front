/**
 * Exit exam pages by academic year: "/exams/exit-exam/2016" (every
 * department's 2016 E.C. exams) and "/exams/exit-exam/{department}/2016"
 * (one department's 2016 E.C. exams).
 *
 * Students search with the year ("accounting exit exam 2016", "exit exam
 * 2017 questions and answers"). These pages exist only for years in which
 * Ofijan really has exams for the department, so nothing here invents a
 * paper or a year.
 *
 * Pure (no React, no server-only imports) so it can be unit tested.
 */

import { academicYearKey, formatAcademicYearLabel } from "./academicYear.ts";

/** The national university exit exam was first held in 2015 E.C. (2022/23 G.C.). */
export const FIRST_EXIT_EXAM_YEAR = 2015;

/**
 * Ethiopian-calendar year for a date. The Ethiopian year starts on
 * Meskerem 1, which is September 11 (September 12 before a Gregorian leap
 * year); September 11 is close enough for choosing which years to list.
 */
export function ethiopianYear(date: Date = new Date()): number {
  const year = date.getUTCFullYear();
  const newYear = Date.UTC(year, 8, 11);
  return date.getTime() >= newYear ? year - 7 : year - 8;
}

/**
 * Exam year keys that can have a page: four digits, from the first exit exam
 * to the current Ethiopian year. Licensure exams from 2012/2013 and labels
 * that are really Gregorian years ("2022", "2024") are left out.
 */
export function isExitExamYear(year: number | string, now: Date = new Date()): boolean {
  const text = String(year).trim();
  if (!/^\d{4}$/.test(text)) return false;
  const n = Number(text);
  return n >= FIRST_EXIT_EXAM_YEAR && n <= ethiopianYear(now);
}

/** The Gregorian academic year an Ethiopian year covers: 2016 -> "2023/24". */
export function gregorianSpan(year: number | string): string {
  const n = Number(year);
  return `${n + 7}/${String((n + 8) % 100).padStart(2, "0")}`;
}

/** "2016 E.C." */
export function yearLabel(year: number | string): string {
  return formatAcademicYearLabel(String(year));
}

export function yearHubPath(year: number | string): string {
  return `/exams/exit-exam/${year}`;
}

export function departmentYearPath(departmentPath: string, year: number | string): string {
  return `${departmentPath.replace(/\/+$/, "")}/${year}`;
}

/** Year key for an exam label ("2016", "2016 E.C.", "2016/17" -> "2016"), or null. */
export function examYearKey(label: string | null | undefined, now: Date = new Date()): string | null {
  const key = academicYearKey(label);
  return key !== null && isExitExamYear(key, now) ? key : null;
}

export interface YearGroup<T> {
  /** "2016" */
  year: string;
  exams: T[];
}

/**
 * Exams grouped by exit exam year, newest year first. Exams with no year, or
 * a year outside the exit exam range, are left out; the department page
 * still lists them under "Other exams".
 */
export function groupExamsByExitYear<T extends { year: string | null }>(
  exams: T[],
  now: Date = new Date(),
): YearGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const exam of exams) {
    const key = examYearKey(exam.year, now);
    if (key === null) continue;
    groups.set(key, [...(groups.get(key) ?? []), exam]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => Number(b) - Number(a))
    .map(([year, list]) => ({ year, exams: list }));
}

/** The exams of one exit exam year. */
export function examsForYear<T extends { year: string | null }>(
  exams: T[],
  year: string,
  now: Date = new Date(),
): T[] {
  return exams.filter((exam) => examYearKey(exam.year, now) === year);
}

/** "2015–2018 E.C." for a set of year keys, or "" when there are none. */
export function yearRangeLabel(years: string[]): string {
  const sorted = [...new Set(years)].map(Number).filter(Number.isFinite).sort((a, b) => a - b);
  if (sorted.length === 0) return "";
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  return first === last ? `${first} E.C.` : `${first}–${last} E.C.`;
}

/**
 * Department name for a search title: the long "A / B / C" names and
 * "and" spelled out make most titles too long for a results page.
 */
export function compactDepartmentName(name: string): string {
  return name
    .replace(/\s*\/\s*Business Management$/i, "")
    .replace(/^Life Long Learning/i, "Lifelong Learning")
    .replace(/\s*\/\s*/g, " & ")
    .replace(/\s+and\s+/gi, " & ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Longest title that fits about 55 characters, before " | Ofijan" is added. */
const MAX_TITLE = 55;

/** "Accounting & Finance Exit Exam 2016 E.C. Questions" (as much as fits). */
export function departmentYearTitle(name: string, year: string): string {
  const n = compactDepartmentName(name);
  const candidates = [
    `${n} Exit Exam ${year} E.C. Questions and Answers`,
    `${n} Exit Exam ${year} E.C. Questions & Answers`,
    `${n} Exit Exam ${year} E.C. Questions`,
    `${n} Exit Exam ${year} E.C.`,
    `${n} Exit Exam ${year}`,
  ];
  const fit = candidates.find((t) => t.length <= MAX_TITLE);
  if (fit) return fit;
  const suffix = ` Exit Exam ${year}`;
  const room = MAX_TITLE - suffix.length - 1;
  const cut = n.slice(0, room);
  const lastSpace = cut.lastIndexOf(" ");
  return `${(lastSpace > 10 ? cut.slice(0, lastSpace) : cut).trim()}…${suffix}`;
}

function freeSentence(examCount: number, freeCount: number): string {
  if (freeCount <= 0) return examCount === 1 ? "It is part of Ofijan Premium." : "They are part of Ofijan Premium.";
  if (freeCount >= examCount) return examCount === 1 ? "It is free to practise." : "All of them are free to practise.";
  return `${freeCount} ${freeCount === 1 ? "is" : "are"} free to practise, and the rest are part of Ofijan Premium.`;
}

export interface YearFaq {
  question: string;
  answer: string;
}

/**
 * FAQs for one department's year page. Every count comes from the exams the
 * page lists; nothing claims a paper is official unless its own title says so.
 */
export function departmentYearFaqs({
  name,
  year,
  examCount,
  freeCount,
  otherYears,
}: {
  name: string;
  year: string;
  examCount: number;
  freeCount: number;
  otherYears: string[];
}): YearFaq[] {
  const label = yearLabel(year);
  const others = otherYears.filter((y) => y !== year).sort((a, b) => Number(b) - Number(a));
  const faqs: YearFaq[] = [
    {
      question: `Where can I find the ${name} exit exam ${year} questions and answers?`,
      answer: `Ofijan has ${examCount} ${name} exam${examCount === 1 ? "" : "s"} from ${label} (${gregorianSpan(year)} G.C.), listed on this page. Each question has its correct answer, and most have an explanation. ${freeSentence(examCount, freeCount)}`,
    },
    {
      question: `Is the ${label} ${name} exam the real national exit exam?`,
      answer:
        "Each exam's title says what it is. Some titles name the national exit exam or the Ministry of Education; others name a university or say model, mock or practice. Ofijan lists both under the year they were set for, so check the title before you start.",
    },
    {
      question: `How can I use the ${label} ${name} exams to prepare?`,
      answer: `Use the available papers to practise under timed conditions, review the answers and explanations, and check your university or the relevant examination authority for the current pass requirements.`,
    },
  ];
  if (others.length > 0) {
    faqs.push({
      question: `Does Ofijan have ${name} exit exams from other years?`,
      answer: `Yes. Ofijan also has ${name} exams from ${others.map((y) => yearLabel(y)).join(", ")}. Each year has its own page, linked below.`,
    });
  }
  return faqs;
}
