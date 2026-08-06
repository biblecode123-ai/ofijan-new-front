"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { apiClient } from '@shared/lib/apiClient';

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
  exam_category_id?: number | string;
  [key: string]: unknown;
};

export type University = { id: number | string; name: string };
export type Category = { id: number; name: string };

const DEFAULT_CATEGORIES = [
  'General Knowledge', 'Grade 6', 'Grade 8', 'Grade 12',
  'Mock Exam', 'Exit Exam', 'Model Exam', 'CoC',
];

export function useStudentData() {
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<DashboardStats | null>(null);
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

        if (profileRes.status === 'fulfilled') {
          const data = profileRes.value.data;
          if (data) {
            const userData = data.user || data;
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

        if (dashRes.status === 'fulfilled') {
          const stats = dashRes.value.stats;
          if (stats) {
            setDashboardStats({
              member_since: stats.member_since ?? 'Jan 2026',
              total_exams: stats.total_exams ?? 0,
              gaming_points: stats.gaming_points ?? 0,
              current_rank: stats.current_rank ?? 0,
            });
          }
        }

        const catRes = await apiClient.index.getCategories();
        const rawCats = catRes.data || [];
        if (Array.isArray(rawCats)) {
          setCategories(rawCats.map((c: any) => ({ id: c.id, name: c.name || c.category_name })));
        }

        try {
          const univRes = await apiClient.university.getUniversities();
          const list = (univRes?.data ?? []).filter((u: any) => u.name);
          setUniversities(list);
          if (savedUnivValue) {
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

  useEffect(() => {
    let cancelled = false;
    setDepartmentsLoading(true);
    apiClient.index
      .getDepartments(activeDeptCategory == null ? undefined : { exam_category_id: activeDeptCategory.id })
      .then((res) => {
        if (cancelled) return;
        const raw = Array.isArray(res.data) ? res.data : [];
        const list = raw
          .map((d: any) => ({ ...d, id: d.id ?? d.name, name: d.name || d.department_name || '' }))
          .filter((d) => d.name);
        setDepartments(list);
        setFormData((prev) => {
          if (
            (prev.departmentId != null || prev.department) &&
            !list.some((d) => String(d.id) === String(prev.departmentId) || String(d.name) === String(prev.department))
          ) {
            return { ...prev, department: '', departmentId: null };
          }
          return prev;
        });
      })
      .catch(() => { if (!cancelled) setDepartments([]); })
      .finally(() => { if (!cancelled) setDepartmentsLoading(false); });
    return () => { cancelled = true; };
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
        ...(formData.departmentId != null ? { department_id: formData.departmentId } : {}),
        ...(formData.universityId != null ? { university_id: formData.universityId, college_id: null } : {}),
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
      alert('Profile updated and saved successfully! Your exam dashboard preferences have been updated.');
      return true;
    } catch {
      alert('Failed to update profile.');
      return false;
    }
  };

  return {
    isLoading, formData, setFormData, dashboardStats,
    allCategories, categories, departments, departmentsLoading, universities,
    staleUniv, setStaleUniv, univReselectDismissed, setUnivReselectDismissed,
    handleCategoryToggle, handleSubmit,
  };
}
