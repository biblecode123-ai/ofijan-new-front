"use client";

import { useState } from 'react';
import { Lock, Eye, EyeOff, X, AlertCircle, CheckCircle, ShieldCheck } from 'lucide-react';

interface SetPasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
  /** Called after the password is set successfully — lets the page refresh the user (has_password flips to true). */
  onSuccess?: () => void;
}

/**
 * First-time password setup for social sign-ups (Telegram / Google).
 *
 * These accounts carry a random throwaway hash the user never knows, so there
 * is no "current password" field — the social session itself is the proof of
 * identity. Mirrors PasswordChangeModal's design and client-side validation
 * (min 12 + upper + lower + digit + special) so the two flows stay consistent.
 */
export default function SetPasswordModal({ isOpen, onClose, onSuccess }: SetPasswordModalProps) {
  const [passwordData, setPasswordData] = useState({
    password: '',
    password_confirmation: '',
  });
  const [showPasswordFields, setShowPasswordFields] = useState({
    new: false,
    confirm: false,
  });
  const [passwordError, setPasswordError] = useState('');
  const [passwordSuccess, setPasswordSuccess] = useState('');
  const [isSettingPassword, setIsSettingPassword] = useState(false);

  if (!isOpen) return null;

  // Must mirror the backend validation (min 12 + one of each class) so the
  // user gets immediate feedback instead of a round-trip 422.
  const PASSWORD_RULE = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]+$/;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordSuccess('');

    if (passwordData.password !== passwordData.password_confirmation) {
      setPasswordError('Passwords do not match.');
      return;
    }
    if (passwordData.password.length < 12) {
      setPasswordError('Password must be at least 12 characters.');
      return;
    }
    if (!PASSWORD_RULE.test(passwordData.password)) {
      setPasswordError('Password must include an uppercase letter, a lowercase letter, a number, and a special character (@$!%*?&).');
      return;
    }

    setIsSettingPassword(true);
    try {
      const res = await fetch('/api/auth/set-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(passwordData),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const fieldError =
          data.errors && typeof data.errors === 'object'
            ? Object.values(data.errors).flat().find((m) => typeof m === 'string')
            : null;
        setPasswordError(String(fieldError ?? data.error ?? data.message ?? 'Failed to set password.'));
      } else {
        setPasswordSuccess('Password set! You can now also sign in with your email and password.');
        setPasswordData({ password: '', password_confirmation: '' });
        onSuccess?.();
        setTimeout(() => onClose(), 1800);
      }
    } catch {
      setPasswordError('Network error. Please try again.');
    } finally {
      setIsSettingPassword(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
      <div className="bg-white rounded-2xl w-full max-w-md overflow-hidden shadow-2xl">
        <div className="p-6 border-b border-gray-100 flex items-center justify-between">
          <h3 className="text-xl font-bold text-slate-900 flex items-center gap-2">
            <Lock className="w-5 h-5 text-primary" />
            Set a Password
          </h3>
          <button onClick={onClose} className="p-2 hover:bg-slate-100 rounded-full transition">
            <X className="w-5 h-5 text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <p className="text-sm text-gray-600 flex items-start gap-2">
            <ShieldCheck className="w-4 h-4 mt-0.5 shrink-0 text-primary" />
            You signed up with a social account, so your account has no password yet. Add one so you can
            always sign in — even if you lose access to Telegram or Google.
          </p>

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

          {(['password', 'password_confirmation'] as const).map((field) => {
            const label = field === 'password' ? 'New Password' : 'Confirm New Password';
            const showKey = field === 'password' ? 'new' : 'confirm';
            return (
              <div key={field}>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">{label}</label>
                <div className="relative">
                  <input
                    type={showPasswordFields[showKey] ? 'text' : 'password'}
                    value={passwordData[field]}
                    onChange={(e) => setPasswordData({ ...passwordData, [field]: e.target.value })}
                    className="w-full pl-4 pr-12 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    required
                    minLength={12}
                    autoComplete="new-password"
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
              onClick={onClose}
              className="flex-1 py-3 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSettingPassword || !passwordData.password || !passwordData.password_confirmation}
              className="flex-1 py-3 bg-primary hover:bg-primary-dark disabled:bg-slate-200 disabled:cursor-not-allowed text-white rounded-lg font-semibold transition flex items-center justify-center gap-2"
            >
              {isSettingPassword ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Set Password'
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
