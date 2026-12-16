"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Mail, ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import { useState } from 'react';

import { useTrafficTracker } from '../hooks/useTraffic';

export default function ForgotPasswordPage() {
  useTrafficTracker('static', 'forgot-password');
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.trim().toLowerCase() }),
      });

      if (!response.ok) {
        throw new Error('Failed to send reset email');
      }

      setSuccessMessage('If an account exists with that email, we\'ll send you a reset link.');
    } catch {
      setError('Something went wrong. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-mist flex items-start justify-center pt-12 px-4 sm:px-8 relative overflow-hidden font-sans">
      {/* Quiet violet-tinted background — no animated blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-6xl relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        {/* Left Section - Branding */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-8">
          <Link href="/" className="inline-flex items-center gap-4 group">
            <div className="w-24 h-24 rounded-2xl flex items-center justify-center bg-white border border-line overflow-hidden">
              <Image src="/images/olmlnew.png" alt="Ofijan Logo" width={96} height={96} priority className="object-contain" />
            </div>
            <span className="font-display text-6xl lg:text-7xl font-extrabold text-ink tracking-tight">Ofijan</span>
          </Link>
          
          <div className="space-y-4">
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight text-ink">
              Reset your password
            </h1>
          </div>
        </div>

        {/* Right Section - Forgot Password Form */}
        <div className="bg-white rounded-2xl p-6 sm:p-8 border border-line overflow-hidden relative">
          <div className="text-center mb-6">
            <p className="text-lg text-ink-soft max-w-md leading-relaxed">
              Forgot your password? Enter your email address and we'll send you a link to reset it.
            </p>
            <h2 className="sr-only">Reset password form</h2>
          </div>

          {successMessage && (
            <div role="status" className="rounded-xl bg-primary/10 px-4 py-3 text-sm text-primary flex items-center gap-2 border border-primary/20">
              <CheckCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {error && (
            <div role="alert" className="rounded-xl bg-destructive/5 px-4 py-3 text-sm text-destructive flex items-center gap-2 border border-destructive/20">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label htmlFor="forgot-email" className="text-sm font-bold text-ink flex items-center gap-2">
                <Mail className="w-4 h-4 text-primary" aria-hidden="true" />
                Email Address
              </label>
              <div className="relative">
                <input
                  id="forgot-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary focus:bg-white text-ink placeholder-ink-soft transition-all"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-primary hover:bg-primary-dark disabled:cursor-not-allowed text-white rounded-xl font-bold transition-all flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Send Reset Link'
              )}
            </button>

            <div className="text-center mt-4">
              <Link href="/login" className="inline-flex items-center gap-2 text-sm font-bold text-primary hover:text-primary-dark transition-all group">
                <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
                Back to Login
              </Link>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}