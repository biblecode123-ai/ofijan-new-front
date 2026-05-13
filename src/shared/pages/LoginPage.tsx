"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Trophy, Mail, Lock, Eye, EyeOff, Shield, CheckCircle, ArrowRight, Sparkles, BookOpen, Fingerprint, AlertCircle, Github, Twitter } from 'lucide-react';
import { useState, useEffect } from 'react';
import { initiateGoogleAuth } from '../lib/googleAuth';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [successMessage, setSuccessMessage] = useState('');
  const [isFormValid, setIsFormValid] = useState(false);
  const [loginAttempts, setLoginAttempts] = useState(0);
  const [isBiometricAvailable, setIsBiometricAvailable] = useState(false);
  const [showBiometricOption, setShowBiometricOption] = useState(false);

  interface LoginResponse {
    error?: string;
    token?: string;
    user?: {
      id: string;
      name: string;
      email: string;
      role: string;
      is_premium: boolean;
      avatar?: string;
    };
  }

  const handleBiometricLogin = async () => {
    try {
      // Simple biometric simulation (in real app, use WebAuthn API)
      if ('credentials' in navigator) {
        // This is a placeholder for actual biometric authentication
        setError('Biometric authentication would be implemented here');
      }
    } catch {
      setError('Biometric authentication failed');
    }
  };

  const handleGoogleLogin = async () => {
    setError('');
    setIsGoogleLoading(true);

    try {
      const response = await initiateGoogleAuth();
      
      // Store token and user data
      if (response.token) {
        localStorage.setItem('token', response.token);
        if (response.user) {
          localStorage.setItem('user', JSON.stringify(response.user));
        }
      }
      
      // Redirect to dashboard
      router.push('/student/dashboard');
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Google login failed. Please try again.');
    } finally {
      setIsGoogleLoading(false);
    }
  };

  // Check for biometric availability
  useEffect(() => {
    if (typeof window !== 'undefined' && 'credentials' in navigator) {
      setIsBiometricAvailable(true);
      // Show biometric option after 2 failed attempts
      setShowBiometricOption(loginAttempts >= 2);
    }
  }, [loginAttempts]);

  // Form validation
  useEffect(() => {
    const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    const passwordValid = password.length >= 6;
    setIsFormValid(emailValid && passwordValid);
  }, [email, password]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email.trim().toLowerCase(), 
          password,
          remember_me: rememberMe 
        }),
      });

      const data = (await response.json()) as LoginResponse;

      if (!response.ok) {
        setLoginAttempts(prev => prev + 1);
        setError(data.error ?? 'Login failed. Please try again.');
        return;
      }

      if (data.token) {
        localStorage.setItem('token', data.token);
        if (data.user) {
          localStorage.setItem('user', JSON.stringify(data.user));
        }
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        }
        setSuccessMessage('Login successful! Redirecting...');
        
        // Dynamic redirect based on role
        setTimeout(() => {
          const role = data.user?.role?.toLowerCase();
          
          if (role === 'admin' || role === 'teacher') {
            router.push('/admin/dashboard');
          } else if (role === 'encoder') {
            router.push('/admin/exams'); // Encoders usually go straight to content
          } else {
            router.push('/student/dashboard');
          }
        }, 1000);
      }
    } catch {
      setLoginAttempts(prev => prev + 1);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4 relative overflow-hidden font-sans">
      {/* Background decoration - Clean and subtle */}
      <div className="absolute inset-0 z-0">
        <div className="absolute -top-24 -left-24 w-96 h-96 bg-[#594fb6]/5 rounded-full blur-3xl"></div>
        <div className="absolute -bottom-24 -right-24 w-96 h-96 bg-[#594fb6]/10 rounded-full blur-3xl"></div>
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-[radial-gradient(#594fb610_1px,transparent_1px)] [background-size:20px_20px] opacity-30"></div>
      </div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Brand Header */}
        <div className="text-center mb-8">
          <Link href="/" className="inline-flex items-center gap-3 group">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg group-hover:scale-105 transition-transform duration-300 overflow-hidden">
              <img 
                src="https://hebbkx1anhila5yf.public.blob.vercel-storage.com/ofijan-logo-pD6vXy8yXy8yXy8y.png" 
                alt="Ofijan Logo" 
                className="w-full h-full object-contain"
              />
            </div>
            <span className="text-3xl font-bold text-gray-900 tracking-tight">Ofijan</span>
          </Link>
        </div>

        {/* Login Card - Clean and White */}
        <div className="bg-white rounded-[2.5rem] p-10 shadow-[0_20px_50px_rgba(0,0,0,0.05)] border border-gray-100">
          <div className="text-center mb-10">
            <h1 className="text-3xl font-extrabold text-gray-900 mb-2">Welcome Back</h1>
            <p className="text-gray-500 font-medium">Continue your learning journey</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Success Message */}
            {successMessage && (
              <div className="rounded-2xl bg-green-50 px-4 py-3 text-sm text-green-600 flex items-center gap-2 border border-green-100">
                <CheckCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{successMessage}</span>
              </div>
            )}

            {/* Error Message */}
            {error && (
              <div className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-600 flex items-center gap-2 border border-red-100">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

            {/* Email Field */}
            <div className="space-y-2">
              <label className="text-sm font-bold text-gray-700 ml-1">Email Address</label>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                  <Mail className="w-5 h-5" />
                </div>
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all duration-200"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            {/* Password Field */}
            <div className="space-y-2">
              <div className="flex justify-between items-center px-1">
                <label className="text-sm font-bold text-gray-700">Password</label>
                <Link href="/forgot-password" className="text-xs font-bold text-[#594fb6] hover:text-[#4a409d]">
                  Forgot?
                </Link>
              </div>
              <div className="relative group">
                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-[#594fb6] transition-colors">
                  <Lock className="w-5 h-5" />
                </div>
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-12 py-4 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/20 focus:border-[#594fb6] focus:bg-white text-gray-900 placeholder-gray-400 transition-all duration-200"
                  placeholder="••••••••"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-colors"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            {/* Remember Me */}
            <div className="flex items-center px-1">
              <label className="flex items-center gap-3 cursor-pointer group">
                <div className="relative flex items-center">
                  <input 
                    type="checkbox" 
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="peer sr-only" 
                  />
                  <div className="w-5 h-5 border-2 border-gray-200 rounded-md peer-checked:bg-[#594fb6] peer-checked:border-[#594fb6] transition-all"></div>
                  <CheckCircle className="absolute inset-0 w-5 h-5 text-white scale-0 peer-checked:scale-75 transition-transform" />
                </div>
                <span className="text-sm font-medium text-gray-600 group-hover:text-gray-900 transition-colors">Stay logged in</span>
              </label>
            </div>

            {/* Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !isFormValid}
              className="w-full py-4 bg-[#594fb6] hover:bg-[#4a409d] disabled:bg-gray-200 disabled:cursor-not-allowed text-white rounded-2xl font-bold transition-all duration-300 shadow-[0_10px_20px_rgba(89,79,182,0.2)] hover:shadow-[0_15px_30px_rgba(89,79,182,0.3)] active:scale-[0.98] flex items-center justify-center gap-2"
            >
              {isLoading ? (
                <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>

            {/* Divider */}
            <div className="relative py-4">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-100" />
              </div>
              <div className="relative flex justify-center text-xs uppercase tracking-widest font-bold text-gray-400">
                <span className="px-4 bg-white">or continue with</span>
              </div>
            </div>

            {/* Google Login */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="w-full py-4 bg-white border border-gray-100 hover:border-[#594fb6] hover:bg-gray-50 text-gray-700 rounded-2xl font-bold transition-all duration-300 flex items-center justify-center gap-3 disabled:opacity-50"
            >
              {isGoogleLoading ? (
                <div className="w-5 h-5 border-2 border-[#594fb6]/30 border-t-[#594fb6] rounded-full animate-spin"></div>
              ) : (
                <>
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"
                    />
                  </svg>
                  <span>Google</span>
                </>
              )}
            </button>

            {/* Social Icons - Secondary */}
            <div className="flex justify-center gap-4">
              <button className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-transparent hover:border-gray-200">
                <Github className="w-5 h-5 text-gray-700" />
              </button>
              <button className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-transparent hover:border-gray-200">
                <Twitter className="w-5 h-5 text-[#1DA1F2]" />
              </button>
              {isBiometricAvailable && (
                <button 
                  onClick={handleBiometricLogin}
                  className="p-3 bg-gray-50 hover:bg-gray-100 rounded-xl transition-colors border border-transparent hover:border-gray-200"
                >
                  <Fingerprint className="w-5 h-5 text-green-500" />
                </button>
              )}
            </div>
          </form>

          {/* Footer Link */}
          <div className="mt-10 text-center">
            <p className="text-gray-500 font-medium">
              New here?{' '}
              <Link href="/register" className="text-[#594fb6] font-bold hover:underline">
                Create an account
              </Link>
            </p>
          </div>
        </div>

        {/* Support Link */}
        <div className="mt-8 text-center">
          <p className="text-gray-400 text-sm flex items-center justify-center gap-2">
            <Shield className="w-4 h-4" />
            Protected by secure encryption
          </p>
        </div>
      </div>
    </div>
  );
}

