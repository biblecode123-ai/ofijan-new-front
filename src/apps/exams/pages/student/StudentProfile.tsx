"use client";

import { useState, useRef, useMemo, useEffect } from 'react';
import { User, Mail, Phone, MessageCircle, Save, Edit2, ShieldCheck, Upload, Image as ImageIcon, CheckCircle, AlertCircle, Clock, X, Lock, Eye, EyeOff, GraduationCap, Building2 } from 'lucide-react';
import Navbar from '@shared/components/Navbar';
import Footer from '@shared/components/Footer';
import { apiClient } from '@shared/lib/apiClient';
import { paymentApi, paymentErrorMessage } from '@shared/lib/api';
import PendingPaymentBanner from '@shared/components/PendingPaymentBanner';
import { useAuth } from '@shared/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function StudentProfile() {
  const { isLoggedIn } = useAuth();
  const router = useRouter();

  // Redirect to login if not logged in
  useEffect(() => {
    if (!isLoggedIn) {
      router.push('/login');
    }
  }, [isLoggedIn, router]);

  const [isEditing, setIsEditing] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [dashboardStats, setDashboardStats] = useState<{ member_since: string; total_exams: number; gaming_points: number; current_rank: number } | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    telegramId: '',
    department: '',
    university: '',
    // Stable ids of the selected department/university options — sent to the
    // backend on save so edits survive backend renames (names stay as fallback).
    departmentId: null as number | string | null,
    universityId: null as number | string | null,
    preferredCategories: [] as string[],
  });

  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [paymentAccounts, setPaymentAccounts] = useState<any[]>([]);
  const [accountsLoading, setAccountsLoading] = useState(false);
  const [plans, setPlans] = useState<any[]>([]);
  const premiumPlan = plans.find((p: any) => p.name?.toLowerCase().includes('premium')) || plans[0];
  // Live subscription — authoritative source for the Premium Status badge.
  // Derived from paymentApi.getMySubscription() (active/expired/plan name)
  // instead of the cached user.is_premium flag.
  const [subscription, setSubscription] = useState<any>(null);
  const [subscriptionLoading, setSubscriptionLoading] = useState(true);
  const [subscriptionError, setSubscriptionError] = useState(false);
  const [subscriptionRetryKey, setSubscriptionRetryKey] = useState(0);
  // Payment needing student action (pending / rejected / re-upload-requested)
  // — fed by PendingPaymentBanner's onPendingChange so the Premium Status card
  // CTA can swap to "View Payment Status" while a payment needs attention.
  // pendingRetryKey is bumped after a successful proof upload so the banner
  // re-fetches immediately.
  const [pendingPayment, setPendingPayment] = useState<any>(null);
  const [pendingRetryKey, setPendingRetryKey] = useState(0);
  const [categories, setCategories] = useState<{ id: number; name: string }[]>([]);
  const [universities, setUniversities] = useState<{ id: number | string; name: string }[]>([]);
  // Departments for the dropdown, filtered by the selected exam category
  // (exactly one checked preference narrows the list; none/multiple → all).
  const [departments, setDepartments] = useState<{
    id: number | string;
    name: string;
    exam_category_id?: number | string;
    [key: string]: unknown;
  }[]>([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [passwordData, setPasswordData] = useState({ current_password: '', new_password: '', new_password_confirmation: '' });
  const [showPasswordFields, setShowPasswordFields] = useState({ current: false, new: false, confirm: false });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<'idle' | 'success' | 'error'>('idle');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  // Stale-university detection: old profiles stored COLLEGE ids under
  // university_id, which match nothing in the university-valued dropdown.
  // When detected, show a one-time "reselect your university" prompt.
  const universitySelectRef = useRef<HTMLSelectElement>(null);
  const [staleUniv, setStaleUniv] = useState(false);
  const [univReselectDismissed, setUnivReselectDismissed] = useState(
    () =>
      typeof window !== 'undefined' &&
      localStorage.getItem('univ_reselect_dismissed') === '1',
  );

  // Fetch the authoritative subscription record for the Premium Status card.
  // Re-runs when subscriptionRetryKey changes so the error state can retry.
  useEffect(() => {
    let cancelled = false;
    const fetchSubscription = async () => {
      setSubscriptionLoading(true);
      setSubscriptionError(false);
      try {
        const res = await paymentApi.getMySubscription();
        if (!cancelled) {
          // getMySubscription already normalizes to { subscription }.
          const sub = res?.subscription ?? null;
          setSubscription(sub && typeof sub === 'object' && Object.keys(sub).length > 0 ? sub : null);
        }
      } catch (err) {
        console.warn('Failed to fetch subscription:', err);
        if (!cancelled) setSubscriptionError(true);
      } finally {
        if (!cancelled) setSubscriptionLoading(false);
      }
    };
    fetchSubscription();
    return () => { cancelled = true; };
  }, [subscriptionRetryKey]);

  // Derive badge state from the live subscription record.
  // status: 'loading' | 'error' | 'active' | 'expired' | 'none'
  const subscriptionStatus = (() => {
    if (subscriptionLoading) return 'loading';
    if (subscriptionError) return 'error';
    if (!subscription) return 'none';

    const rawStatus = String(subscription.status || '').toLowerCase();
    const isActiveStatus = rawStatus === 'active' || rawStatus === 'approved';

    if (isActiveStatus) {
      // A subscription is expired when its end date has passed, even if the
      // status field is stale — this is what makes the badge authoritative.
      const endDate = subscription.end_date ?? subscription.expires_at ?? subscription.expiry_date;
      if (endDate) {
        const endMs = new Date(endDate).getTime();
        if (!Number.isNaN(endMs) && endMs <= Date.now()) return 'expired';
      }
      // Fallback: derive expiry from start date + plan duration, matching the
      // premium dashboard's days-remaining calculation.
      const startDate = subscription.start_date ?? subscription.created_at;
      const durationDays = subscription.plan?.duration_days ?? subscription.duration_days;
      if (startDate && durationDays) {
        const startMs = new Date(startDate).getTime();
        if (!Number.isNaN(startMs)) {
          const endMs = startMs + Number(durationDays) * 24 * 60 * 60 * 1000;
          if (endMs <= Date.now()) return 'expired';
        }
      }
      return 'active';
    }
    if (rawStatus === 'expired' || rawStatus === 'inactive' || rawStatus === 'cancelled') return 'expired';
    return 'none';
  })();
  const planName = subscription?.plan?.name ?? subscription?.plan_name ?? subscription?.planName ?? 'Premium';

  useEffect(() => {
    const fetchData = async () => {
      // Saved values from the profile, hoisted so the university block below
      // can translate ids into the display names the select uses. The raw ids
      // are kept alongside so the submit payload can prefer them.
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
          console.log('Profile API response:', profileRes.value);
          console.log('Profile data:', data);
          if (data) {
            const userData = data.user || data;
            console.log('User data:', userData);
            const deptVal = typeof userData.department === 'string' ? userData.department : userData.department?.name || userData.department_name || userData.department_id || '';
            const univVal = typeof userData.university === 'string' ? userData.university : userData.university?.name || userData.university_name || userData.university_id || '';
            savedUnivValue = univVal;
            savedDeptId = userData.department_id ?? userData.department?.id ?? null;
            savedUnivId = userData.university_id ?? userData.university?.id ?? null;
            setFormData({
              name: userData.name || '',
              email: userData.email || '',
              phone: userData.phone_number || '',
              telegramId: userData.telegram_username || '',
              department: deptVal,
              university: univVal,
              departmentId: savedDeptId,
              universityId: savedUnivId,
              preferredCategories: userData.student_exam_preferences || [],
            });
            console.log('Form data set:', {
              name: userData.name || '',
              email: userData.email || '',
              phone: userData.phone_number || '',
              telegramId: userData.telegram_username || '',
              department: deptVal,
              university: univVal,
              preferredCategories: userData.student_exam_preferences || [],
            });
          }
        } else {
          console.error('Profile API failed:', profileRes.reason);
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

        // Fetch universities for the dropdown (v1 /universities endpoint).
        // The API layer already normalizes to { data: [{ id, name }] }, so no
        // further unwrapping is needed here.
        try {
          const univRes = await apiClient.university.getUniversities();
          const list = (univRes?.data ?? []).filter((u: any) => u.name);
          setUniversities(list);
          // Translate a saved university id/name into the display name the
          // <select> uses so the user's saved value actually shows selected.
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
              // The saved university doesn't exist in the (non-empty) current
              // list — old profiles stored college ids that no longer match.
              // Show the one-time reselect prompt and clear the stale value so
              // a save can't re-persist the wrong id. An EMPTY list is treated
              // as a fetch failure, never as a mismatch — otherwise a network
              // hiccup would wipe the user's saved university and fake-flag it
              // as stale.
              setStaleUniv(true);
              setFormData((prev) => ({ ...prev, university: '', universityId: null }));
            }
          }
        } catch (e) {
          console.warn('Failed to fetch universities:', e);
        }
      } catch (e) {
        console.warn('Profile fetch error:', e);
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  // Department list follows the exam category selection: exactly one checked
  // preference filters by that category (server-side via the /api/departments
  // proxy); none or multiple selected → show all departments.
  const activeDeptCategory = useMemo(() => {
    if (formData.preferredCategories.length !== 1) return null;
    return (
      categories.find((c) => c.name === formData.preferredCategories[0]) ?? null
    );
  }, [formData.preferredCategories, categories]);

  useEffect(() => {
    let cancelled = false;
    setDepartmentsLoading(true);
    apiClient.index
      .getDepartments(
        activeDeptCategory == null
          ? undefined
          : { exam_category_id: activeDeptCategory.id },
      )
      .then((res) => {
        if (cancelled) return;
        const raw = Array.isArray(res.data) ? res.data : [];
        const list = raw
          .map((d: any) => ({
            ...d,
            id: d.id ?? d.name,
            name: d.name || d.department_name || '',
          }))
          .filter((d) => d.name);
        setDepartments(list);
        // If the new filter excludes the currently-selected department, clear
        // it so the select never shows a stale unmatched value. The comparison
        // runs inside the functional updater against the LATEST state, so a
        // selection the user made while the fetch was in flight is never
        // wiped by a stale closure value.
        setFormData((prev) => {
          if (
            (prev.departmentId != null || prev.department) &&
            !list.some(
              (d) =>
                String(d.id) === String(prev.departmentId) ||
                String(d.name) === String(prev.department),
            )
          ) {
            return { ...prev, department: '', departmentId: null };
          }
          return prev;
        });
      })
      .catch(() => {
        if (!cancelled) setDepartments([]);
      })
      .finally(() => {
        if (!cancelled) setDepartmentsLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // Key on the category id (not object identity) so re-renders that recompute
    // the same category don't trigger redundant refetches.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeDeptCategory?.id]);

  // Auto-resolve a saved department (id or name) into the select once the list
  // loads, so an existing student's department still shows selected. The ref is
  // only burned when a match is actually found — if the saved department isn't
  // in the currently-filtered list (e.g. the user checked a category that
  // excludes it), the effect stays armed and resolves as soon as the right
  // filter loads it.
  const deptResolvedRef = useRef(false);
  useEffect(() => {
    if (deptResolvedRef.current || departments.length === 0) return;
    const savedId = formData.departmentId;
    const savedName = formData.department;
    if (savedId == null && !savedName) return;
    const saved = departments.find(
      (d) =>
        String(d.id) === String(savedId) ||
        String(d.name) === String(savedName),
    );
    if (!saved) return;
    deptResolvedRef.current = true;
    setFormData((prev) => ({
      ...prev,
      department: saved.name,
      departmentId: saved.id,
    }));
  }, [departments, formData.department, formData.departmentId]);

  const allCategories = categories.length > 0 ? categories.map(c => c.name) : [
    'General Knowledge',
    'Grade 6',
    'Grade 8',
    'Grade 12',
    'Mock Exam',
    'Exit Exam',
    'Model Exam',
    'CoC',
  ];

  const handleCategoryToggle = (category: string) => {
    if (formData.preferredCategories.includes(category)) {
      setFormData({
        ...formData,
        preferredCategories: formData.preferredCategories.filter(c => c !== category),
      });
    } else {
      setFormData({
        ...formData,
        preferredCategories: [...formData.preferredCategories, category],
      });
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setUploadError(null);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const handleUploadProof = async () => {
    if (!selectedFile) return;
    if (!premiumPlan) {
      setUploadStatus('error');
      setUploadError('Subscription plans aren\'t available yet. Please try again in a moment.');
      return;
    }

    setIsUploading(true);
    setUploadStatus('idle');
    setUploadError(null);

    try {
      // Keep the payload strictly to the documented submit-proof contract:
      // plan_id, amount, screenshot, transaction_id, payment_method, notes.
      // Off-contract fields (e.g. the legacy `proof` / `payment_type` names)
      // can trigger a 500 on the backend, so never send them here.
      const formData = new FormData();
      if (premiumPlan?.id != null) formData.append('plan_id', String(premiumPlan.id));
      if (premiumPlan?.price != null) formData.append('amount', String(premiumPlan.price));
      formData.append('screenshot', selectedFile);

      // Use paymentApi.submitPaymentProof (api.ts → buildError), which reads
      // the raw body and tolerates HTML 500 pages while still setting
      // error.status (the removed apiClient.payment.submitProof used fetchAPI,
      // which parsed JSON first and lost .status on non-JSON error bodies).
      await paymentApi.submitPaymentProof(formData);
      setUploadStatus('success');
      // A payment is now pending — refresh the banner immediately.
      setPendingRetryKey((k) => k + 1);
      setTimeout(() => {
        setIsPremiumModalOpen(false);
        setUploadStatus('idle');
        setSelectedFile(null);
        setPreviewUrl(null);
      }, 2000);
    } catch (err: any) {
      console.error(err);
      setUploadStatus('error');
      setUploadError(paymentErrorMessage(err, 'Failed to upload. Please try again.'));
    } finally {
      setIsUploading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      console.log('Submitting profile update:', {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        telegram_username: formData.telegramId,
        department_id: formData.departmentId,
        department: formData.department,
        university_id: formData.universityId,
        university: formData.university,
        preferences: formData.preferredCategories,
      });
      
      const response = await apiClient.student.updateProfile({
        name: formData.name,
        email: formData.email,
        phone_number: formData.phone,
        telegram_username: formData.telegramId,
        // Primary: stable ids of the selected options. Names remain as a
        // fallback for the backend so edits survive backend renames. The ids
        // are only sent when actually resolved — omitting a null id is a
        // no-op for the stored id instead of a destructive null write.
        ...(formData.departmentId != null ? { department_id: formData.departmentId } : {}),
        ...(formData.universityId != null ? { university_id: formData.universityId } : {}),
        department: formData.department,
        department_name: formData.department,
        university: formData.university,
        university_name: formData.university,
        preferences: formData.preferredCategories,
        preferredCategories: formData.preferredCategories,
        preferred_categories: formData.preferredCategories
      });
      
      console.log('Profile update response:', response);
      
      if (typeof window !== 'undefined') {
        localStorage.setItem('preferredCategories', JSON.stringify(formData.preferredCategories));
      }
      // A valid university id is now saved — clear the stale flag and the
      // one-time dismissal so the prompt can't linger or nag again later.
      if (formData.universityId != null) {
        setStaleUniv(false);
        setUnivReselectDismissed(false);
        try {
          localStorage.removeItem('univ_reselect_dismissed');
        } catch {
          /* ignore storage errors */
        }
      }
      setIsEditing(false);
      alert('Profile updated and saved successfully! Your exam dashboard preferences have been updated.');
    } catch (err) {
      console.error('Profile update error:', err);
      alert('Failed to update profile.');
    }
  };

  if (!isLoggedIn) {
    return null;
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex flex-col">
        <Navbar />
        <div className="flex-1 pt-16 mx-4">
          <div className="flex justify-center items-center h-64">
            <p className="text-lg text-gray-500 animate-pulse">Loading profile...</p>
          </div>
        </div>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      <Navbar isLoggedIn={isLoggedIn} />
      <div className="flex-1 pt-16 m-4">
        <div className="space-y-6">
          {/* Page Header */}
          <div className="flex items-center justify-between mx-4">
            <div>
              <h1 className="text-3xl font-bold text-black">My Profile</h1>
              <p className="text-gray-600 mt-1">Manage your account settings and preferences</p>
            </div>
            {!isEditing && (
              <button
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            )}
          </div>

          {/* Pending Payment Banner — shows submission status without leaving the profile */}
          <PendingPaymentBanner
            refreshKey={pendingRetryKey}
            onPendingChange={setPendingPayment}
            className="mx-4"
          />

          {/* Stale-university prompt — one-time migration aid for profiles
              saved with college ids that no longer match any university. */}
          {staleUniv && !univReselectDismissed && (
            <div className="mx-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl border border-amber-300 bg-amber-50">
              <div className="flex items-start gap-3">
                <Building2 className="w-5 h-5 text-amber-500 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-bold text-amber-900">
                    Reselect your university
                  </p>
                  <p className="text-xs text-amber-800 mt-1 leading-relaxed">
                    Your saved university was recorded under an older college id
                    that no longer matches our current list. Please pick your
                    university again so your exam dashboard stays accurate.
                  </p>
                </div>
              </div>
              <div className="flex gap-2 flex-shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    try {
                      localStorage.setItem('univ_reselect_dismissed', '1');
                    } catch {
                      /* ignore storage errors */
                    }
                    setUnivReselectDismissed(true);
                  }}
                  className="px-4 py-2 text-xs font-semibold text-amber-800 border border-amber-300 rounded-lg hover:bg-amber-100 transition"
                >
                  Later
                </button>
                <button
                  type="button"
                  onClick={() => {
                    // Enter edit mode first (the select is disabled while
                    // read-only), then focus/scroll to the university field.
                    setIsEditing(true);
                    requestAnimationFrame(() => {
                      universitySelectRef.current?.scrollIntoView({
                        behavior: 'smooth',
                        block: 'center',
                      });
                      universitySelectRef.current?.focus();
                    });
                  }}
                  className="px-4 py-2 text-xs font-bold text-white bg-amber-500 hover:bg-amber-600 rounded-lg shadow transition"
                >
                  Reselect now
                </button>
              </div>
            </div>
          )}

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Profile Form */}
          <div className="lg:col-span-2">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Basic Information */}
              <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
                <h2 className="text-xl font-bold text-black mb-6">Basic Information</h2>
                
                <div className="space-y-4">
                  {/* Name */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Full Name
                    </label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
                        disabled={!isEditing}
                        required
                      />
                    </div>
                  </div>

                  {/* Email */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Email Address
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="email"
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
                        disabled={!isEditing}
                        required
                      />
                    </div>
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Phone Number
                    </label>
                    <div className="relative">
                      <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
                        disabled={!isEditing}
                        required
                      />
                    </div>
                  </div>

                  {/* Telegram ID */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Telegram Username
                    </label>
                    <div className="relative">
                      <MessageCircle className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                      <input
                        type="text"
                        value={formData.telegramId}
                        onChange={(e) => setFormData({ ...formData, telegramId: e.target.value })}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary focus:ring-primary"
                        disabled={!isEditing}
                        required
                      />
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      We'll send you exam updates and notifications via Telegram
                    </p>
                  </div>

                  {/* Exam Category Preferences — checkboxes that also drive
                      the department filter below (exactly one checked category
                      narrows the list). */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Exam Category Preferences
                    </label>
                    <p className="text-xs text-gray-500 mb-3">
                      Select the exam categories you're interested in. You'll receive
                      notifications about new content in these categories. Choosing
                      exactly one category filters the department list below.
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      {allCategories.map((category) => {
                        const checked =
                          formData.preferredCategories.includes(category);
                        return (
                          <label
                            key={category}
                            className={`flex items-center gap-2 p-2.5 rounded-lg border-2 text-xs font-medium transition cursor-pointer ${
                              checked
                                ? 'border-primary bg-primary/10 text-primary'
                                : 'border-gray-300 bg-white text-gray-700 hover:border-primary'
                            } ${!isEditing ? 'cursor-default' : 'cursor-pointer'}`}
                          >
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => isEditing && handleCategoryToggle(category)}
                              disabled={!isEditing}
                              className="w-3.5 h-3.5 accent-primary"
                            />
                            {category}
                          </label>
                        );
                      })}
                    </div>
                    <p className="text-xs text-primary mt-2">
                      <strong>{formData.preferredCategories.length}</strong> categories selected
                    </p>
                  </div>

                  {/* Department — filtered by the selected exam category */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      Department
                    </label>
                    <div className="relative">
                      <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                      <select
                        value={formData.department}
                        onChange={(e) => {
                          const name = e.target.value;
                          // Resolve the selected option's id so the save payload
                          // can send department_id (stable across renames).
                          const dept =
                            departments.find((d) => d.name === name) || null;
                          setFormData({
                            ...formData,
                            department: dept?.name ?? '',
                            departmentId: dept?.id ?? null,
                          });
                        }}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
                        disabled={!isEditing}
                      >
                        <option value="">
                          {departmentsLoading ? 'Loading departments…' : 'Select your department'}
                        </option>
                        {departments.map((dept) => (
                          <option key={String(dept.id)} value={dept.name}>
                            {dept.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      {formData.preferredCategories.length === 1
                        ? `Showing departments for ${formData.preferredCategories[0]}.`
                        : formData.preferredCategories.length > 1
                          ? 'Select exactly one category to filter departments.'
                          : 'Select a category above to filter departments.'}
                    </p>
                  </div>

                  {/* University */}
                  <div>
                    <label className="block text-sm font-medium text-black mb-2">
                      University / Institution
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none" />
                      <select
                        ref={universitySelectRef}
                        value={formData.university}
                        onChange={(e) => {
                          const name = e.target.value;
                          // Resolve the selected option's id so the save payload
                          // can send university_id (stable across renames).
                          const uni = universities.find((u) => u.name === name);
                          setFormData({
                            ...formData,
                            university: name,
                            universityId: uni ? uni.id : null,
                          });
                        }}
                        className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-primary bg-white text-black disabled:bg-gray-100"
                        disabled={!isEditing}
                      >
                        <option value="">Select your university</option>
                        {universities.map((uni) => (
                          <option key={String(uni.id)} value={uni.name}>
                            {uni.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>


              {/* Action Buttons */}
              {isEditing && (
                <div className="flex gap-4">
                  <button
                    type="button"
                    onClick={() => setIsEditing(false)}
                    className="flex-1 py-3 px-4 bg-gray-200 hover:bg-gray-300 text-black rounded-lg font-semibold transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                  >
                    <Save className="w-5 h-5" />
                    Save Changes
                  </button>
                </div>
              )}
            </form>
          </div>

          {/* Right Sidebar */}
          <div className="space-y-6">
            {/* Premium Status */}
            <div className="bg-linear-to-br from-primary/10 to-indigo-500/10 rounded-xl p-6 border border-primary/20 relative overflow-hidden group">
              <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:scale-110 transition duration-500">
                <ShieldCheck className="w-20 h-20 text-primary" />
              </div>
              <h3 className="font-bold text-black mb-2 relative z-10 flex items-center gap-2">
                Premium Status
                {subscriptionStatus === 'loading' ? (
                  <span className="px-2 py-0.5 bg-gray-100 text-gray-500 text-[10px] font-bold rounded uppercase animate-pulse">Checking…</span>
                ) : subscriptionStatus === 'error' ? (
                  <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded uppercase">Unavailable</span>
                ) : subscriptionStatus === 'active' ? (
                  <span className="px-2 py-0.5 bg-green-100 text-green-700 text-[10px] font-bold rounded uppercase">Active · {planName}</span>
                ) : subscriptionStatus === 'expired' ? (
                  <span className="px-2 py-0.5 bg-red-100 text-red-600 text-[10px] font-bold rounded uppercase">Expired</span>
                ) : (
                  <span className="px-2 py-0.5 bg-gray-200 text-gray-600 text-[10px] font-bold rounded uppercase">Free Plan</span>
                )}
              </h3>
              <p className="text-sm text-gray-600 mb-4 relative z-10">
                {subscriptionStatus === 'loading'
                  ? "Checking your subscription status…"
                  : subscriptionStatus === 'error'
                    ? "We couldn't verify your subscription right now. Try again in a moment."
                    : subscriptionStatus === 'active'
                      ? `You're on the ${planName} plan — enjoy unlimited exams, gaming modes, and AI-powered performance insights.`
                      : subscriptionStatus === 'expired'
                        ? "Your premium subscription has expired. Renew to unlock all exams, gaming modes, and AI-powered performance insights."
                        : "Unlock all exams, gaming modes, and AI-powered performance insights."}
              </p>
              {subscriptionStatus === 'active' ? (
                <a
                  href="/student/premium/status"
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-sm font-bold transition shadow-lg shadow-green-600/20 relative z-10"
                >
                  <CheckCircle className="w-4 h-4" />
                  View Subscription
                </a>
              ) : subscriptionStatus === 'error' ? (
                <button
                  onClick={() => setSubscriptionRetryKey((k) => k + 1)}
                  className="w-full py-2.5 bg-gray-500 hover:bg-gray-600 text-white rounded-lg text-sm font-bold transition relative z-10"
                >
                  Retry
                </button>
              ) : subscriptionStatus === 'loading' ? (
                <button
                  disabled
                  className="w-full py-2.5 bg-gray-200 text-gray-400 rounded-lg text-sm font-bold relative z-10"
                >
                  Checking…
                </button>
              ) : pendingPayment ? (
                <Link
                  href="/student/premium"
                  className="w-full flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-600 text-white rounded-lg text-sm font-bold transition shadow-lg shadow-amber-500/20 relative z-10"
                >
                  <Clock className="w-4 h-4" />
                  View Payment Status
                </Link>
              ) : (
                <button 
                  onClick={() => {
                    setUploadStatus('idle');
                    setUploadError(null);
                    setIsPremiumModalOpen(true);
                    if (paymentAccounts.length === 0) {
                      setAccountsLoading(true);
                      Promise.all([
                        apiClient.payment.getPaymentAccounts(),
                        apiClient.payment.getPlans(),
                      ]).then(([acctRes, planRes]) => {
                        setPaymentAccounts(acctRes.accounts || []);
                        setPlans(planRes.plans || []);
                      }).finally(() => setAccountsLoading(false));
                    }
                  }}
                  className="w-full py-2.5 bg-primary hover:bg-primary-dark text-white rounded-lg text-sm font-bold transition shadow-lg shadow-primary/20 relative z-10"
                >
                  {subscriptionStatus === 'expired' ? 'Renew Premium' : 'Upgrade to Premium'}
                </button>
              )}
            </div>
            
            {/* Account Stats */}
            <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
              <h3 className="font-bold text-black mb-4">Account Statistics</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Member Since</span>
                  <span className="text-sm font-semibold text-black">{dashboardStats?.member_since || 'Jan 2026'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Total Exams</span>
                  <span className="text-sm font-semibold text-black">{dashboardStats?.total_exams ?? 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Gaming Points</span>
                  <span className="text-sm font-semibold text-primary">{(dashboardStats?.gaming_points ?? 0).toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">Current Rank</span>
                   <span className="text-sm font-semibold text-primary">#{dashboardStats?.current_rank ?? '-'}</span>
                </div>
              </div>
            </div>

            {/* Security Info */}
            <div className="bg-linear-to-br from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
              <h3 className="font-bold text-black mb-2">Account Security</h3>
              <p className="text-sm text-gray-700 mb-4">
                Your account is secure. Last login was today at 10:30 AM.
              </p>
              <button
                onClick={() => { setIsPasswordModalOpen(true); setPasswordError(''); setPasswordSuccess(''); }}
                className="text-sm font-medium text-primary hover:underline"
              >
                Change Password →
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Premium Upgrade Modal */}
      {isPremiumModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900">Premium Upgrade</h3>
              <button
                onClick={() => setIsPremiumModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <div className="p-8">
              {uploadStatus === 'success' ? (
                <div className="text-center py-10">
                  <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                  <h4 className="text-2xl font-bold text-slate-900 mb-2">Proof Submitted!</h4>
                  <p className="text-slate-500">
                    Your payment proof has been sent to our team. We'll notify you once it's verified.
                  </p>
                </div>
              ) : (
                <div className="space-y-6">
                  <div className="bg-indigo-50 border border-indigo-100 rounded-xl p-4">
                    <h4 className="font-bold text-indigo-900 mb-2">Payment Instructions</h4>
                    <p className="text-sm text-indigo-800 leading-relaxed">
                      Please transfer <strong>{premiumPlan ? `${premiumPlan.price} ETB` : '200 ETB'}</strong> to any of the following accounts and upload a screenshot of the transaction.
                    </p>
                    {accountsLoading ? (
                      <p className="text-sm text-indigo-600 mt-2 animate-pulse">Loading accounts...</p>
                    ) : (
                      <ul className="mt-3 space-y-2 text-sm text-indigo-800 font-medium">
                        {paymentAccounts.length > 0 ? paymentAccounts.map((acc: any) => (
                          <li key={acc.id} className="flex items-start gap-2">
                            <span>•</span>
                            <span>
                              <strong>{acc.bank_name || acc.name}</strong>: {acc.account_number}
                              {acc.account_holder_name ? ` (${acc.account_holder_name})` : ''}
                              {acc.instructions ? <span className="block text-xs text-indigo-600 font-normal mt-0.5">{acc.instructions}</span> : ''}
                            </span>
                          </li>
                        )) : (
                          <>
                            <li>• Telebirr: 0905180028 (Millon Isme)</li>
                            <li>• CBE: 1000180359064 (Kebede Guta)</li>
                          </>
                        )}
                      </ul>
                    )}
                  </div>

                  <div
                    onClick={() => fileInputRef.current?.click()}
                    className={`relative border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all ${
                      previewUrl ? 'border-primary bg-primary/5' : 'border-slate-200 hover:border-primary hover:bg-slate-50'
                    }`}
                  >
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handleFileChange}
                      accept="image/*"
                      className="hidden"
                    />

                    {previewUrl ? (
                      <div className="space-y-4">
                        <img
                          src={previewUrl}
                          alt="Proof preview"
                          className="max-h-48 mx-auto rounded-lg shadow-md border border-white"
                        />
                        <p className="text-sm text-primary font-bold">Screenshot Selected</p>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedFile(null);
                            setPreviewUrl(null);
                          }}
                          className="text-xs text-rose-500 hover:underline"
                        >
                          Change Image
                        </button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="w-16 h-16 bg-slate-100 rounded-full flex items-center justify-center mx-auto">
                          <Upload className="w-8 h-8 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-slate-900 font-bold">Click to upload screenshot</p>
                          <p className="text-xs text-slate-500 mt-1">PNG, JPG up to 5MB</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {uploadStatus === 'error' && (
                    <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-600 rounded-lg text-sm">
                      <AlertCircle className="w-4 h-4" />
                      {uploadError || 'Failed to upload. Please try again.'}
                    </div>
                  )}

                  <button
                    disabled={!selectedFile || isUploading}
                    onClick={handleUploadProof}
                    className="w-full py-4 bg-primary hover:bg-primary-dark disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-xl font-bold transition flex items-center justify-center gap-3"
                  >
                    {isUploading ? (
                      <>
                        <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                        Uploading...
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="w-5 h-5" />
                        Submit for Verification
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Change Password Modal */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
            <div className="p-6 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-primary" />
                Change Password
              </h3>
              <button
                onClick={() => setIsPasswordModalOpen(false)}
                className="p-2 hover:bg-slate-100 rounded-full transition"
              >
                <X className="w-5 h-5 text-slate-400" />
              </button>
            </div>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setPasswordError('');
                setPasswordSuccess('');

                if (passwordData.new_password !== passwordData.new_password_confirmation) {
                  setPasswordError('New passwords do not match.');
                  return;
                }
                if (passwordData.new_password.length < 8) {
                  setPasswordError('New password must be at least 8 characters.');
                  return;
                }

                setIsChangingPassword(true);
                try {
                  const res = await fetch('/api/auth/change-password', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(passwordData),
                  });
                  const data = await res.json();
                  if (!res.ok) {
                    setPasswordError(data.error ?? data.message ?? 'Failed to change password.');
                  } else {
                    setPasswordSuccess('Password changed successfully!');
                    setPasswordData({ current_password: '', new_password: '', new_password_confirmation: '' });
                    setTimeout(() => setIsPasswordModalOpen(false), 1500);
                  }
                } catch {
                  setPasswordError('Network error. Please try again.');
                } finally {
                  setIsChangingPassword(false);
                }
              }}
              className="p-6 space-y-4"
            >
              {passwordError && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 text-rose-600 rounded-lg text-sm">
                  <AlertCircle className="w-4 h-4" />
                  {passwordError}
                </div>
              )}
              {passwordSuccess && (
                <div className="flex items-center gap-2 p-3 bg-emerald-50 text-emerald-600 rounded-lg text-sm">
                  <CheckCircle className="w-4 h-4" />
                  {passwordSuccess}
                </div>
              )}

              {['current_password', 'new_password', 'new_password_confirmation'].map((field) => {
                const label = field === 'current_password' ? 'Current Password'
                  : field === 'new_password' ? 'New Password'
                  : 'Confirm New Password';
                const showKey = field === 'current_password' ? 'current' : field === 'new_password' ? 'new' : 'confirm';
                return (
                  <div key={field}>
                    <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                    <div className="relative">
                      <input
                        type={showPasswordFields[showKey] ? 'text' : 'password'}
                        value={passwordData[field as keyof typeof passwordData]}
                        onChange={(e) => setPasswordData({ ...passwordData, [field]: e.target.value })}
                        className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                        required
                        minLength={8}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswordFields({ ...showPasswordFields, [showKey]: !showPasswordFields[showKey] })}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
                      >
                        {showPasswordFields[showKey] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                );
              })}

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPasswordModalOpen(false)}
                  className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isChangingPassword || !passwordData.current_password || !passwordData.new_password || !passwordData.new_password_confirmation}
                  className="flex-1 py-3 bg-primary hover:bg-primary-dark disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
                >
                  {isChangingPassword ? (
                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    'Update Password'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      </div>
      <Footer />
    </div>
  );
}
