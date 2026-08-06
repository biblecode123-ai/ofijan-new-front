"use client";

interface DashboardStats {
  member_since: string;
  total_exams: number;
  gaming_points: number;
  current_rank: number;
}

interface AccountStatsCardProps {
  dashboardStats: DashboardStats | null;
}

export default function AccountStatsCard({ dashboardStats }: AccountStatsCardProps) {
  return (
    <div className="bg-card-bg rounded-xl p-6 border border-gray-200">
      <h3 className="font-bold text-black mb-4">Account Statistics</h3>
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm text-gray-600">Member Since</span>
          <span className="text-sm font-semibold text-black">{dashboardStats?.member_since || '—'}</span>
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
          <span className="text-sm font-semibold text-primary">
            {(dashboardStats?.current_rank ?? 0) > 0 ? `#${dashboardStats?.current_rank}` : '—'}
          </span>
        </div>
      </div>
    </div>
  );
}
