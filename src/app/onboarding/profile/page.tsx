"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { User, Mail, Phone, MessageCircle, GraduationCap, Building2, AlertCircle, ArrowRight, Crown } from 'lucide-react';
import { useAuth } from '@shared/contexts/AuthContext';
import { apiClient } from '@shared/lib/apiClient';
import { universitiesStore } from '@shared/hooks/useUniversities';
import { departmentsStore, type DepartmentItem } from '@shared/hooks/useDepartments';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';
import { clearProfileSetup } from '@shared/lib/profileNudge';
import Loader from '@shared/components/Loader';
import { safeReturnPath } from '@shared/lib/authRedirect';

/** Where to go when onboarding ends: the page the student came from, if safe. */
function nextPath(): string {
  if (typeof window === 'undefined') return '/';
  return safeReturnPath(new URLSearchParams(window.location.search).get('redirect')) ?? '/';
}

type Category = { id: number; name: string };
type Department = DepartmentItem;
type University = { id: number | string; name: string };

export default function ProfileCompletionPage() {
  const router = useRouter();
  const { user, isLoggedIn, refreshUser } = useAuth();
  
  const [formData, setFormData] = useState({
    phone: '',
    telegramId: '',
    preferredCategories: [] as string[],
    departmentId: null as number | string | null,
    universityId: null as number | string | null,
  });
  
  const [categories, setCategories] = useState<Category[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [universities, setUniversities] = useState<University[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [departmentsLoading, setDepartmentsLoading] = useState(false);

  useEffect(() => {
    if (!isLoggedIn) {
      router.replace('/login');
      return;
    }

    // Redirect if user already has profile details
    if (user?.department_id || user?.university_id) {
      router.replace(nextPath());
      return;
    }

    const loadData = async () => {
      try {
        // Load categories
        const catList = await examCategoriesStore.load();
        setCategories(catList.map((c) => ({ id: c.id, name: c.name })));

        // Load universities
        const univList = await universitiesStore.load();
        setUniversities(univList.filter((u) => u.name));
      } catch (err) {
        console.error('Failed to load data:', err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isLoggedIn, user, router]);

  // Load departments when categories are selected
  useEffect(() => {
    if (categories.length === 0 || formData.preferredCategories.length === 0) {
      setDepartments([]);
      return;
    }

    const selectedCategoryIds = categories
      .filter(c => formData.preferredCategories.includes(c.name))
      .map(c => String(c.id));

    const loadDepts = async () => {
      setDepartmentsLoading(true);
      try {
        const list = await departmentsStore.load();
        const filtered = list.filter((d) => 
          selectedCategoryIds.includes(String(d.exam_category_id ?? ''))
        );
        setDepartments(filtered);
      } catch {
        setDepartments([]);
      } finally {
        setDepartmentsLoading(false);
      }
    };

    loadDepts();
  }, [categories, formData.preferredCategories]);

  const handleCategoryToggle = (category: string) => {
    setFormData(prev => ({
      ...prev,
      preferredCategories: prev.preferredCategories.includes(category)
        ? prev.preferredCategories.filter(c => c !== category)
        : [...prev.preferredCategories, category],
      departmentId: null, // Reset department when categories change
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Validation
    if (formData.preferredCategories.length === 0) {
      setError('Please select at least one exam category');
      return;
    }
    if (!formData.departmentId) {
      setError('Please select your department');
      return;
    }
    if (!formData.universityId) {
      setError('Please select your university');
      return;
    }

    setSubmitting(true);
    try {
      await apiClient.student.updateProfile({
        phone_number: formData.phone || undefined,
        telegram_username: formData.telegramId || undefined,
        department_id: formData.departmentId,
        university_id: formData.universityId,
        exam_category_id: categories.find(c => c.name === formData.preferredCategories[0])?.id,
        preferences: formData.preferredCategories,
      });

      // Clear the profile setup nudge
      clearProfileSetup();

      // Refresh user data
      await refreshUser();

      // Redirect to home
      router.replace(nextPath());
    } catch (err: any) {
      setError(err?.message || 'Failed to save profile. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center">
        <Loader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-mist flex items-center justify-center p-4">
      <div className="w-full max-w-2xl">
        <div className="bg-white rounded-2xl border border-line p-6 md:p-8">
          {/* Header */}
          <div className="text-center mb-8">
            <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4">
              <GraduationCap className="w-8 h-8 text-primary" />
            </div>
            <h1 className="font-display text-2xl md:text-3xl font-bold text-ink mb-2">
              Complete Your Profile
            </h1>
            <p className="text-sm text-ink-soft">
              Help us personalize your learning experience by providing a few details
            </p>
          </div>

          {error && (
            <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-3 mb-6 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Phone Number (Optional) */}
            <div className="space-y-1.5">
              <label htmlFor="phone" className="text-xs font-semibold text-ink">
                Phone Number <span className="text-ink-soft font-normal">(optional)</span>
              </label>
              <div className="relative">
                <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm"
                  placeholder="+251 911 234 567"
                />
              </div>
            </div>

            {/* Telegram Username (Optional) */}
            <div className="space-y-1.5">
              <label htmlFor="telegram" className="text-xs font-semibold text-ink">
                Telegram Username <span className="text-ink-soft font-normal">(optional)</span>
              </label>
              <div className="relative">
                <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="telegram"
                  type="text"
                  value={formData.telegramId}
                  onChange={(e) => setFormData({ ...formData, telegramId: e.target.value.replace(/^@/, '') })}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm"
                  placeholder="@username"
                />
              </div>
              <p className="text-xs text-ink-soft">
                Optional — we'll send exam updates to this Telegram username.
              </p>
            </div>

            {/* Exam Categories */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-ink">
                Exam Category Preferences <span className="text-destructive">*</span>
              </label>
              <p className="text-xs text-ink-soft mb-2">
                Select the exam categories you're interested in. Choosing exactly one category filters the department list below.
              </p>
              <div className="flex flex-wrap gap-2">
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => handleCategoryToggle(cat.name)}
                    className={`px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
                      formData.preferredCategories.includes(cat.name)
                        ? 'bg-primary text-white border-primary'
                        : 'bg-white text-ink-soft border-line hover:border-primary/40'
                    }`}
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
              {formData.preferredCategories.length > 0 && (
                <p className="text-xs text-ink-soft mt-2">
                  {formData.preferredCategories.length} categor{formData.preferredCategories.length === 1 ? 'y' : 'ies'} selected
                </p>
              )}
            </div>

            {/* Department */}
            <div className="space-y-1.5">
              <label htmlFor="department" className="text-xs font-semibold text-ink">
                Department <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <select
                  id="department"
                  value={formData.departmentId ?? ''}
                  onChange={(e) => setFormData({ ...formData, departmentId: e.target.value })}
                  disabled={formData.preferredCategories.length === 0 || departmentsLoading}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink disabled:bg-gray-100 disabled:cursor-not-allowed transition-all text-sm appearance-none"
                >
                  <option value="">
                    {formData.preferredCategories.length === 0 
                      ? 'Select an exam category first.' 
                      : departmentsLoading ? 'Loading departments…' : 'Select your department'}
                  </option>
                  {departments.map((dept) => (
                    <option key={String(dept.id)} value={String(dept.id)}>
                      {dept.name}
                    </option>
                  ))}
                </select>
              </div>
              <p className="text-xs text-ink-soft">
                {formData.preferredCategories.length === 0
                  ? 'Select an exam category first to choose your department.'
                  : 'Select your department from the filtered list.'}
              </p>
            </div>

            {/* University */}
            <div className="space-y-1.5">
              <label htmlFor="university" className="text-xs font-semibold text-ink">
                University / Institution <span className="text-destructive">*</span>
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <select
                  id="university"
                  value={formData.universityId ?? ''}
                  onChange={(e) => setFormData({ ...formData, universityId: e.target.value })}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink transition-all text-sm appearance-none"
                >
                  <option value="">Select your university</option>
                  {universities.map((uni) => (
                    <option key={String(uni.id)} value={String(uni.id)}>
                      {uni.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {submitting ? (
                <>
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Saving...
                </>
              ) : (
                <>
                  Complete Profile
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* Skip Option */}
          <p className="text-center text-xs text-ink-soft mt-6">
            <button
              type="button"
              onClick={() => router.replace(nextPath())}
              className="text-primary hover:underline font-medium"
            >
              Skip for now
            </button>
            {' '}— you can complete this later in your profile settings
          </p>
        </div>
      </div>
    </div>
  );
}
