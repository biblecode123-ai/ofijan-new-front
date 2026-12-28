import 'server-only';
import { BACKEND_URL } from '@shared/lib/config';

export type PastPaperDepartment = {
  department_id: number;
  department_name: string;
  department_slug: string;
  sets: number;
  questions: number;
  free_questions: number;
  premium_questions: number;
  years_ec: [number, number];
};

export type PastPaperSetSummary = {
  id: number;
  slug: string;
  title: string;
  department_id: number;
  department_name: string | null;
  year_ec: number;
  year_gc: string | null;
  variant: string | null;
  question_count: number;
  free_count: number;
  premium_count: number;
  updated_at: string | null;
};

export type PastPaperQuestion = {
  number: number;
  is_free: boolean;
  locked: boolean;
  text: string | null;
  options: { label: string; text: string }[] | null;
  images: { url: string; width: number | null; height: number | null }[];
};

export type PastPaperSet = PastPaperSetSummary & {
  access: { premium: boolean; reason: string | null };
  questions: PastPaperQuestion[];
};

const API = `${BACKEND_URL}/api/v1`;
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://ofijan.com';

async function get<T>(path: string, revalidate = 60): Promise<T | null> {
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 10000);
    const res = await fetch(`${API}${path}`, {
      signal: controller.signal,
      headers: { Accept: 'application/json' },
      next: { revalidate, tags: ['past-papers'] },
    });
    clearTimeout(timer);
    if (!res.ok) return null;
    const json = await res.json();
    return (json?.data ?? null) as T | null;
  } catch {
    return null;
  }
}

export const fetchPastPaperDepartments = () => get<PastPaperDepartment[]>('/past-papers/departments');
export const fetchPastPaperSets = (departmentId?: number, revalidate?: number) =>
  get<PastPaperSetSummary[]>(`/past-papers${departmentId ? `?department_id=${departmentId}` : ''}`, revalidate);
export const fetchPastPaperSet = (slug: string) => get<PastPaperSet>(`/past-papers/${encodeURIComponent(slug)}`);

export const departmentPath = (d: { department_id: number; department_slug?: string; department_name?: string | null }) =>
  `/past-papers/department/${d.department_id}-${d.department_slug ?? slugify(d.department_name ?? '')}`;

export function slugify(s: string) {
  return s.toLowerCase().replace(/&/g, ' and ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
}
