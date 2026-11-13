import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { BookOpen, Building2, GraduationCap, TrendingUp, Target, Trophy, Lock, Users, School, Book } from 'lucide-react';
import { Skeleton } from '@shared/components/Skeleton';
import { apiClient } from '@shared/lib/apiClient';
import PremiumOpportunityCard from './PremiumOpportunityCard';

export default function PersonalizedDashboard({ data, user }: { data: any; user: any }) {
  const { stats, recent_attempts, recommended_exams, subscription_status } = data;
  const [communityStats, setCommunityStats] = useState({
    sameDepartment: 0,
    sameUniversityDepartment: 0,
    otherUniversityDepartment: 0,
    loading: true
  });

  useEffect(() => {
    apiClient.student.getCommunityStats().then(res => {
      setCommunityStats({
        sameDepartment: res.same_department || 0,
        sameUniversityDepartment: res.same_university_department || 0,
        otherUniversityDepartment: res.other_university_department || 0,
        loading: false
      });
    });
  }, []);

  return (
    <div className="space-y-8 mb-12">
      {/* Welcome Section */}
      <div className="bg-white rounded-2xl p-6 border border-line shadow-sm">
        <h1 className="text-2xl font-bold text-ink">Welcome back, {user.name} 👋</h1>
        <p className="text-ink-soft mt-1">
          University: {user.university?.name || 'Not set'} | 
          Department: {user.department?.name || 'Not set'} | 
          Category: {user.exam_category?.name || 'Not set'}
        </p>
      </div>

      {/* Personalized Premium opportunity — real counts for this student's
          department, computed by the backend. */}
      <PremiumOpportunityCard />

      {/* Recently Added Exams */}
      {recommended_exams && recommended_exams.length > 0 && (
        <div>
          <h2 className="text-lg font-bold text-ink mb-4">🆕 Recently Added Exams</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {recommended_exams.slice(0, 3).map((exam: any) => (
              <Link key={exam.id} href={`/student/exam/${exam.id}/select-mode`} className="bg-white p-4 rounded-xl border border-line hover:border-primary">
                <h3 className="font-semibold text-ink">{exam.name}</h3>
                <p className="text-xs text-ink-soft mt-1">Added: {new Date(exam.created_at).toLocaleDateString()}</p>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* Department Statistics */}
      <div className="bg-primary/5 rounded-2xl p-6 border border-primary/10">
        <h2 className="text-lg font-bold text-ink mb-4">📊 Your Department</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm">
             <p className="text-xs text-ink-soft">Total Exams</p>
             <p className="text-xl font-bold text-primary">{stats.total_exams_taken}</p>
          </div>
        </div>
      </div>

      <hr className="border-line" />

      {/* Student Community Section */}
      <div className="space-y-6">
        <h2 className="text-xl font-bold text-ink flex items-center gap-2">
           <Users className="w-5 h-5 text-primary" /> 👥 Your Ofijan Community
        </h2>
        
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl border border-line shadow-sm">
            <Users className="w-6 h-6 text-primary mb-3" />
            <p className="text-3xl font-bold text-ink">
              {communityStats.loading ? <Skeleton className="w-12 h-8" /> : communityStats.sameDepartment}
            </p>
            <p className="text-sm text-ink-soft mt-1">students are registered from your department.</p>
            {communityStats.sameDepartment === 0 && <p className="text-xs text-primary mt-2">🎉 You’re the first student from your department on Ofijan!</p>}
          </div>

          <div className="bg-white p-6 rounded-xl border border-line shadow-sm">
            <School className="w-6 h-6 text-primary mb-3" />
            <p className="text-3xl font-bold text-ink">
              {communityStats.loading ? <Skeleton className="w-12 h-8" /> : communityStats.sameUniversityDepartment}
            </p>
            <p className="text-sm text-ink-soft mt-1">students from your university study the same department.</p>
            {communityStats.sameUniversityDepartment === 0 && <p className="text-xs text-ink-soft mt-2">0 students from your university are currently studying the same department.</p>}
          </div>

          <div className="bg-white p-6 rounded-xl border border-line shadow-sm">
            <Book className="w-6 h-6 text-primary mb-3" />
            <p className="text-3xl font-bold text-ink">
              {communityStats.loading ? <Skeleton className="w-12 h-8" /> : communityStats.otherUniversityDepartment}
            </p>
            <p className="text-sm text-ink-soft mt-1">students from other universities study the same department.</p>
            {communityStats.otherUniversityDepartment === 0 && <p className="text-xs text-ink-soft mt-2">0 students from other universities are currently studying the same department.</p>}
          </div>
        </div>
      </div>

      <hr className="border-line" />

      {/* Premium Section */}
      {subscription_status && !subscription_status.is_active && (
        <div className="bg-gradient-to-r from-amber-50 to-orange-50 rounded-2xl p-6 border border-amber-200">
           <h3 className="font-bold text-amber-900 flex items-center gap-2">
             <Lock className="w-5 h-5" /> Premium
           </h3>
           <p className="text-sm text-amber-800 mt-2">Unlock the complete exam collection for your department.</p>
           <Link href="/student/upgrade" className="inline-block mt-4 px-4 py-2 bg-amber-600 text-white rounded-lg text-sm font-semibold hover:bg-amber-700">
             View Premium Access
           </Link>
        </div>
      )}
    </div>
  );
}
