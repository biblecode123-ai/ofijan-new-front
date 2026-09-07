"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { Mail, Lock, User, CheckCircle, Eye, EyeOff, AlertCircle, ArrowRight, BookOpen, Award, Target, Sparkles, Building2, GraduationCap } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { BACKEND_URL } from '../lib/config';
import { apiClient } from '../lib/apiClient';
import CategoryFilteredDepartmentPicker from '../components/CategoryFilteredDepartmentPicker';

export default function RegisterPage() {
  const router = useRouter();
  const { login } = useAuth();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isGoogleLoading, setIsGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState('');

  // Optional profile-at-signup fields. Ids are the stable source of truth
  // (sent to /api/auth/register, which forwards them to the backend); names
  // are kept alongside as a display fallback — mirroring /student/profile.
  const [department, setDepartment] = useState('');
  const [departmentId, setDepartmentId] = useState<number | string | null>(null);
  const [university, setUniversity] = useState('');
  const [universityId, setUniversityId] = useState<number | string | null>(null);
  const [universities, setUniversities] = useState<{ id: number | string; name: string }[]>([]);

  const API_URL = BACKEND_URL;

  // Fetch universities for the optional "University / Institution" select.
  // The API layer normalizes to { data: [{ id, name }] } (v1 /universities).
  useEffect(() => {
    let cancelled = false;
    apiClient.university
      .getUniversities()
      .then((res) => {
        if (!cancelled) setUniversities((res?.data ?? []).filter((u: any) => u.name));
      })
      .catch(() => {
        /* university is optional — the select simply stays empty */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const handleGoogleRegister = async () => {
    setIsGoogleLoading(true);
    setGoogleError('');
    
    try {
      // 1. Fetch the Google OAuth target URL from your Laravel backend
      const res = await fetch(`${API_URL}/api/v1/auth/google`, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
      });
      
      const data = await res.json();
      
      if (!res.ok || !data.data?.url) {
        throw new Error(data.message || 'Failed to initialize Google login.');
      }

      const googleUrl = data.data.url;

      // Guard against a misconfigured backend: if GOOGLE_CLIENT_ID is empty on
      // the server, the generated URL has an empty client_id and Google rejects
      // it with "Missing required parameter: client_id" (Error 400). Fail fast
      // with a clear message instead of opening a broken consent screen.
      let googleUrlObj: URL;
      try {
        googleUrlObj = new URL(googleUrl);
      } catch {
        setIsGoogleLoading(false);
        setGoogleError('Google sign-in returned an invalid URL. Please try again later.');
        return;
      }
      if (!googleUrlObj.searchParams.get('client_id')) {
        setIsGoogleLoading(false);
        setGoogleError(
          'Google sign-in is not configured yet. The server is missing its Google Client ID — please contact the site administrator.'
        );
        return;
      }

      // 2. Open the popup with the actual Google URL
      const width = 500;
      const height = 600;
      const left = (window.screen.width - width) / 2;
      const top = (window.screen.height - height) / 2;
      
      const popup = window.open(
        googleUrl,
        'google-auth',
        `width=${width},height=${height},left=${left},top=${top}`
      );
      
      if (!popup) {
        setIsGoogleLoading(false);
        setGoogleError('Popup blocked. Please allow popups for this site.');
        return;
      }

      // 3. Monitor the popup using postMessage
      const messageHandler = (event: MessageEvent) => {
        if (event.origin !== window.location.origin) return;
        
        if (event.data.type === 'GOOGLE_AUTH_SUCCESS') {
          const token = event.data.token;
          if (token) {
            localStorage.setItem('token', token);
            
            // Fetch user profile — on failure, show error instead of creating fake account
            (async () => {
              try {
                const userRes = await fetch(`${API_URL}/v1/profile`, {
                  headers: { Authorization: `Bearer ${token}` },
                });
                
                if (userRes.ok) {
                  const userData = await userRes.json();
                  const user = userData.user || userData.data || userData;
                  if (user) {
                    localStorage.setItem('user', JSON.stringify(user));
                    login(token, user);
                    router.replace('/');
                    return;
                  }
                }
              } catch {
                // Profile fetch failed
              }
              
              // Profile fetch failed or returned no user — show error
              localStorage.removeItem('token');
              setGoogleError('Google sign-in succeeded but we could not load your profile. Please try again.');
              setIsGoogleLoading(false);
            })();
          }
          window.removeEventListener('message', messageHandler);
          popup?.close();
        } else if (event.data.type === 'GOOGLE_AUTH_ERROR') {
          setGoogleError(event.data.error || 'Google authentication failed');
          window.removeEventListener('message', messageHandler);
          popup?.close();
          setIsGoogleLoading(false);
        }
      };

      window.addEventListener('message', messageHandler);

      // Check if popup was closed manually
      const checkPopup = setInterval(() => {
        if (!popup || popup.closed) {
          clearInterval(checkPopup);
          window.removeEventListener('message', messageHandler);
          setIsGoogleLoading(false);
        }
      }, 1000);

    } catch (err: any) {
      setGoogleError(err.message || 'Could not connect to Google authentication.');
      setIsGoogleLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsLoading(true);

    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fullName: name,
          email: email.trim().toLowerCase(),
          password,
          password_confirmation: confirmPassword,
          // Optional profile-at-signup: send stable ids (and names as a
          // fallback) so the new student's department/university are set
          // immediately — no second trip to /student/profile required.
          departmentId,
          universityId,
          department: department || undefined,
          university: university || undefined,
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
      router.replace('/');
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    // Main Container: Clean white background with smart design - optimized for 14-inch screens
    <div className="min-h-screen bg-gradient-to-br from-white via-slate-50 to-blue-50 text-gray-900 flex items-start md:items-center justify-center overflow-hidden relative pt-0 md:pt-0 px-2 pb-0 md:px-4 md:pb-4 lg:px-8 lg:pb-8 border-t-4 border-t-yellow-500">
      
      {/* Animated gradient orbs */}
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-blue-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob" />
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-indigo-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000" />
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-80 h-80 bg-cyan-400 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-4000" />
      </div>
      
      {/* Subtle grid pattern */}
      <div className="absolute inset-0 bg-[linear-gradient(rgba(59,130,246,0.05)_1px,transparent_1px)] bg-[size:40px_40px]" />

      {/* Logo Background Pattern */}
      <div className="absolute inset-0 opacity-5">
        <div className="grid grid-cols-4 md:grid-cols-6 lg:grid-cols-8 grid-rows-4 md:grid-rows-6 lg:grid-rows-8 w-full h-full">
          {[...Array(64)].map((_, i) => {
            const sizes = ['w-10 h-10 md:w-14 h-14 lg:w-18 h-18', 'w-12 h-12 md:w-16 h-16 lg:w-20 h-20', 'w-14 h-14 md:w-18 h-18 lg:w-22 h-22'];
            const size = sizes[i % sizes.length];
            const opacities = ['opacity-40', 'opacity-60', 'opacity-80'];
            const opacity = opacities[i % opacities.length];
            return (
              <div key={i} className="flex items-center justify-center">
                <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo Background"
                  width={48}
                  height={48}
                  className={`${size} object-contain ${opacity}`}
                  style={{
                    animation: 'float 6s ease-in-out infinite',
                    animationDelay: `${(i * 0.15)}s`
                  }}
                />
              </div>
            );
          })}
        </div>
        <style>{`
          @keyframes float {
            0%, 100% {
              transform: translateY(0px) rotate(0deg);
              opacity: 0.3;
            }
            50% {
              transform: translateY(-10px) rotate(5deg);
              opacity: 0.6;
            }
          }
        `}</style>
      </div>

      {/* Blob animation styles */}
      <style>{`
        @keyframes blob {
          0%, 100% {
            transform: translate(0px, 0px) scale(1);
          }
          33% {
            transform: translate(30px, -50px) scale(1.1);
          }
          66% {
            transform: translate(-20px, 20px) scale(0.9);
          }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        .animation-delay-4000 {
          animation-delay: 4s;
        }
      `}</style>

      {/* Content Grid: Responsive sizing - optimized for 14-inch screens */}
      <div className="w-full max-w-6xl lg:max-w-7xl mx-auto z-10 grid grid-cols-1 md:grid-cols-[40%_60%] lg:grid-cols-[45%_55%] gap-6 md:gap-8 lg:gap-16 items-center">
        
        {/* --- LEFT PANEL: Branding with enhanced design - visible on 14-inch screens --- */}
        <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-6 p-6 md:p-8">
          <Link href="/" className="inline-flex items-center gap-3 md:gap-4 group">
            <div className="relative w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center bg-white border border-blue-100 shadow-xl group-hover:shadow-blue-200 group-hover:scale-105 transition-all duration-500">
              <Image src="/images/olml.png" alt="Ofijan Logo" width={56} height={56} priority className="object-contain" />
            </div>
            <div>
              <span className="text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight bg-gradient-to-r from-blue-600 to-indigo-600 bg-clip-text text-transparent group-hover:from-indigo-600 group-hover:to-blue-600 transition-all duration-500">Ofijan</span>
              <p className="text-xs md:text-sm text-gray-500 mt-1 tracking-widest uppercase">Learning Platform</p>
            </div>
          </Link>
          
          <div className="space-y-4 max-w-lg">
            <h3 className="text-2xl md:text-3xl lg:text-3xl font-bold leading-tight text-gray-900">
              Join Our Learning Community
            </h3>
            <p className="text-base md:text-lg text-gray-600 leading-relaxed">
              Create your account and start your journey to academic excellence with our comprehensive learning platform.
            </p>
            <div className="flex gap-4 pt-4">
              <div className="flex items-center gap-2 text-gray-500">
                <div className="w-2 h-2 rounded-full bg-blue-500 animate-pulse" />
                <span className="text-sm">AI-Powered</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" style={{ animationDelay: '0.5s' }} />
                <span className="text-sm">Smart Analytics</span>
              </div>
              <div className="flex items-center gap-2 text-gray-500">
                <div className="w-2 h-2 rounded-full bg-cyan-500 animate-pulse" style={{ animationDelay: '1s' }} />
                <span className="text-sm">Personalized</span>
              </div>
            </div>
          </div>
        </div>

        {/* --- RIGHT PANEL: The Register Card with enhanced design - optimized for 14-inch screens --- */}
        <div className="bg-white md:rounded-2xl lg:rounded-3xl pl-4 pr-4 md:pl-6 md:pr-8 lg:pl-10 lg:pr-10 pt-2 md:pt-4 lg:pt-6 pb-3 shadow-2xl shadow-blue-100/50 border border-blue-100 w-full max-w-md md:max-w-lg lg:max-w-none mx-auto">

          <div className="text-center mb-3 md:mb-4">
            {/* Mobile: Show logo and welcome text */}
            <div className="md:hidden flex flex-col items-center gap-3 mb-4">
              <div className="relative w-14 h-14 rounded-2xl flex items-center justify-center bg-white border border-blue-100 shadow-xl">
                <Image src="/images/olml.png" alt="Ofijan Logo" width={40} height={40} priority className="object-contain" />
              </div>
              <div className="text-center">
                <h3 className="text-xl lg:text-2xl font-bold text-gray-900 mb-1">Create Account</h3>
                <p className="text-xs text-gray-600">Join thousands of students preparing for success</p>
              </div>
            </div>

            {/* Desktop/Tablet: Show create account heading */}
            <h2 className="hidden md:block text-lg md:text-xl lg:text-2xl font-bold text-gray-900 mb-1">Create your account</h2>
            <p className="hidden md:block text-xs text-gray-500">Enter your details to get started</p>
          </div>

          {googleError && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-2 md:p-3 text-xs text-red-600 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span className="font-medium">{googleError}</span>
            </div>
          )}

          {error && (
            <div className="rounded-xl bg-red-50 border border-red-200 p-2 md:p-3 text-xs text-red-600 flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2">

            <div className="space-y-1.5">
              <label htmlFor="name" className="text-xs font-medium text-gray-700">
                Full name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 placeholder-gray-400 transition-all duration-300 text-xs"
                  placeholder="Abebe Kebede"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-medium text-gray-700">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 placeholder-gray-400 transition-all duration-300 text-xs"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-medium text-gray-700">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 placeholder-gray-400 transition-all duration-300 text-xs"
                  placeholder="Min. 8 characters"
                  required
                  minLength={8}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition-colors"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-xs font-medium text-gray-700">
                Confirm Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2 bg-gray-50 border rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-gray-900 placeholder-gray-400 transition-all duration-300 text-xs ${
                    confirmPassword && confirmPassword !== password
                      ? 'border-red-300 focus:border-red-400'
                      : 'border-gray-200 focus:border-blue-500'
                  }`}
                  placeholder="Re-enter your password"
                  required
                />
                {confirmPassword && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {confirmPassword === password ? (
                      <CheckCircle className="w-4 h-4 text-green-500" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-red-400" />
                    )}
                  </span>
                )}
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="text-[11px] text-red-500">Passwords do not match.</p>
              )}
            </div>

            {/* Optional profile-at-signup: department (with exam-category tabs) + university */}
            <div className="pt-1">
              <div className="flex items-center gap-2">
                <GraduationCap className="w-4 h-4 text-blue-500" />
                <span className="text-xs font-semibold text-gray-700">Department (optional)</span>
                <span className="text-[10px] text-gray-400 bg-gray-100 rounded-full px-2 py-0.5">Skip for now</span>
              </div>
              <CategoryFilteredDepartmentPicker
                value={departmentId}
                onSelect={(dept) => {
                  setDepartment(dept?.name ?? '');
                  setDepartmentId(dept?.id ?? null);
                }}
                renderPicker={({ departments, loading, onSelect }) => (
                  <div className="relative mt-2">
                    <select
                      value={department}
                      onChange={(e) => {
                        const dept =
                          departments.find((d) => d.name === e.target.value) || null;
                        onSelect(dept);
                      }}
                      className="w-full pl-3 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 text-xs"
                    >
                      <option value="">
                        {loading ? 'Loading departments…' : 'Select your department (optional)'}
                      </option>
                      {departments.map((dept) => (
                        <option key={String(dept.id)} value={dept.name}>
                          {dept.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              />
              <p className="text-[10px] text-gray-400 mt-1">
                Departments are filtered by the exam category above.
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="university" className="text-xs font-medium text-gray-700 flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-blue-500" />
                University / Institution (optional)
              </label>
              <select
                id="university"
                value={university}
                onChange={(e) => {
                  const name = e.target.value;
                  // Resolve the selected option's id so the register payload
                  // can send university_id (stable across renames).
                  const uni = universities.find((u) => u.name === name);
                  setUniversity(name);
                  setUniversityId(uni ? uni.id : null);
                }}
                className="w-full pl-3 pr-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 text-gray-900 text-xs"
              >
                <option value="">Select your university (optional)</option>
                {universities.map((uni) => (
                  <option key={String(uni.id)} value={uni.name}>
                    {uni.name}
                  </option>
                ))}
              </select>
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="w-4 h-4 border-2 border-gray-300 rounded-lg bg-white peer-checked:bg-blue-600 peer-checked:border-blue-600 transition-all" />
                <CheckCircle className="absolute inset-0 w-4 h-4 text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" strokeWidth={3} />
              </div>
              <span className="text-xs text-gray-600">
                I agree to the <Link href="/terms" className="text-blue-600 font-medium hover:text-blue-700 hover:underline">Terms</Link> and <Link href="/privacy" className="text-blue-600 font-medium hover:text-blue-700 hover:underline">Privacy Policy</Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !name || !email || !password || !confirmPassword || !agreedToTerms}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white rounded-xl font-semibold text-xs shadow-lg shadow-blue-500/25 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:shadow-blue-500/40 hover:scale-[1.02]"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Create account</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </>
              )}
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-gray-200" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white text-gray-400">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-2 py-2 px-4 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-xl font-semibold text-xs shadow-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300 hover:scale-[1.02]"
            >
              {isGoogleLoading ? (
                <div className="w-4 h-4 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
              ) : (
                <>
                  <div className="w-4 h-4 flex items-center justify-center">
                    <svg className="w-full h-full" viewBox="0 0 24 24" fill="none">
                      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/>
                      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
                      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05"/>
                      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/>
                    </svg>
                  </div>
                  <span>Continue with Google</span>
                </>
              )}
            </button>
          </form>

          <div className="mt-3 pt-3 border-t border-gray-200">
            <p className="text-center text-xs text-gray-600">
              Already have an account?{' '}
              <Link href="/login" className="text-blue-600 font-semibold hover:text-blue-700 transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
