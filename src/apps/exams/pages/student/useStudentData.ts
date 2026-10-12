"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { apiClient } from '@shared/lib/apiClient';
import { EXAM_CATEGORY_LIST } from '@shared/lib/examCategories';
import { universitiesStore } from '@shared/hooks/useUniversities';
import { departmentsStore, type DepartmentItem } from '@shared/hooks/useDepartments';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';
import { validateProfileForm, normalizePreferredCategories, resolveSaveError, type ProfileField, type ProfileFieldErrors } from './profileForm';

export type StudentFormData = {
  name: string;
  email: string;
  phone: string;
  telegramId: string;
  department: string;
  university: string;
  departmentId: number | string | null;
  universityId: number | string | null;
  examCategoryId: number | string | null;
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
    departmentId: null, universityId: null, examCategoryId: null,
    preferredCategories: [],
  });
  const [categories, setCategories] = useState<Category[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [universitiesLoading, setUniversitiesLoading] = useState(true);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [staleUniv, setStaleUniv] = useState(false);
  const [univReselectDismissed, setUnivReselectDismissed] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('univ_reselect_dismissed') === '1',
  );
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<ProfileFieldErrors>({});
  const [isSaving, setIsSaving] = useState(false);
  const deptResolvedRef = useRef(false);
  /** Last-known-saved form state: restored by Cancel, compared for isDirty. */
  const savedSnapshotRef = useRef<StudentFormData | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const errorTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Clear any pending banner timers on unmount so a stale timeout can never
  // flip the success/error state after a newer save (or after leaving the page).
  useEffect(() => () => {
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
  }, []);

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
            // Assuming examCategoryId is stored somewhere similar
            const savedExamCategoryId = userData.exam_category_id ?? userData.exam_category?.id ?? null;
            const initialForm: StudentFormData = {
              name: userData.name || '', email: userData.email || '',
              phone: userData.phone_number || '', telegramId: userData.telegram_username || '',
              department: deptVal, university: univVal,
              departmentId: savedDeptId, universityId: savedUnivId,
              examCategoryId: savedExamCategoryId,
              // The backend may return preferences under different field names.
              // Try multiple possibilities: student_exam_preferences, preferences, exam_preferences, preferred_categories.
              preferredCategories: normalizePreferredCategories(
                userData.student_exam_preferences ?? userData.preferences ?? userData.exam_preferences ?? userData.preferred_categories ?? []
              ),
            };
            savedSnapshotRef.current = initialForm;
            setFormData(initialForm);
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
          setUniversitiesLoading(true);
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
        finally {
          setUniversitiesLoading(false);
        }
      } catch { /* Profile fetch failed */ }
      finally { setIsLoading(false); }
    };
    fetchData();
  }, []);

  const allCategories = categories.length > 0 ? categories.map(c => c.name) : DEFAULT_CATEGORIES;

  const clearFieldError = useCallback((field: ProfileField) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  }, []);

  const handleCategoryToggle = (category: string) => {
    setFormData(prev => ({
      ...prev,
      preferredCategories: prev.preferredCategories.includes(category)
        ? prev.preferredCategories.filter(c => c !== category)
        : [...prev.preferredCategories, category],
    }));
  };

  // Category-filtered department loading.
  useEffect(() => {
    if (categories.length === 0) return;
    
    let cancelled = false;
    setDepartmentsLoading(true);

    // Map preferred category names to IDs
    const selectedCategoryIds = categories
      .filter(c => formData.preferredCategories.includes(c.name))
      .map(c => String(c.id));
    
    const apply = (list: DepartmentItem[]) => {
      if (cancelled) return;

      // Filter logic: if no categories selected, show nothing.
      // If categories selected, show all departments belonging to any of those categories (Union).
      const filtered = formData.preferredCategories.length === 0
        ? []
        : list.filter((d) => selectedCategoryIds.includes(String(d.exam_category_id ?? '')));
      
      // '' (the subscribe replay's empty pre-first-load state) means "still
      // loading" — only a real load result (success or fallback) settles it.
      if (list.length === 0 && departmentsStore.snapshot().isLoading) return;
      
      setDepartments(filtered);
      setFormData((prev) => {
        // Only clear the department if:
        // 1. There is a saved department
        // 2. The filtered list is NOT empty (meaning we have departments to choose from)
        // 3. The saved department is not in the filtered list
        // This prevents clearing the department when no categories are selected (filtered list is empty)
        if (
          (prev.departmentId != null || prev.department) &&
          filtered.length > 0 &&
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
  }, [categories, formData.preferredCategories]);

  // Sync examCategoryId with the first preferred category.
  useEffect(() => {
    if (formData.preferredCategories.length > 0) {
      const firstCategory = categories.find(c => c.name === formData.preferredCategories[0]);
      if (firstCategory && String(firstCategory.id) !== String(formData.examCategoryId)) {
        setFormData(prev => ({ ...prev, examCategoryId: firstCategory.id }));
      }
    } else {
      if (formData.examCategoryId != null) {
        setFormData(prev => ({ ...prev, examCategoryId: null }));
      }
    }
  }, [formData.preferredCategories, categories, formData.examCategoryId]);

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

  /** Snapshot the form when an editing session starts — Cancel's restore point. */
  const beginEdit = useCallback(() => {
    savedSnapshotRef.current = formData;
  }, [formData]);

  /** Leave edit mode without persisting: restore the snapshot, clear banners/errors. */
  const cancelEdit = useCallback(() => {
    if (savedSnapshotRef.current) setFormData(savedSnapshotRef.current);
    setFieldErrors({});
    setSaveError(null);
    setSaveSuccess(false);
  }, []);

  const isDirty = useMemo(() => {
    const snap = savedSnapshotRef.current;
    if (!snap) return false;
    return JSON.stringify(snap) !== JSON.stringify(formData);
  }, [formData]);

  const showSaveError = useCallback((message: string) => {
    setSaveError(message);
    if (errorTimerRef.current) clearTimeout(errorTimerRef.current);
    errorTimerRef.current = setTimeout(() => setSaveError(null), 6000);
  }, []);

  const handleSubmit = async (e: React.FormEvent): Promise<boolean> => {
    e.preventDefault();
    if (isSaving) return false; // double-click guard: one PUT at a time

    const validation = validateProfileForm(formData);
    if (!validation.valid) {
      setFieldErrors(validation.errors);
      showSaveError('Please fix the highlighted fields and try again.');
      return false;
    }
    setFieldErrors({});
    setIsSaving(true);
    try {
      const values = validation.values;
      const payload = {
        name: values.name, email: values.email,
        phone_number: values.phone, telegram_username: values.telegramId,
        // Always send the ids (null included) so CLEARING a department/university
        // actually persists — the backend validates nullable ids with exists:.
        department_id: formData.departmentId,
        university_id: formData.universityId,
        exam_category_id: formData.examCategoryId,
        preferences: formData.preferredCategories,
      };
      console.log('[Profile Save] Sending payload:', payload);
      await apiClient.student.updateProfile(payload);
      if (typeof window !== 'undefined') {
        localStorage.setItem('preferredCategories', JSON.stringify(formData.preferredCategories));
      }
      if (formData.universityId != null) {
        setStaleUniv(false);
        setUnivReselectDismissed(false);
        try { localStorage.removeItem('univ_reselect_dismissed'); } catch { /* ignore */ }
      }
      // Reflect exactly what was persisted (trimmed/normalized) and make it
      // the new Cancel restore point.
      const savedForm = { ...formData, ...values };
      savedSnapshotRef.current = savedForm;
      setFormData(savedForm);
      setSaveError(null);
      setSaveSuccess(true);
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
      successTimerRef.current = setTimeout(() => setSaveSuccess(false), 3000);
      return true;
    } catch (err) {
      // buildApiError already flattens Laravel validation payloads into
      // err.message ("email: The email must be a valid email address.") —
      // surface that instead of a generic string.
      console.error('[Profile Save] Error:', err);
      showSaveError(resolveSaveError(err, 'Failed to update profile. Please try again.'));
      return false;
    } finally {
      setIsSaving(false);
    }
  };

  return {
    isLoading, formData, setFormData, dashboardStats, lastActivityAt,
    allCategories, categories, departments, departmentsLoading, universities, universitiesLoading,
    staleUniv, setStaleUniv, univReselectDismissed, setUnivReselectDismissed,
    handleCategoryToggle, handleSubmit, saveSuccess, saveError,
    fieldErrors, clearFieldError, isSaving, isDirty, beginEdit, cancelEdit,
  };
}
