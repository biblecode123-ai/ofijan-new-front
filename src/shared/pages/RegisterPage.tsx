"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User, CheckCircle, Eye, EyeOff, AlertCircle, ArrowRight, BookOpen, Award, Target, Sparkles } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../contexts/AuthContext';

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          email: email.trim().toLowerCase(),
          password,
        }),
      });

      const data: Record<string, unknown> = await response.json();

      if (!response.ok) {
        if (data.errors && typeof data.errors === 'object') {
          const firstError = Object.values(data.errors as Record<string, string[]>)[0][0];
          setError(firstError);
        } else {
          setError((data.error as string) ?? (data.message as string) ?? 'Registration failed.');
        }
        return;
      }

      if (data.token && typeof data.token === 'string' && data.user) {
        login(data.token, data.user as any);
      } else if (data.token && typeof data.token === 'string') {
        localStorage.setItem('token', data.token);
      }
      router.replace('/student/dashboard');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-white to-gray-100 flex items-start justify-center pt-12 px-4 sm:px-8 relative overflow-hidden">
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

      <div className="w-full max-w-6xl relative z-10 grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center mb-4">
        {/* Left Section - Branding */}
        <div className="flex flex-col items-center lg:items-start text-center lg:text-left space-y-8">
          <Link href="/" className="inline-flex items-center gap-4 group">
            <div className="relative">
              <div className="absolute inset-0 bg-primary/15 rounded-2xl blur-xl animate-pulse" />
              <div className="relative w-24 h-24 rounded-2xl flex items-center justify-center shadow-lg bg-white border border-gray-150 group-hover:scale-110 transition-transform overflow-hidden">
                <img src="/images/olmlnew.png" alt="Ofijan Logo" className="w-full h-full object-contain" />
              </div>
              <Sparkles className="absolute -top-2 -right-2 w-6 h-6 text-yellow-500 animate-spin" />
            </div>
            <span className="text-6xl lg:text-7xl font-extrabold bg-gradient-to-r from-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent tracking-tight">Ofijan</span>
          </Link>
          
          <div className="text-gray-900 space-y-4">
            <h2 className="text-3xl lg:text-4xl font-bold leading-tight">
              <span className="bg-gradient-to-r from-gray-900 via-primary to-gray-900 bg-clip-text text-transparent">
                Join Our Learning Community
              </span>
            </h2>
            <p className="text-lg text-gray-600 max-w-md leading-relaxed">
              Create your account and start your journey to academic excellence with our comprehensive learning platform.
            </p>
          </div>

          {/* Feature highlights */}
          {/* <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full max-w-lg">
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 hover:bg-white/15 transition-all group">
              <BookOpen className="w-8 h-8 text-white/90 mb-2 group-hover:scale-110 transition-transform" />
              <p className="text-white/90 font-semibold text-sm">Study Materials</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 hover:bg-white/15 transition-all group">
              <Target className="w-8 h-8 text-white/90 mb-2 group-hover:scale-110 transition-transform" />
              <p className="text-white/90 font-semibold text-sm">Practice Tests</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-4 border border-white/20 hover:bg-white/15 transition-all group">
              <Award className="w-8 h-8 text-white/90 mb-2 group-hover:scale-110 transition-transform" />
              <p className="text-white/90 font-semibold text-sm">Track Progress</p>
            </div>
          </div> */}
        </div>

        {/* Right Section - Register Form */}
        <div className="bg-white rounded-[2.5rem] p-6 sm:p-8 shadow-[0_20px_50px_rgba(89,79,182,0.08)] border border-gray-100 overflow-hidden relative">
          {/* Decorative gradient blob */}
          <div className="absolute -top-10 -right-20 w-35 h-35 bg-gradient-to-br from-[#594fb6]/10 to-[#7c6fe6]/10 rounded-full blur-2xl pointer-events-none" />
          <div className="text-center mb-6 relative z-10">
            <h1 className="text-3xl font-extrabold bg-gradient-to-r from-[#594fb6] to-[#7c6fe6] bg-clip-text text-transparent mb-2">
              Create Account
            </h1>
            <p className="text-gray-600 font-medium">Join thousands of students preparing for success</p>
          </div>

          {error && (
            <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-2 border border-red-100 relative z-10">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4 relative z-10">
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1 flex items-center gap-2">
                <User className="w-4 h-4 text-[#594fb6]" />
                Full Name
              </label>
              <div className="relative group">
                <input
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-4 py-3 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all shadow-sm group-hover:border-gray-300"
                  placeholder="Abebe Kebede"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1 flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#594fb6]" />
                Email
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

            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1 flex items-center gap-2">
                <Lock className="w-4 h-4 text-[#594fb6]" />
                Password
              </label>
              <div className="relative group">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 pr-12 py-3 bg-gradient-to-br from-gray-50 to-gray-100 border-2 border-gray-200 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/30 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all shadow-sm group-hover:border-gray-300"
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-3 cursor-pointer group px-1">
              <div className="relative flex items-center">
                <input type="checkbox" checked={agreedToTerms} onChange={(e) => setAgreedToTerms(e.target.checked)} className="peer sr-only" />
                <div className="w-5 h-5 border-2 border-gray-300 rounded-md peer-checked:bg-gradient-to-r peer-checked:from-[#594fb6] peer-checked:to-[#7c6fe6] peer-checked:border-transparent transition-all shadow-sm" />
                <CheckCircle className="absolute inset-0 w-5 h-5 text-white scale-0 peer-checked:scale-75 transition-transform" />
              </div>
              <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900">
                I agree to the <Link href="/terms" className="text-[#594fb6] font-bold">Terms</Link> and <Link href="/privacy" className="text-[#594fb6] font-bold">Privacy Policy</Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !name || !email || !password || !agreedToTerms}
              className="w-full py-3.5 bg-[#594fb6] hover:bg-[#4a409d] disabled:bg-gray-300 disabled:cursor-not-allowed disabled:shadow-none text-white rounded-2xl font-bold transition-all shadow-[0_10px_30px_rgba(89,79,182,0.4)] hover:shadow-[0_15px_40px_rgba(89,79,182,0.5)] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create Account</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 text-center relative z-10">
            <p className="text-gray-600 font-medium">
              Already have an account?{' '}
              <Link href="/login" className="inline-flex items-center gap-1 text-[#594fb6] font-bold hover:text-[#4a409d] hover:underline transition-all group">
                Sign in
                <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
