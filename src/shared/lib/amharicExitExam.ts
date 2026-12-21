/**
 * Amharic wording for exit exam pages, so searches typed in Amharic or in a
 * mix of Amharic and English ("accounting የመውጫ ፈተና", "የ2016 የመውጫ ፈተና")
 * find the matching page. Department names stay in English, the way students
 * type them. A native speaker should check new wording before it ships.
 */

/** "exit exam" */
export const EXIT_EXAM_AM = "የመውጫ ፈተና";
/** "questions and answers" */
export const QUESTIONS_AND_ANSWERS_AM = "ጥያቄዎችና መልሶች";
/** "blueprint", as students write it */
export const BLUEPRINT_AM = "ብሉፕሪንት";

/** "2016" -> "2016 ዓ.ም." (Ethiopian calendar year). */
export function amharicYear(year: string): string {
  return `${year} ዓ.ም.`;
}

/** "Accounting and Finance የመውጫ ፈተና ጥያቄዎችና መልሶች" */
export function amharicDepartmentHeading(name: string): string {
  return `${name} ${EXIT_EXAM_AM} ${QUESTIONS_AND_ANSWERS_AM}`;
}

/** "Accounting and Finance የ2016 ዓ.ም. የመውጫ ፈተና ጥያቄዎችና መልሶች" */
export function amharicDepartmentYearHeading(name: string, year: string): string {
  return `${name} የ${amharicYear(year)} ${EXIT_EXAM_AM} ${QUESTIONS_AND_ANSWERS_AM}`;
}

/** "የ2016 ዓ.ም. የመውጫ ፈተና ጥያቄዎችና መልሶች" */
export function amharicYearHeading(year: string): string {
  return `የ${amharicYear(year)} ${EXIT_EXAM_AM} ${QUESTIONS_AND_ANSWERS_AM}`;
}

/** "የ2016 ዓ.ም. የመውጫ ፈተና" (short label for links) */
export function amharicYearLabel(year: string): string {
  return `የ${amharicYear(year)} ${EXIT_EXAM_AM}`;
}

/** "Accounting and Finance የመውጫ ፈተና ብሉፕሪንት" */
export function amharicBlueprintHeading(name: string): string {
  return `${name} ${EXIT_EXAM_AM} ${BLUEPRINT_AM}`;
}

/** "የመውጫ ፈተና ብሉፕሪንት በትምህርት ክፍል" (exit exam blueprints by department) */
export const BLUEPRINT_HUB_AM = `${EXIT_EXAM_AM} ${BLUEPRINT_AM} በትምህርት ክፍል`;

export function amharicDepartmentKeywords(name: string): string[] {
  return [`${name} ${EXIT_EXAM_AM}`, amharicDepartmentHeading(name)];
}

export function amharicDepartmentYearKeywords(name: string, year: string): string[] {
  return [`${name} ${EXIT_EXAM_AM} ${year}`, `${name} የ${year} ${EXIT_EXAM_AM}`];
}

export function amharicYearKeywords(year: string): string[] {
  return [`የ${year} ${EXIT_EXAM_AM}`, `${EXIT_EXAM_AM} ${year}`, amharicYearHeading(year)];
}

export function amharicBlueprintKeywords(name?: string): string[] {
  return name
    ? [amharicBlueprintHeading(name), `${name} ${BLUEPRINT_AM}`]
    : [`${EXIT_EXAM_AM} ${BLUEPRINT_AM}`, BLUEPRINT_HUB_AM];
}

/** Tailwind classes for a line of Amharic text (Ethiopic font). */
export const AMHARIC_TEXT_CLASS = "font-[family-name:var(--font-ethiopic)]";
