/**
 * Navbar link lists and the small rules the Navbar uses to draw them.
 *
 * The signed-in Premium navbar used to put eight links plus the profile chip
 * in one row from 768px up, so the row overflowed and wrapped. Links are now
 * grouped: a few exam links stay in the bar and the personal study tools sit
 * under one "My Study" menu.
 *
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

export interface NavGroup {
  label: string;
  links: NavLink[];
}

/** Always-visible links in the bar for signed-in Premium students. */
export const PREMIUM_PRIMARY_LINKS: NavLink[] = [
  { label: 'Home', path: '/', icon: 'home' },
  { label: 'Exit Exam', path: '/exams/exit-exam', icon: 'exitExam' },
  { label: 'GAT', path: '/exams/gat', icon: 'gat' },
  { label: 'Quizzes', path: '/quizzes', icon: 'quizzes' },
  { label: 'Quiz Hub', path: '/quiz-hub', icon: 'quizzes' },
];

/** Personal study tools, grouped under one menu for Premium students. */
export const PREMIUM_STUDY_GROUP: NavGroup = {
  label: 'My Study',
  links: [
    { label: 'Study Plan', path: '/student/study-plan', icon: 'studyPlan', description: 'Your daily plan to exam day' },
    { label: 'Notes', path: '/short-notes', icon: 'notes', description: 'Short notes by course' },
    { label: 'Blueprint', path: '/student/blueprint', icon: 'blueprint', description: 'What the exam covers' },
    { label: 'My Performance', path: '/student/performance', icon: 'performance', description: 'Scores and weak topics' },
    { label: 'My Learning', path: '/student/learning', icon: 'performance', description: 'What you fixed and what to study next' },
  ],
};

/** Links for visitors and signed-in students without Premium. */
export const PUBLIC_PRIMARY_LINKS: NavLink[] = [
  { label: 'Home', path: '/', icon: 'home' },
  { label: 'Blueprint', path: '/blueprint', icon: 'blueprint' },
  { label: 'Exit Exam', path: '/exams/exit-exam', icon: 'exitExam' },
  { label: 'GAT', path: '/exams/gat', icon: 'gat' },
  { label: 'Universities', path: '/student/universities', icon: 'universities' },
  { label: 'Quizzes', path: '/quizzes', icon: 'quizzes' },
  { label: 'Quiz Hub', path: '/quiz-hub', icon: 'quizzes' },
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

/** True when any link in the group is the current page. */
export function isNavGroupActive(pathname: string | null | undefined, group: NavGroup): boolean {
  return group.links.some((link) => isNavLinkActive(pathname, link.path));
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
