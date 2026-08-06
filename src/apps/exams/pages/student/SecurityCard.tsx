"use client";

interface SecurityCardProps {
  onChangePassword: () => void;
}

export default function SecurityCard({ onChangePassword }: SecurityCardProps) {
  return (
    <div className="bg-linear-to-br from-green-50 to-blue-50 rounded-xl p-6 border border-green-200">
      <h3 className="font-bold text-black mb-2">Account Security</h3>
      <p className="text-sm text-gray-700 mb-4">
        Your account is secure. Last login was today at 10:30 AM.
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
