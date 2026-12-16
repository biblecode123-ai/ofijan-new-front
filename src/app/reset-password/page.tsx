"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Lock, Eye, EyeOff, AlertCircle, CheckCircle, Loader2 } from 'lucide-react';
import { Suspense, useState } from 'react';

function ResetPasswordForm() {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // token + email arrive in the query string from the emailed link.
  // They are read at submit time so a stale token after navigation
  // (or a retry after failure) still uses the URL the user received.
  const readCredentials = () => {
    const params = new URLSearchParams(window.location.search);
    return { token: params.get('token') ?? '', email: params.get('email') ?? '' };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const { token, email } = readCredentials();
    if (!token || !email) {
      setError('This reset link is incomplete. Please request a new password reset email.');
      return;
    }
    if (password.length < 8) {
      setError('Password must be at least 8 characters.');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);
    try {
      const response = await fetch('/api/auth/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, token, password, password_confirmation: confirmPassword }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        setError(data.error ?? 'This reset link is invalid or has expired.');
        return;
      }

      setSuccess(true);
      // Redirect to login after a beat so the success state is readable.
      setTimeout(() => router.replace('/login'), 1800);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mist flex items-start justify-center pt-12 px-4 sm:px-8 relative overflow-hidden font-sans">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-6xl relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        {/* Left Section - Branding (matches /forgot-password) */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-8">
          <Link href="/" className="inline-flex items-center gap-4 group">
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center bg-white border border-line overflow-hidden">
              <Image src="/images/olmlnew.png" alt="Ofijan Logo" width={96} height={96} priority className="object-contain" />
            </div>
            <span className="font-display text-6xl lg:text-7xl font-extrabold text-ink tracking-tight">Ofijan</span>
          </Link>

          <div className="space-y-4">
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-ink">
              Choose a new password
            </h1>
          </div>
        </div>

        {/* Right Section - Reset Form */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-line overflow-hidden relative">
          <div className="text-center mb-6">
            <p className="text-lg text-ink-soft max-w-md leading-relaxed">
              Enter a new password for your account.
            </p>
            <h2 className="sr-only">Reset password form</h2>
          </div>

          {success ? (
            <div role="status" className="rounded-xl bg-emerald-50 px-4 py-4 text-sm text-emerald-700 flex items-start gap-2 border border-emerald-200">
              <CheckCircle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <p className="font-semibold">Password reset successfully.</p>
                <p className="mt-1">Redirecting you to the login page…</p>
              </div>
            </div>
          ) : (
            <>
              {error && (
                <div role="alert" className="rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-center gap-2 border border-destructive/20 mb-4">
                  <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span className="font-medium">{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label htmlFor="password" className="block text-xs font-semibold text-ink-soft mb-1.5 uppercase tracking-wide">
                    New password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
                    <input
                      id="password"
                      type={showPassword ? 'text' : 'password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      aria-describedby="new-password-hint"
                      className="w-full pl-10 pr-10 py-2.5 border border-line rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                      placeholder="At least 8 characters"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-ink-soft hover:text-ink transition-colors"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <p id="new-password-hint" className="mt-1 text-[11px] text-ink-soft">At least 8 characters.</p>
                </div>

                <div>
                  <label htmlFor="confirmPassword" className="block text-xs font-semibold text-ink-soft mb-1.5 uppercase tracking-wide">
                    Confirm new password
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft pointer-events-none" />
                    <input
                      id="confirmPassword"
                      type={showPassword ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                      minLength={8}
                      required
                      className="w-full pl-10 pr-4 py-2.5 border border-line rounded-xl text-sm focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 transition"
                      placeholder="Re-enter your new password"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Resetting…</span>
                    </>
                  ) : (
                    <span>Reset Password</span>
                  )}
                </button>
              </form>

              <p className="text-center text-xs text-ink-soft mt-4">
                Remembered it?{' '}
                <Link href="/login" className="text-primary font-semibold hover:text-primary-dark transition-colors">
                  Back to login
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-mist" />}>
      <ResetPasswordForm />
    </Suspense>
  );
}
