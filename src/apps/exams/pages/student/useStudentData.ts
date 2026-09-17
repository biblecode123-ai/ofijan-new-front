"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import { EXAM_CATEGORY_LIST } from '@shared/lib/examCategories';
import { universitiesStore } from '@shared/hooks/useUniversities';
import { departmentsStore, type DepartmentItem } from '@shared/hooks/useDepartments';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';

export type StudentFormData = {
  name: string;
  email: string;
  phone: string;
  telegramId: string;
  department: string;
  university: string;
  departmentId: number | string | null;
  universityId: number | string | null;
  preferredCategories: string[];
};

export type DashboardStats = {
  member_since: string;
  total_exams: number;
  gaming_points: number;
  current_rank: number;
};

export type Department = {
  id: number | string;
  name: string;
  exam_category_id?: number | string | null;
  [key: string]: unknown;
};

export type University = { id: number | string; name: string };
export type Category = { id: number; name: string };

// Single-source-of-truth fallback: the shared exam-categories module (same
// list the navbar/footer/tabs use). Previously this was an invented ad-hoc
// name list that drifted from every other surface.
const DEFAULT_CATEGORIES: string[] = EXAM_CATEGORY_LIST.map((c) => c.name);

/** "2026-07-01T00:00:00.000000Z" -> "Jul 2026" */
function formatMemberSince(iso?: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
}

