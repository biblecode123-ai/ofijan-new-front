"use client";

import Link from 'next/link';
import Image from 'next/image';
import { Trophy, Mail, ArrowLeft, CheckCircle, AlertCircle, Sparkles } from 'lucide-react';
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
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-start justify-center pt-12 px-4 sm:px-8 relative overflow-hidden font-sans">
      {/* Animated background elements */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-[#594fb6]/5 rounded-full blur-3xl animate-pulse" />
        <div className="absolute top-1/4 -right-32 w-80 h-80 bg-purple-300/10 rounded-full blur-3xl animate-pulse delay-1000" />
        <div className="absolute -bottom-32 left-1/4 w-96 h-96 bg-indigo-300/10 rounded-full blur-3xl animate-pulse delay-2000" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-primary/5 rounded-full blur-3xl" />
        {/* Floating particles */}
        <div className="absolute top-20 left-20 w-2 h-2 bg-primary/20 rounded-full animate-bounce" style={{ animationDelay: '0s' }} />
        <div className="absolute top-40 right-40 w-3 h-3 bg-primary/10 rounded-full animate-bounce" style={{ animationDelay: '0.5s' }} />
        <div className="absolute bottom-32 left-32 w-2 h-2 bg-primary/15 rounded-full animate-bounce" style={{ animationDelay: '1s' }} />
        <div className="absolute bottom-40 right-20 w-2 h-2 bg-primary/20 rounded-full animate-bounce" style={{ animationDelay: '1.5s' }} />
      </div>

      <div className="w-full max-w-6xl relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center">
        {/* Left Section - Branding */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-8">
          <Link href="/" className="inline-flex items-center gap-4 group">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/15 rounded-2xl blur-xl animate-pulse" />
              <div className="relative w-24 h-24 rounded-2xl flex items-center justify-center shadow-lg bg-white border border-gray-150 group-hover:scale-110 transition-transform overflow-hidden">
                <Image src="/images/olmlnew.png" alt="Ofijan Logo" width={96} height={96} priority className="object-contain" />
              </div>
              <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-500 animate-spin" />
            </div>
            <span className="text-6xl lg:text-7xl font-extrabold bg-gradient-to-r from-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent tracking-tight">Ofijan</span>
          </Link>
          
          <div className="text-gray-900 space-y-4">
            <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
              <span className="bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
                Reset Your Password
              </span>
            </h2>
            <p className="text-lg text-gray-600 max-w-md leading-relaxed">
              Forgot your password? No worries. Enter your email address and we'll send you a link to reset it.
            </p>
          </div>
        </div>

        {/* Right Section - Forgot Password Form */}
        <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 shadow-[0_20px_50px_rgba(89,79,182,0.08)] border border-gray-100 overflow-hidden relative">
          {/* Decorative gradient blob */}
          <div className="absolute -top-10 -right-20 w-35 h-35 bg-gradient-to-br from-[#594fb6]/10 to-[#7c6fe6]/10 rounded-full blur-2xl pointer-events-none" />
          <div className="text-center mb-6 relative z-10">
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent mb-2">
              Reset Password
            </h1>
            <p className="text-gray-600 font-medium">Enter your email to receive a reset link</p>
          </div>

          {successMessage && (
            <div className="rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-600 flex items-center gap-2 border border-green-100 relative z-10">
              <CheckCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{successMessage}</span>
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-2 border border-red-100 relative z-10">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1 flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#594fb6]" />
                Email Address
              </label>
              <div className="relative group">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-4 py-3 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all shadow-sm group-hover:border-gray-300"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full py-3.5 bg-[#594fb6] hover:bg-[#4a409d] disabled:cursor-not-allowed text-white rounded-2xl font-bold transition-all shadow-[0_10px_30px_rgba(89,79,182,0.4)] hover:shadow-[0_15px_40px_rgba(89,79,182,0.5)] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                'Send Reset Link'
              )}
            </button>

            <div className="text-center mt-4">
              <Link href="/login" className="inline-flex items-center gap-2 text-sm font-bold text-[#594fb6] hover:text-[#4a409d] transition-all group">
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