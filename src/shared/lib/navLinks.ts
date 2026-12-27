/**
 * Navbar link lists and the small rules the Navbar uses to draw them.
 * Pure data and functions only (no React) so they are unit-testable.
 */

export type NavIconKey =
  | 'home'
  | 'exitExam'
  | 'gat'
  | 'quizzes'
  | 'blueprint'
  | 'studyPlan'
  | 'notes'
  | 'performance'
  | 'universities';

export interface NavLink {
  label: string;
  path: string;
  icon: NavIconKey;
  /** One short line shown under the label inside menus. */
  description?: string;
}

/** Always-visible links in the bar for signed-in Premium students. */
export const PREMIUM_PRIMARY_LINKS: NavLink[] = [
  { label: 'Home', path: '/', icon: 'home' },
  { label: 'Exit Exam', path: '/exams/exit-exam', icon: 'exitExam' },
  { label: 'NGAT', path: '/exams/gat', icon: 'gat' },
  { label: 'Universities', path: '/student/universities', icon: 'universities' },
  { label: 'Quizzes', path: '/quiz-hub', icon: 'quizzes' },
];

/** Personal study tools shown as independent top-level links for Premium students. */
export const PREMIUM_STUDY_LINKS: NavLink[] = [
  { label: 'Study Plan', path: '/student/study-plan', icon: 'studyPlan' },
  { label: 'Blueprint', path: '/student/blueprint', icon: 'blueprint' },
  { label: 'My Performance', path: '/student/performance', icon: 'performance' },
];

/** Links for visitors and signed-in students without Premium. */
export const PUBLIC_PRIMARY_LINKS: NavLink[] = [
  { label: 'Home', path: '/', icon: 'home' },
  { label: 'Blueprint', path: '/blueprint', icon: 'blueprint' },
  { label: 'Exit Exam', path: '/exams/exit-exam', icon: 'exitExam' },
  { label: 'NGAT', path: '/exams/gat', icon: 'gat' },
  { label: 'Universities', path: '/student/universities', icon: 'universities' },
  { label: 'Quizzes', path: '/quiz-hub', icon: 'quizzes' },
];

/**
 * True when `linkPath` is the current page or a page under it, so
 * /exams/exit-exam/nursing still marks "Exit Exam". Home only matches itself.
 */
export function isNavLinkActive(pathname: string | null | undefined, linkPath: string): boolean {
  if (!pathname) return false;
  const current = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname;
  if (linkPath === '/') return current === '/';
  return current === linkPath || current.startsWith(`${linkPath}/`);
}

/** First word of a name for the compact profile button ("Adugna Regesa" -> "Adugna"). */
export function firstName(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim();
  if (!trimmed) return '';
  return trimmed.split(/\s+/)[0];
}

/** One letter for the avatar fallback. */
export function avatarInitial(name: string | null | undefined): string {
  const trimmed = (name ?? '').trim();
  return trimmed ? trimmed.charAt(0).toUpperCase() : 'U';
}
