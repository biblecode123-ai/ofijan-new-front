"use client";

interface SecurityCardProps {
  onChangePassword: () => void;
  /** ISO timestamp of the user's last activity (from /student/activities/summary). */
  lastActivityAt?: string | null;
}

function formatLastActivity(iso?: string | null): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function SecurityCard({ onChangePassword, lastActivityAt }: SecurityCardProps) {
  const lastActivity = formatLastActivity(lastActivityAt);
  return (
    <div className="bg-linear-to-br from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
      <h3 className="font-bold text-black mb-2">Account Security</h3>
      <p className="text-sm text-gray-700 mb-4">
        {lastActivity
          ? `Your account is secure. Last activity was ${lastActivity}.`
          : 'Your account is secure.'}
      </p>
      <button
        onClick={onChangePassword}
        className="text-sm font-medium text-primary hover:underline"
      >
        Change Password →
      </button>
    </div>
  );
}
