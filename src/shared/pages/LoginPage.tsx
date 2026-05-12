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
        
        // Smooth redirect with delay
        setTimeout(() => {
          router.push('/student/dashboard');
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
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900/20 to-slate-900 flex items-center justify-center px-4 relative overflow-hidden">
      {/* Enhanced Background decoration */}
      <div className="absolute inset-0">
        <div className="absolute top-10 left-10 w-64 h-64 bg-gradient-to-r from-purple-500/20 to-pink-500/20 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute top-1/2 left-1/4 w-80 h-80 bg-gradient-to-r from-blue-500/20 to-cyan-500/20 rounded-full blur-3xl animate-pulse delay-500"></div>
        <div className="absolute bottom-10 right-10 w-72 h-72 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-full blur-3xl animate-pulse delay-1000"></div>
        <div className="absolute top-1/3 right-1/4 w-48 h-48 bg-gradient-to-r from-pink-500/15 to-rose-500/15 rounded-full blur-2xl animate-pulse delay-700"></div>
      </div>
      
      {/* Floating particles */}
      <div className="absolute inset-0 overflow-hidden">
        {[...Array(20)].map((_, i) => (
          <div
            key={i}
            className="absolute w-1 h-1 bg-white/20 rounded-full animate-pulse"
            style={{
              left: `${Math.random() * 100}%`,
              top: `${Math.random() * 100}%`,
              animationDelay: `${Math.random() * 3}s`,
              animationDuration: `${2 + Math.random() * 3}s`
            }}
          />
        ))}
      </div>
      
      <div className="w-full max-w-md relative z-10">
        {/* Enhanced Logo */}
        <Link href="/" className="flex flex-col items-center justify-center mb-8 group">
          <div className="relative mb-4">
            <div className="w-16 h-16 bg-gradient-to-br from-[#594fb6] via-purple-500 to-pink-500 rounded-2xl flex items-center justify-center shadow-2xl group-hover:scale-110 transition-all duration-300 group-hover:rotate-3">
              <Trophy className="w-9 h-9 text-white" />
            </div>
            <Sparkles className="absolute -top-2 -right-2 w-5 h-5 text-yellow-400 animate-pulse" />
          </div>
          <span className="text-4xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent group-hover:from-purple-200 group-hover:to-pink-200 transition-all duration-300">Ofijan</span>
          <p className="text-sm text-gray-400 mt-1">Your Learning Journey Starts Here</p>
        </Link>

        {/* Enhanced Login Card */}
        <div className="bg-white/10 backdrop-blur-xl rounded-3xl p-8 shadow-2xl border border-white/20 relative overflow-hidden">
          {/* Card shine effect */}
          <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-0 transition-transform duration-1000"></div>
          
          <div className="text-center mb-8 relative z-10">
            <div className="inline-flex items-center gap-2 mb-4">
              <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div>
              <span className="text-xs text-green-400 font-medium">System Online</span>
            </div>
            <h1 className="text-4xl font-bold bg-gradient-to-r from-white to-purple-200 bg-clip-text text-transparent mb-3">Welcome Back</h1>
            <p className="text-gray-300 text-lg">Login to continue your learning journey</p>
            <div className="flex items-center justify-center gap-4 mt-4">
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <Shield className="w-3 h-3 text-green-400" />
                <span>Secure</span>
              </div>
              <div className="flex items-center gap-1 text-xs text-gray-400">
                <CheckCircle className="w-3 h-3 text-blue-400" />
                <span>Verified</span>
              </div>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Enhanced Success Message */}
            {successMessage && (
              <div className="rounded-xl border border-green-500/30 bg-gradient-to-r from-green-500/10 to-emerald-500/10 px-4 py-3 text-sm text-green-400 flex items-center gap-2 animate-pulse">
                <CheckCircle className="w-4 h-4" />
                <span>{successMessage}</span>
              </div>
            )}

            {/* Enhanced Error Message */}
            {error && (
              <div className="rounded-xl border border-red-500/30 bg-gradient-to-r from-red-500/10 to-rose-500/10 px-4 py-3 text-sm text-red-400 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                <span>{error}</span>
              </div>
            )}

            {/* Enhanced Email */}
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2 flex items-center gap-1">
                <Mail className="w-4 h-4" />
                Email Address
              </label>
              <div className="relative group">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-all duration-200" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-4 bg-white/10 border border-gray-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/50 focus:border-[#594fb6] text-white placeholder-gray-400 transition-all duration-200 group-hover:bg-white/15 group-hover:border-gray-500"
                  placeholder="Enter your email address"
                  required
                />
                {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && (
                  <CheckCircle className="absolute right-4 top-1/2 -translate-y-1/2 w-5 h-5 text-green-400 animate-pulse" />
                )}
              </div>
            </div>

            {/* Enhanced Password */}
            <div>
              <label className="block text-sm font-medium text-gray-200 mb-2 flex items-center gap-1">
                <Lock className="w-4 h-4" />
                Password
              </label>
              <div className="relative group">
                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 group-focus-within:text-[#594fb6] transition-all duration-200" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-12 pr-14 py-4 bg-white/10 border border-gray-600 rounded-2xl focus:outline-none focus:ring-2 focus:ring-[#594fb6]/50 focus:border-[#594fb6] text-white placeholder-gray-400 transition-all duration-200 group-hover:bg-white/15 group-hover:border-gray-500"
                  placeholder="Enter your password"
                  required
                  minLength={6}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-[#594fb6] transition-all duration-200"
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
              {/* Enhanced Password strength indicator */}
              {password && (
                <div className="mt-3">
                  <div className="flex gap-1 mb-1">
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      password.length >= 6 ? 'bg-green-400' : 'bg-gray-600'
                    }`}></div>
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      password.length >= 8 ? 'bg-green-400' : 'bg-gray-600'
                    }`}></div>
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      /[A-Z]/.test(password) && /[a-z]/.test(password) ? 'bg-green-400' : 'bg-gray-600'
                    }`}></div>
                    <div className={`h-1.5 flex-1 rounded-full transition-all duration-300 ${
                      /\d/.test(password) ? 'bg-green-400' : 'bg-gray-600'
                    }`}></div>
                  </div>
                  <p className="text-xs text-gray-400">
                    {password.length < 6 ? 'Weak password' : 
                     password.length < 8 ? 'Fair password' : 
                     /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) ? 'Strong password' : 'Good password'}
                  </p>
                </div>
              )}
            </div>

            {/* Enhanced Remember & Forgot */}
            <div className="flex items-center justify-between text-sm">
              <label className="flex items-center gap-2 cursor-pointer group">
                <input 
                  type="checkbox" 
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-400 text-[#594fb6] focus:ring-[#594fb6] focus:ring-2 group-hover:border-[#594fb6] transition-colors" 
                />
                <span className="text-gray-300 group-hover:text-white transition-colors">Remember me</span>
              </label>
              <Link href="/forgot-password" className="text-[#594fb6] hover:text-[#4a409d] transition-colors flex items-center gap-1">
                Forgot password?
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>

            {/* Enhanced Submit Button */}
            <button
              type="submit"
              disabled={isLoading || !isFormValid}
              className="w-full py-4 bg-gradient-to-r from-[#594fb6] via-purple-500 to-pink-500 hover:from-[#6b5fc7] hover:via-purple-400 hover:to-pink-400 disabled:opacity-60 disabled:cursor-not-allowed text-white rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 shadow-xl hover:shadow-2xl relative overflow-hidden group"
            >
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/20 to-transparent -skew-x-12 transform translate-x-full group-hover:translate-x-0 transition-transform duration-700"></div>
              <div className="relative z-10 flex items-center justify-center gap-2">
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                    <span>Logging in...</span>
                  </>
                ) : (
                  <>
                    <span>Login</span>
                    <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform duration-200" />
                  </>
                )}
              </div>
            </button>

            {/* OAuth Divider */}
            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-600" />
              </div>
              <div className="relative flex justify-center text-sm">
                <span className="px-4 bg-transparent text-gray-400">Or continue with</span>
              </div>
            </div>

            {/* Enhanced Google Login Button */}
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isGoogleLoading}
              className="w-full py-4 bg-white/10 hover:bg-white/20 border border-gray-600 text-white rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3 disabled:opacity-60 disabled:cursor-not-allowed group"
            >
              {isGoogleLoading ? (
                <span className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Connecting...</span>
                </span>
              ) : (
                <>
                  <div className="w-5 h-5 bg-white rounded-lg flex items-center justify-center p-1">
                    <svg className="w-3 h-3" viewBox="0 0 24 24">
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
                  </div>
                  <span className="group-hover:text-purple-200 transition-colors">Continue with Google</span>
                </>
              )}
            </button>

            {/* Biometric Login Option (shown after failed attempts) */}
            {showBiometricOption && isBiometricAvailable && (
              <button
                type="button"
                onClick={handleBiometricLogin}
                className="w-full py-4 bg-gradient-to-r from-green-600/20 to-emerald-600/20 hover:from-green-600/30 hover:to-emerald-600/30 border border-green-600/30 text-white rounded-2xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center gap-3 group"
              >
                <Fingerprint className="w-5 h-5 text-green-400" />
                <span className="group-hover:text-green-300 transition-colors">Login with Biometrics</span>
              </button>
            )}

            {/* Additional Social Login Options */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                className="py-3 bg-white/10 hover:bg-white/20 border border-gray-600 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 group"
              >
                <Github className="w-4 h-4" />
                <span className="text-xs group-hover:text-gray-200 transition-colors">GitHub</span>
              </button>
              <button
                type="button"
                className="py-3 bg-white/10 hover:bg-white/20 border border-gray-600 text-white rounded-xl font-semibold transition-all duration-300 transform hover:scale-105 active:scale-95 flex items-center justify-center gap-2 group"
              >
                <Twitter className="w-4 h-4" />
                <span className="text-xs group-hover:text-gray-200 transition-colors">Twitter</span>
              </button>
            </div>
          </form>

          {/* Enhanced Register Link */}
          <div className="mt-8 text-center">
            <p className="text-gray-300">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-[#594fb6] hover:text-[#4a409d] font-semibold transition-colors inline-flex items-center gap-1 group">
                <span>Register here</span>
                <ArrowRight className="w-3 h-3 group-hover:translate-x-1 transition-transform duration-200" />
              </Link>
            </p>
          </div>

          {/* Enhanced Trust Indicators */}
          <div className="mt-6 pt-6 border-t border-gray-700">
            <div className="flex items-center justify-center gap-6 text-xs text-gray-400">
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-green-400" />
                <span>Secure Login</span>
              </div>
              <div className="flex items-center gap-2">
                <CheckCircle className="w-4 h-4 text-blue-400" />
                <span>Verified System</span>
              </div>
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-purple-400" />
                <span>10K+ Students</span>
              </div>
              {isBiometricAvailable && (
                <div className="flex items-center gap-2">
                  <Fingerprint className="w-4 h-4 text-green-400" />
                  <span>Biometric Ready</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Enhanced Back to Home */}
        <div className="text-center mt-6">
          <Link href="/" className="text-gray-400 hover:text-white transition-colors text-sm inline-flex items-center gap-2 group">
            <ArrowRight className="w-3 h-3 rotate-180 group-hover:-translate-x-1 transition-transform duration-200" />
            <span>Back to Home</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