export function useStudentData() {
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
  const [lastActivityAt, setLastActivityAt] = useState<string | null>(null);
  const [formData, setFormData] = useState<StudentFormData>({
    name: '', email: '', phone: '', telegramId: '',
    department: '', university: '',
    departmentId: null, universityId: null,
    preferredCategories: [],
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [staleUniv, setStaleUniv] = useState(false);
  const [univReselectDismissed, setUnivReselectDismissed] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('univ_reselect_dismissed') === '1',
  );
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const deptResolvedRef = useRef(false);

  useEffect(() => {
    const fetchData = async () => {
      let savedUnivValue = '';
      let savedDeptId: number | string | null = null;
      let savedUnivId: number | string | null = null;
      try {
        const [profileRes, dashRes] = await Promise.allSettled([
          apiClient.student.getProfile(),
          apiClient.student.getDashboard(),
        ]);

        let accountCreatedAt = '';

        if (profileRes.status === 'fulfilled') {
          const data = profileRes.value.data;
          if (data) {
            const userData = data.user || data;
            accountCreatedAt = userData.created_at || '';
            const deptVal = typeof userData.department === 'string' ? userData.department : userData.department?.name || userData.department_name || userData.department_id || '';
            const univVal = typeof userData.university === 'string' ? userData.university : userData.university?.name || userData.university_name || userData.university_id || '';
            savedUnivValue = univVal;
            savedDeptId = userData.department_id ?? userData.department?.id ?? null;
            savedUnivId = userData.university_id ?? userData.university?.id ?? null;
            setFormData({
              name: userData.name || '', email: userData.email || '',
              phone: userData.phone_number || '', telegramId: userData.telegram_username || '',
              department: deptVal, university: univVal,
              departmentId: savedDeptId, universityId: savedUnivId,
              preferredCategories: userData.student_exam_preferences || [],
            });
          }
        }

        // The dashboard endpoint returns a FLAT payload (total_exams_taken,
        // current_rank, activity_summary.last_activity_at, …). Accept both the
        // flat shape and any { stats } / { data } wrapper so the numbers shown
        // on the profile are the real backend values, never fake defaults.
        if (dashRes.status === 'fulfilled') {
          const raw = (dashRes.value || {}) as any;
          const stats = raw.stats || raw.data || raw;
          setDashboardStats({
            member_since: stats.member_since || formatMemberSince(accountCreatedAt) || '',
            total_exams: Number(stats.total_exams_taken ?? stats.total_exams ?? stats.totalExamsTaken ?? 0),
            gaming_points: Number(stats.gaming_points ?? stats.gamingPoints ?? 0),
            current_rank: Number(stats.current_rank ?? stats.rank ?? 0),
          });
          const lastActivity =
            stats.activity_summary?.last_activity_at ||
            raw.activity_summary?.last_activity_at ||
            raw.last_activity_at ||
            raw.last_login_at ||
            null;
          if (lastActivity) setLastActivityAt(lastActivity);
        }

        // Best-effort last activity for the security card (never blocks the page).
        apiClient.student.getActivitySummary()
          .then((r: any) => {
            const ts = r?.data?.last_activity_at || r?.last_activity_at || null;
            if (ts) setLastActivityAt(ts);
          })
          .catch(() => { /* fallback already handled */ });

        // Shared runtime store: same list every other category surface uses.
        const catList = await examCategoriesStore.load();
        setCategories(catList.map((c) => ({ id: c.id, name: c.name })));

        // Shared runtime list (module cache + TTL + focus revalidation):
        // identical data the profile dropdown would fetch directly, but
        // deduplicated across surfaces and refreshed on return-to-tab.
        try {
          const univList = await universitiesStore.load();
          const list = univList.filter((u) => u.name);
          setUniversities(list);
          // On API failure the store serves its bundled fallback list — the
          // saved university can't be validated against that (it isn't in the
          // static list), so keep the saved value untouched, matching the old
          // catch-and-skip behavior.
          if (savedUnivValue && !universitiesStore.snapshot().isFallback) {
            const saved = list.find(
              (u: any) =>
                String(u.name) === String(savedUnivValue) ||
                String(u.id) === String(savedUnivValue) ||
                (savedUnivId != null && String(u.id) === String(savedUnivId)),
            );
            if (saved) {
              setFormData((prev) => ({ ...prev, university: saved.name, universityId: saved.id }));
            } else if (list.length > 0) {
              setStaleUniv(true);
              setFormData((prev) => ({ ...prev, university: '', universityId: null }));
            }
          }
        } catch { /* Universities fetch failed */ }
      } catch { /* Profile fetch failed */ }
      finally { setIsLoading(false); }
    };
    fetchData();
  }, []);

  const allCategories = categories.length > 0 ? categories.map(c => c.name) : DEFAULT_CATEGORIES;

  const handleCategoryToggle = (category: string) => {
    setFormData(prev => ({
      ...prev,
      preferredCategories: prev.preferredCategories.includes(category)
        ? prev.preferredCategories.filter(c => c !== category)
        : [...prev.preferredCategories, category],
    }));
  };

  const activeDeptCategory = useMemo(() => {
    if (formData.preferredCategories.length !== 1) return null;
    return categories.find((c) => c.name === formData.preferredCategories[0]) ?? null;
  }, [formData.preferredCategories, categories]);

  // Category-filtered department loading.
  //
  // NOTE: the former standalone <CategoryFilteredDepartmentPicker> component
  // (removed in 1a89d90 when registration stopped collecting department) is
  // superseded by this hook + <AcademicInfoForm> pairing: exactly one selected
  // preferred category filters the department list, and the saved department is
  // re-validated against it. If another surface ever needs a category-filtered
  // department picker, reuse/extract this pairing instead of recreating one.
  // Category-filtered department loading, backed by the shared runtime
  // department store (fetched once at module level, filtered client-side —
  // switching the preferred category no longer refetches, and TTL/focus
  // revalidation keeps the list fresh alongside every other surface).
  useEffect(() => {
    let cancelled = false;
    setDepartmentsLoading(true);
    const apply = (list: DepartmentItem[]) => {
      if (cancelled) return;
      const filtered =
        activeDeptCategory == null
          ? list
          : list.filter((d) => String(d.exam_category_id ?? '') === String(activeDeptCategory.id));
      // '' (the subscribe replay's empty pre-first-load state) means "still
      // loading" — only a real load result (success or fallback) settles it.
      if (list.length === 0 && departmentsStore.snapshot().isLoading) return;
      setDepartments(filtered);
      setFormData((prev) => {
        if (
          (prev.departmentId != null || prev.department) &&
          !filtered.some((d) => String(d.id) === String(prev.departmentId) || String(d.name) === String(prev.department))
        ) {
          return { ...prev, department: '', departmentId: null };
        }
        return prev;
      });
      setDepartmentsLoading(false);
    };

    const unsubscribe = departmentsStore.subscribe((state) => apply(state.data));
    // load() never rejects (failure resolves with the fallback or []), so
    // apply() covers both success and failure paths.
    departmentsStore.load().then(apply);

    return () => { cancelled = true; unsubscribe(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeptCategory?.id]);

  useEffect(() => {
    if (deptResolvedRef.current || departments.length === 0) return;
    const savedId = formData.departmentId;
    const savedName = formData.department;
    if (savedId == null && !savedName) return;
    const saved = departments.find(
      (d) => String(d.id) === String(savedId) || String(d.name) === String(savedName),
    );
    if (!saved) return;
    deptResolvedRef.current = true;
    setFormData((prev) => ({ ...prev, department: saved.name, departmentId: saved.id }));
  }, [departments, formData.department, formData.departmentId]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.student.updateProfile({
        name: formData.name, email: formData.email,
        phone_number: formData.phone, telegram_username: formData.telegramId,
        // Always send the ids (null included) so CLEARING a department/university
        // actually persists — the backend validates nullable ids with exists:.
        department_id: formData.departmentId,
        university_id: formData.universityId,
        department: formData.department, department_name: formData.department,
        university: formData.university, university_name: formData.university,
        preferences: formData.preferredCategories,
        preferredCategories: formData.preferredCategories,
        preferred_categories: formData.preferredCategories,
      });
      if (typeof window !== 'undefined') {
        localStorage.setItem('preferredCategories', JSON.stringify(formData.preferredCategories));
      }
      if (formData.universityId != null) {
        setStaleUniv(false);
        setUnivReselectDismissed(false);
        try { localStorage.removeItem('univ_reselect_dismissed'); } catch { /* ignore */ }
      }
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
      return true;
    } catch {
      setSaveError('Failed to update profile. Please try again.');
      setTimeout(() => setSaveError(null), 5000);
      return false;
    }
  };

  return {
    isLoading, formData, setFormData, dashboardStats, lastActivityAt,
    allCategories, categories, departments, departmentsLoading, universities,
    staleUniv, setStaleUniv, univReselectDismissed, setUnivReselectDismissed,
    handleCategoryToggle, handleSubmit, saveSuccess, saveError,
  };
}
