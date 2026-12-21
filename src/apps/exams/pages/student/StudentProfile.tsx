"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Edit2, Save, Crown, Lock, Trophy } from 'lucide-react';
import { leaderboardAPI } from '@shared/lib/apiClient';
import PendingPaymentBanner from '@shared/components/PendingPaymentBanner';
import { useAuth } from '@shared/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useStudentData, StudentFormData } from './useStudentData';
import PersonalInfoForm from './PersonalInfoForm';
import PreferencesSection from './PreferencesSection';
import AcademicInfoForm from './AcademicInfoForm';
import PasswordChangeModal from './PasswordChangeModal';
import SetPasswordModal from './SetPasswordModal';
import PremiumUpgradeModal from '@/shared/components/premium/PremiumUpgradeModal';
import PremiumStatusCard from './PremiumStatusCard';
import AccountStatsCard from './AccountStatsCard';
import SecurityCard from './SecurityCard';
import TelegramLinkCard from '@shared/components/auth/TelegramLinkCard';
import StaleUniversityBanner from './StaleUniversityBanner';

export default function StudentProfile() {
  const { isLoggedIn, user, refreshUser } = useAuth();
  const router = useRouter();
  const searchParams = useSearchParams();

  // Redirect logged-out visitors (effect, not render, to keep hook order valid).
  useEffect(() => {
    if (!isLoggedIn) router.replace('/login');
  }, [isLoggedIn, router]);

  const [isEditing, setIsEditing] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isSetPasswordModalOpen, setIsSetPasswordModalOpen] = useState(false);
  const [lbPositions, setLbPositions] = useState<Record<string, { position?: number; entry?: { score?: number | string; total_points?: number | string; points_earned?: number | string } | null }>>({});
  const [lbLoading, setLbLoading] = useState(true);
  const [pendingPayment, setPendingPayment] = useState<Record<string, unknown> | null>(null);
  const [pendingRetryKey, setPendingRetryKey] = useState(0);
  const universitySelectRef = useRef<HTMLSelectElement>(null);
  const departmentSelectRef = useRef<HTMLSelectElement>(null);

  /**
   * Accept BOTH plain patches and updater functions for formData.
   *
   * PersonalInfoForm / AcademicInfoForm are typed `Dispatch<SetStateAction<…>>`
   * and pass `prev => ({ … })` updaters — the old object-spread wrapper
   * silently discarded those (spreading a function yields {}), so phone,
   * telegram, department and university edits never reached state and never
   * saved. Updaters are now invoked against the current state; plain objects
   * still merge.
   */
  type ProfilePatch =
    | Partial<StudentFormData>
    | ((prev: StudentFormData) => Partial<StudentFormData> | StudentFormData);
  const mergeFormData = (update: ProfilePatch) => {
    setFormData((prev) => ({
      ...prev,
      ...(typeof update === 'function' ? update(prev) : update),
    }));
  };

  const {
    isLoading, formData, setFormData, dashboardStats, lastActivityAt,
    allCategories, categories, departments, departmentsLoading, universities, universitiesLoading,
    staleUniv, setStaleUniv, univReselectDismissed, setUnivReselectDismissed,
    handleCategoryToggle, handleSubmit, saveSuccess, saveError,
    fieldErrors, clearFieldError, isSaving, isDirty, beginEdit, cancelEdit,
  } = useStudentData();

  /** Enter edit mode: snapshot the current (saved) form so Cancel can restore it. */
  const openEditor = () => {
    beginEdit();
    setIsEditing(true);
  };

  // Refresh the auth session after a successful profile save so the
  // department/university show up everywhere immediately (e.g. the
  // one-time profile-setup banner disappears once the student completes it).
  const handleProfileSubmit = async (e: React.FormEvent) => {
    const saved = await handleSubmit(e);
    if (saved) {
      try {
        await refreshUser();
      } catch {
        /* non-fatal — the server already persisted the profile */
      }
    }
  };

  // Deep link: /student/profile?focus=security (from the password nudge
  // banner) opens the first-time Set Password modal directly.
  useEffect(() => {
    if (searchParams.get('focus') !== 'security') return;
    if (isLoading) return; // wait for user/session state before popping the modal

    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      if (user?.has_password === false) {
        setIsSetPasswordModalOpen(true);
      }
      // Clean the query param so a manual refresh doesn't re-trigger.
      router.replace('/student/profile', { scroll: false });
    })();

    return () => {
      cancelled = true;
    };
  }, [searchParams, isLoading, router, user]);

  // Deep link: /student/profile?focus=academic (from the profile-setup banner)
  // lands directly in edit mode with the academic section scrolled into view
  // and the department select focused — no hunting for the edit button.
  useEffect(() => {
    if (searchParams.get('focus') !== 'academic') return;
    if (isLoading) return; // wait for form data before scrolling/focusing

    let cancelled = false;
    (async () => {
      // Microtask deferral keeps setState out of the synchronous effect path.
      await Promise.resolve();
      if (cancelled) return;
      openEditor();

      requestAnimationFrame(() => {
        departmentSelectRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        departmentSelectRef.current?.focus({ preventScroll: true });
      });
    })();

    // Clean the query param so a manual page refresh doesn't re-trigger.
    router.replace('/student/profile', { scroll: false });

    return () => {
      cancelled = true;
    };
  }, [searchParams, isLoading, router]);

  // Deep link: /student/profile?focus=contact (from the complete-your-profile
  // reminder) opens edit mode and focuses the first empty contact field
  // (phone number, then Telegram username).
  useEffect(() => {
    if (searchParams.get('focus') !== 'contact') return;
    if (isLoading) return; // wait for form data so we know which field is empty

    let cancelled = false;
    (async () => {
      await Promise.resolve();
      if (cancelled) return;
      openEditor();

      requestAnimationFrame(() => {
        const targetId = !formData.phone.trim()
          ? 'profile-phone'
          : !formData.telegramId.trim()
            ? 'profile-telegramId'
            : 'profile-name';
        const el = document.getElementById(targetId) as HTMLInputElement | null;
        el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
        el?.focus({ preventScroll: true });
      });
    })();

    router.replace('/student/profile', { scroll: false });

    return () => {
      cancelled = true;
    };
    // formData is read once when the deep link fires.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams, isLoading, router]);

  const isPremiumUser = user?.is_premium === true;

  // Fetch the current user's leaderboard rank + score (GET /leaderboard/user/{id}).
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      (async () => {
        await Promise.resolve();
        if (!cancelled) setLbLoading(false);
      })();
      return () => {
        cancelled = true;
      };
    }
    leaderboardAPI.getUserPositions(user.id)
      .then((res) => {
        if (cancelled) return;
        const data = (res as Record<string, unknown>)?.data ?? res;
        setLbPositions(typeof data === "object" && data !== null ? (data as typeof lbPositions) : {});
      })
      .catch(() => { if (!cancelled) setLbPositions({}); })
      .finally(() => { if (!cancelled) setLbLoading(false); });
    return () => { cancelled = true; };
  }, [user?.id]);

  // Prefer all_time, then any period that has an entry.
  const lbPeriod = (() => {
    const order = ["all_time", "monthly", "weekly", "daily"];
    for (const key of order) {
      if (lbPositions[key]?.entry) return key;
    }
    return "all_time";
  })();
  const lbData = lbPositions[lbPeriod] ?? {};
  const lbPosition = lbData.position ?? null;
  const lbEntry = lbData.entry ?? null;
  const lbScore = Number(lbEntry?.total_points ?? lbEntry?.score ?? lbEntry?.points_earned ?? 0);

  // All hooks have run — only now may we branch the render.
  if (!isLoggedIn) return null;

  if (isLoading) {
    return (
      <div className="bg-gray-50 flex flex-col">
        <div className="flex-1 mx-4">
          <div className="flex justify-center items-center h-64" role="status">
            <p className="text-lg text-gray-500 animate-pulse">Loading profile...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-gray-50 flex flex-col">
      <div className="flex-1 m-4">
        <div className="space-y-6">
          <div className="flex items-start justify-between mx-4 gap-4">
            <div className="min-w-0">
              <div className="flex items-center gap-3 flex-wrap">
                <h1 className="text-3xl font-bold text-black">My Profile</h1>
                {/* Free / Premium / Tutorial badge driven by the backend is_premium / is_tutorial flag */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                    user?.is_tutorial
                      ? 'bg-purple-100 text-purple-700 border border-purple-300'
                      : isPremiumUser
                      ? 'bg-amber-100 text-amber-700 border border-amber-300'
                      : 'bg-gray-100 text-gray-600 border border-gray-300'
                  }`}
                >
                  {user?.is_tutorial ? <Crown className="w-3.5 h-3.5" /> : isPremiumUser ? <Crown className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                  {user?.is_tutorial ? 'Tutorial Student' : isPremiumUser ? 'Premium' : 'Free Plan'}
                </span>
              </div>
              <p className="text-gray-600 mt-1">Manage your account settings and preferences</p>
              {formData.name && (
                <p className="mt-2 text-sm font-semibold text-gray-700 truncate">{formData.name}</p>
              )}
              {formData.email && <p className="text-xs text-gray-500 truncate">{formData.email}</p>}
            </div>
            {!isEditing && (
              <button
                onClick={openEditor}
                className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            )}
          </div>

          <PendingPaymentBanner refreshKey={pendingRetryKey} onPendingChange={setPendingPayment} className="mx-4" />

          {saveSuccess && (
            <div role="status" className="mx-4 p-4 bg-green-50 border border-green-200 rounded-lg text-green-800 text-sm font-medium">
              ✓ Profile updated successfully!
            </div>
          )}
          {saveError && (
            <div role="alert" className="mx-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-800 text-sm font-medium">
              {saveError}
            </div>
          )}

          {staleUniv && !univReselectDismissed && (
            <StaleUniversityBanner
              onDismiss={() => setUnivReselectDismissed(true)}
              onReselect={() => {
                openEditor();
                requestAnimationFrame(() => {
                  universitySelectRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  universitySelectRef.current?.focus();
                });
              }}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <form onSubmit={handleProfileSubmit} className="space-y-6">
                <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-black mb-6">Basic Information</h2>
                  <PersonalInfoForm
                    formData={{
                      name: formData.name,
                      email: formData.email,
                      phone: formData.phone,
                      telegramId: formData.telegramId,
                    }}
                    setFormData={mergeFormData}
                    isEditing={isEditing}
                    errors={fieldErrors}
                    onClearError={clearFieldError}
                  />
                  <div className="mt-4">
                    <PreferencesSection
                      preferredCategories={formData.preferredCategories}
                      allCategories={allCategories}
                      isEditing={isEditing}
                      onToggle={handleCategoryToggle}
                    />
                  </div>
                  <div className="mt-4">
                    <AcademicInfoForm
                      formData={{
                        department: formData.department,
                        departmentId: formData.departmentId,
                        university: formData.university,
                        universityId: formData.universityId,
                        examCategoryId: formData.examCategoryId,
                        preferredCategories: formData.preferredCategories,
                      }}
                      setFormData={mergeFormData}
                      isEditing={isEditing}
                      departments={departments}
                      departmentsLoading={departmentsLoading}
                      categories={categories}
                      universities={universities}
                      universitiesLoading={universitiesLoading}
                      universitySelectRef={universitySelectRef}
                      departmentSelectRef={departmentSelectRef}
                    />
                  </div>
                </div>

                {isEditing && (
                  <div className="flex flex-col gap-3">
                    {isDirty && (
                      <p className="text-xs text-gray-500 text-center" aria-live="polite">
                        You have unsaved changes
                      </p>
                    )}
                    <div className="flex gap-4">
                      <button
                        type="button"
                        onClick={() => {
                          cancelEdit();
                          setIsEditing(false);
                        }}
                        disabled={isSaving}
                        className="flex-1 py-3 px-4 bg-gray-200 hover:bg-gray-300 text-black rounded-lg font-semibold transition disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        Cancel
                      </button>
                      <button
                        type="submit"
                        disabled={isSaving}
                        className="flex-1 py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
                      >
                        {isSaving ? (
                          <>
                            <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" aria-hidden="true" />
                            Saving…
                          </>
                        ) : (
                          <>
                            <Save className="w-5 h-5" />
                            Save Changes
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </form>
            </div>

            <div className="space-y-6">
              <PremiumStatusCard pendingPayment={pendingPayment} onUpgrade={() => setIsPremiumModalOpen(true)} refreshKey={pendingRetryKey} />
              <AccountStatsCard dashboardStats={dashboardStats} />

              {/* Leaderboard Ranking Card */}
              <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-bold text-black flex items-center gap-2">
                    <Trophy className="w-5 h-5 text-amber-500" />
                    Leaderboard Ranking
                  </h3>
                  <Link
                    href="/student/leaderboard"
                    className="text-xs font-semibold text-primary hover:text-primary-dark transition"
                  >
                    View All →
                  </Link>
                </div>

                {lbLoading ? (
                  <div className="text-center py-4">
                    <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
                    <p className="text-xs text-gray-400 mt-2">Loading your rank...</p>
                  </div>
                ) : lbEntry != null && lbPosition != null ? (
                  <>
                    {/* Rank Display */}
                    <div className="text-center mb-4">
                      <div className={`inline-flex items-center justify-center w-20 h-20 rounded-full text-3xl font-bold ${
                        lbPosition === 1 ? 'bg-gradient-to-br from-yellow-400 to-amber-500 text-white shadow-lg shadow-amber-300/30' :
                        lbPosition <= 3 ? 'bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-300/30' :
                        lbPosition <= 10 ? 'bg-gradient-to-br from-primary to-primary-dark text-white shadow-lg shadow-primary/30' :
                        'bg-gray-100 text-gray-700'
                      }`}>
                        {lbPosition === 1 ? '🥇' : lbPosition === 2 ? '🥈' : lbPosition === 3 ? '🥉' : `#${lbPosition}`}
                      </div>
                      <p className="text-sm text-gray-600 mt-2">
                        You are ranked <span className="font-bold text-primary">#{lbPosition}</span>
                      </p>
                    </div>

                    {/* Score Display */}
                    <div className="bg-primary/5 rounded-xl p-4 text-center">
                      <p className="text-xs text-gray-500 mb-1">Your Score</p>
                      <p className="text-2xl font-bold text-primary">{lbScore.toLocaleString()} pts</p>
                      <p className="text-xs text-gray-400 mt-1">{lbPeriod.replace('_', ' ')} ranking</p>
                    </div>
                  </>
                ) : (
                  <div className="text-center py-4">
                    <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
                      <Trophy className="w-8 h-8 text-gray-300" />
                    </div>
                    <p className="text-sm text-gray-600 mb-2">Not ranked yet</p>
                    <p className="text-xs text-gray-500">Take an exam to join the leaderboard</p>
                    <Link
                      href="/student/exam"
                      className="inline-block mt-3 px-4 py-2 bg-primary hover:bg-primary-dark text-white text-sm font-semibold rounded-lg transition"
                    >
                      Browse Exams
                    </Link>
                  </div>
                )}
              </div>


              <SecurityCard
                hasPassword={user?.has_password !== false}
                onSetPassword={() => setIsSetPasswordModalOpen(true)}
                onChangePassword={() => setIsPasswordModalOpen(true)}
                lastActivityAt={lastActivityAt}
              />
              <TelegramLinkCard
                telegram={user?.telegram ?? null}
                onLinked={() => void refreshUser()}
                canUnlink={user?.has_password !== false || user?.google_linked === true}
                onRequestSetPassword={() => setIsSetPasswordModalOpen(true)}
              />
            </div>
          </div>
        </div>
      </div>

      <PremiumUpgradeModal isOpen={isPremiumModalOpen} onClose={() => setIsPremiumModalOpen(false)} onSuccess={() => setPendingRetryKey((k) => k + 1)} />
      <PasswordChangeModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
      <SetPasswordModal
        isOpen={isSetPasswordModalOpen}
        onClose={() => setIsSetPasswordModalOpen(false)}
        onSuccess={() => void refreshUser()}
      />
    </div>
  );
}
