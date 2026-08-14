"use client";

import { useState, useRef, useEffect } from 'react';
import Link from 'next/link';
import { Edit2, Save, Crown, Lock, Trophy, MessageSquare } from 'lucide-react';
import { leaderboardApi, tutorMessageApi } from '@shared/lib/api';
import Navbar from '@shared/components/Navbar';
import Footer from '@shared/components/Footer';
import PendingPaymentBanner from '@shared/components/PendingPaymentBanner';
import { useAuth } from '@shared/contexts/AuthContext';
import { useRouter } from 'next/navigation';
import { useStudentData } from './useStudentData';
import PersonalInfoForm from './PersonalInfoForm';
import PreferencesSection from './PreferencesSection';
import AcademicInfoForm from './AcademicInfoForm';
import PasswordChangeModal from './PasswordChangeModal';
import PremiumUpgradeModal from './PremiumUpgradeModal';
import PremiumStatusCard from './PremiumStatusCard';
import AccountStatsCard from './AccountStatsCard';
import SecurityCard from './SecurityCard';
import StaleUniversityBanner from './StaleUniversityBanner';

export default function StudentProfile() {
  const { isLoggedIn, user } = useAuth();
  const router = useRouter();

  if (!isLoggedIn) {
    router.push('/login');
    return null;
  }

  const [isEditing, setIsEditing] = useState(false);
  const [isPremiumModalOpen, setIsPremiumModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [lbPositions, setLbPositions] = useState<Record<string, { position?: number; entry?: { score?: number | string; total_points?: number | string; points_earned?: number | string } | null }>>({});
  const [lbLoading, setLbLoading] = useState(true);
  const [unreadCount, setUnreadCount] = useState<number | null>(null);
  const [pendingPayment, setPendingPayment] = useState<any>(null);
  const [pendingRetryKey, setPendingRetryKey] = useState(0);
  const universitySelectRef = useRef<HTMLSelectElement>(null);

  const {
    isLoading, formData, setFormData, dashboardStats, lastActivityAt,
    allCategories, departments, departmentsLoading, universities,
    staleUniv, setStaleUniv, univReselectDismissed, setUnivReselectDismissed,
    handleCategoryToggle, handleSubmit,
  } = useStudentData();

  const isPremiumUser = user?.is_premium === true;

  // Fetch the current user's leaderboard rank + score (GET /leaderboard/user/{id}).
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setLbLoading(false);
      return;
    }
    leaderboardApi.getUserPositions(user.id)
      .then((res) => {
        if (cancelled) return;
        const data = (res as Record<string, unknown>)?.data ?? res;
        setLbPositions(typeof data === "object" && data !== null ? (data as typeof lbPositions) : {});
      })
      .catch(() => { if (!cancelled) setLbPositions({}); })
      .finally(() => { if (!cancelled) setLbLoading(false); });
    return () => { cancelled = true; };
  }, [user?.id]);

  // Fetch the user's total unread tutor messages — one request on load.
  // Uses GET /messages/conversations (not GET /messages) because it returns
  // authoritative per-conversation unread_count; a single page of /messages
  // would only see the newest 10 and undercount.
  useEffect(() => {
    let cancelled = false;
    if (!user?.id) {
      setUnreadCount(null);
      return;
    }
    tutorMessageApi.getConversations()
      .then((res) => {
        if (cancelled) return;
        const data = (res as { data?: Array<{ unread_count?: number }> })?.data;
        const total = Array.isArray(data)
          ? data.reduce((sum, c) => sum + (Number(c?.unread_count) || 0), 0)
          : 0;
        setUnreadCount(total);
      })
      .catch(() => { if (!cancelled) setUnreadCount(0); });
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
                onClick={() => setIsEditing(true)}
                className="flex items-center gap-2 px-4 py-2 bg-primary hover:bg-primary-dark text-white rounded-lg font-semibold transition"
              >
                <Edit2 className="w-4 h-4" />
                Edit Profile
              </button>
            )}
          </div>

          <PendingPaymentBanner refreshKey={pendingRetryKey} onPendingChange={setPendingPayment} className="mx-4" />

          {staleUniv && !univReselectDismissed && (
            <StaleUniversityBanner
              onDismiss={() => setUnivReselectDismissed(true)}
              onReselect={() => {
                setIsEditing(true);
                requestAnimationFrame(() => {
                  universitySelectRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
                  universitySelectRef.current?.focus();
                });
              }}
            />
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
                  <h2 className="text-xl font-bold text-black mb-6">Basic Information</h2>
                  <PersonalInfoForm
                    formData={{
                      name: formData.name,
                      email: formData.email,
                      phone: formData.phone,
                      telegramId: formData.telegramId,
                    }}
                    setFormData={(newData) => setFormData(prev => ({ ...prev, ...newData }))}
                    isEditing={isEditing}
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
                        preferredCategories: formData.preferredCategories,
                      }}
                      setFormData={(newData) => setFormData(prev => ({ ...prev, ...newData }))}
                      isEditing={isEditing}
                      departments={departments}
                      departmentsLoading={departmentsLoading}
                      universities={universities}
                      universitySelectRef={universitySelectRef}
                    />
                  </div>
                </div>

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

            <div className="space-y-6">
              <PremiumStatusCard pendingPayment={pendingPayment} onUpgrade={() => setIsPremiumModalOpen(true)} refreshKey={pendingRetryKey} />
              <AccountStatsCard dashboardStats={dashboardStats} />

              {/* Leaderboard — moved here from the navbar; shows the user's own rank + score */}
              <Link
                href="/student/leaderboard"
                className="block bg-card-bg rounded-xl p-5 border border-gray-200 hover:border-primary/40 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-amber-400 to-yellow-500 flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <Trophy className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-black text-sm group-hover:text-primary transition-colors">Leaderboard</h3>
                      {lbLoading ? (
                        <span className="text-[11px] text-gray-400 animate-pulse">Loading rank...</span>
                      ) : lbEntry != null && lbPosition != null ? (
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          lbPosition === 1
                            ? 'bg-yellow-100 text-yellow-700 border border-yellow-300'
                            : lbPosition <= 3
                              ? 'bg-amber-50 text-amber-700 border border-amber-300'
                              : 'bg-primary/10 text-primary border border-primary/20'
                        }`}>
                          #{lbPosition}
                        </span>
                      ) : null}
                    </div>
                    {!lbLoading && lbEntry != null && lbPosition != null ? (
                      <p className="text-xs text-gray-500 mt-0.5">
                        <span className="font-bold text-gray-800">{lbScore.toLocaleString()}</span> pts · {lbPeriod.replace('_', ' ')}
                      </p>
                    ) : !lbLoading ? (
                      <p className="text-xs text-gray-500 mt-0.5">Not ranked yet — take an exam to join →</p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-0.5">See how you rank against other students →</p>
                    )}
                  </div>
                </div>
              </Link>

              {/* Messages — tutor conversations (backend: GET /messages/conversations) */}
              <Link
                href="/student/messages"
                className="block bg-card-bg rounded-xl p-5 border border-gray-200 hover:border-primary/40 hover:shadow-md transition-all group"
              >
                <div className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-primary to-primary-dark flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform">
                    <MessageSquare className="w-5 h-5 text-white" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-bold text-black text-sm group-hover:text-primary transition-colors">Messages</h3>
                      {unreadCount != null && unreadCount > 0 && (
                        <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center shadow-sm">
                          {unreadCount > 99 ? '99+' : unreadCount}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-gray-500 mt-0.5 truncate">
                      {unreadCount != null && unreadCount > 0
                        ? `${unreadCount} unread · Chat with your tutors →`
                        : 'Chat with your tutors →'}
                    </p>
                  </div>
                </div>
              </Link>

              <SecurityCard onChangePassword={() => setIsPasswordModalOpen(true)} lastActivityAt={lastActivityAt} />
            </div>
          </div>
        </div>
      </div>

      <PremiumUpgradeModal isOpen={isPremiumModalOpen} onClose={() => setIsPremiumModalOpen(false)} onSuccess={() => setPendingRetryKey((k) => k + 1)} />
      <PasswordChangeModal isOpen={isPasswordModalOpen} onClose={() => setIsPasswordModalOpen(false)} />
      <Footer />
    </div>
  );
}
