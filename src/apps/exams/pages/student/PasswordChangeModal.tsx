"use client";

import { useState } from 'react';
import { Lock, Eye, EyeOff, X, AlertCircle, CheckCircle } from 'lucide-react';

interface PasswordChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function PasswordChangeModal(props: PasswordChangeModalProps) {
  const { isOpen, onClose } = props;
  const [passwordData, setPasswordData] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  });
  const [showPasswordFields, setShowPasswordFields] = useState({
    current: false,
    new: false,
    confirm: false,
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  if (!isOpen) return null;

  // Must mirror the backend validation (min 12 + one of each class) so the
  // user gets immediate feedback instead of a round-trip 422.
  const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwordData.password !== passwordData.password_confirmation) {
      setPasswordError('New passwords do not match.');
      return;
    }
    if (passwordData.password.length < 12) {
      setPasswordError('New password must be at least 12 characters.');
      return;
    }
    if (!PASSWORD_RULE.test(passwordData.password)) {
      setPasswordError('New password must include an uppercase letter, a lowercase letter, a number, and a special character (@$!%*?&).');
      return;
    }

    setIsChangingPassword(true);
    try {
      const url = props.adminReset ? `/api/auth/change-password?userId=${props.adminReset.userId}` : '/api/auth/change-password';
      const body: any = { password: passwordData.password, password_confirmation: passwordData.password_confirmation };
      if (!props.adminReset) {
        body.current_password = passwordData.current_password;
      }

      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      const data = await res.json();
      if (!res.ok) {
        // Surface the first field error from the backend's errors object if
        // present (e.g. "Current password is incorrect"), else the message.
        const fieldError =
          data.errors && typeof data.errors === 'object'
            ? Object.values(data.errors).flat().find((m) => typeof m === 'string')
            : null;
        setPasswordError(String(fieldError ?? data.error ?? data.message ?? 'Failed to change password.'));
      } else {
        setPasswordSuccess('Password changed successfully!');
        setPasswordData({ current_password: '', password: '', password_confirmation: '' });
        setTimeout(() => onClose(), 1500);
      }
    } catch {
      setPasswordError('Network error. Please try again.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            Change Password
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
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

          {/* Only show current password field if not performing an admin reset */}
          {!props.adminReset && (
            <div key="current_password">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Current Password</label>
              <div className="relative">
                <input
                  type={showPasswordFields.current ? 'text' : 'password'}
                  value={passwordData.current_password}
                  onChange={(e) => setPasswordData({ ...passwordData, current_password: e.target.value })}
                  className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPasswordFields({ ...showPasswordFields, current: !showPasswordFields.current })}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
                >
                  {showPasswordFields.current ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          )}

          <div key="password">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">New Password</label>
            <div className="relative">
              <input
                type={showPasswordFields.new ? 'text' : 'password'}
                value={passwordData.password}
                onChange={(e) => setPasswordData({ ...passwordData, password: e.target.value })}
                className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                required
                minLength={12}
              />
              <button
                type="button"
                onClick={() => setShowPasswordFields({ ...showPasswordFields, new: !showPasswordFields.new })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
              >
                {showPasswordFields.new ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div key="password_confirmation">
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Confirm New Password</label>
            <div className="relative">
              <input
                type={showPasswordFields.confirm ? 'text' : 'password'}
                value={passwordData.password_confirmation}
                onChange={(e) => setPasswordData({ ...passwordData, password_confirmation: e.target.value })}
                className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                required
                minLength={12}
              />
              <button
                type="button"
                onClick={() => setShowPasswordFields({ ...showPasswordFields, confirm: !showPasswordFields.confirm })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-primary"
              >
                {showPasswordFields.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isChangingPassword || !passwordData.password || !passwordData.password_confirmation || (!props.adminReset && !passwordData.current_password)}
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
  );
}
// Add props interface
interface PasswordChangeModalProps {
  isOpen: boolean;
  onClose: () => void;
  adminReset?: { userId: number | string };
}
