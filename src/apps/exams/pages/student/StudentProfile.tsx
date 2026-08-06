"use client";

import { useState, useRef } from 'react';
import { Edit2, Save, Crown, Lock } from 'lucide-react';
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
                {/* Free / Premium badge driven by the backend is_premium flag */}
                <span
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wide ${
                    isPremiumUser
                      ? 'bg-amber-100 text-amber-700 border border-amber-300'
                      : 'bg-gray-100 text-gray-600 border border-gray-300'
                  }`}
                >
                  {isPremiumUser ? <Crown className="w-3.5 h-3.5" /> : <Lock className="w-3 h-3" />}
                  {isPremiumUser ? 'Premium' : 'Free Plan'}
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
