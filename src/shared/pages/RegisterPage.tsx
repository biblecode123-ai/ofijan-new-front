"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import TelegramLoginButton from '../components/auth/TelegramLoginButton';
import type { TelegramAuthPayload } from '../hooks/useTelegramLogin';
import { Mail, Lock, User, CheckCircle, Eye, EyeOff, AlertCircle, ArrowRight, BookOpen, Award, Target, Sparkles, RefreshCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { markProfileSetupPending } from '../lib/profileNudge';
import { authAPI } from '../lib/apiClient';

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
  const [telegramError, setTelegramError] = useState('');
  // Post-registration state (spec: "Account created! Check your email")
  const [justRegistered, setJustRegistered] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [resendNote, setResendNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);

  // Department/university are intentionally NOT collected at signup —
  // students fill them later on /student/profile.

  // All Google fetches go through the same-origin /api proxy (config.ts):
  // the backend CORS-whitelists only ofijan.com / localhost:3000, so absolute
  // backend URLs from other origins (127.0.0.1, LAN) fail silently.

  /**
   * Telegram registration (mirrors LoginPage): a signed widget payload is
   * created server-side as a student account. No department/university is
   * collected — the student fills those in on /student/profile later, which
   * the profile-setup nudge already encourages after this redirect.
   */
  const handleTelegramRegister = async (payload: TelegramAuthPayload) => {
    setTelegramError('');
    try {
      const res = await authAPI.telegramRegister(payload);
      if (res.token && res.user) {
        markProfileSetupPending();
        login(res.token, res.user as unknown as Parameters<typeof login>[1]);
        router.replace('/onboarding/profile');
      }
    } catch (e) {
      setTelegramError(e instanceof Error ? e.message : 'Telegram registration failed. Please try again.');
    }
  };

  const handleGoogleRegister = async () => {
    setIsGoogleLoading(true);
    setGoogleError('');
    
    try {
      // 1. Fetch the Google OAuth target URL from your Laravel backend
      const res = await fetch('/api/v1/auth/google', {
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
                const userRes = await fetch('/api/v1/profile', {
                  headers: { Authorization: `Bearer ${token}` },
                });
                
                if (userRes.ok) {
                  const userData = await userRes.json();
                  const user = userData.user || userData.data || userData;
                  if (user) {
                    localStorage.setItem('user', JSON.stringify(user));
                    login(token, user);
                    markProfileSetupPending();
                    router.replace('/onboarding/profile');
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

      // Persist the session so the resend-verification call is authenticated,
      // but do NOT navigate away: the student first sees the "check your
      // email" panel (spec #20). The EmailVerificationBanner also rides the
      // session from here on.
      if (data.token && typeof data.token === 'string' && data.user) {
        login(data.token, data.user as any);
      } else if (data.token && typeof data.token === 'string') {
        localStorage.setItem('token', data.token);
      }
      markProfileSetupPending();
      setJustRegistered(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Resend the verification email (authenticated, backend-throttled at
   * 3/hour). The 60s client cooldown keeps the button honest in between.
   */
  const handleResendVerification = async () => {
    setResendNote(null);
    try {
      const res = await authAPI.resendVerification();
      if (res.already_verified) {
        setResendNote({ kind: 'ok', text: 'Your email is already verified — you can continue.' });
        return;
      }
      setResendNote({ kind: 'ok', text: 'Verification email sent. Check your inbox.' });
      setResendIn(60);
      const started = Date.now();
      const timer = setInterval(() => {
        const left = 60 - Math.floor((Date.now() - started) / 1000);
        if (left <= 0) {
          clearInterval(timer);
          setResendIn(0);
        } else {
          setResendIn(left);
        }
      }, 1000);
    } catch {
      setResendNote({ kind: 'error', text: 'Could not resend right now. Try again in a moment.' });
    }
  };

  return (
    // Main container: quiet violet-tinted canvas, content does the talking
    <div className="min-h-screen bg-mist text-ink flex items-start md:items-center justify-center overflow-hidden relative pt-0 md:pt-0 px-2 pb-0 md:px-4 md:pb-4 lg:px-8 lg:pb-8">

      {/* Quiet violet-tinted background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -left-40 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>

      {/* Exam-paper grid — the motif carried through the app */}
      <div
        className="absolute inset-0 opacity-[0.05] pointer-events-none"
        style={{
          backgroundImage:
            "linear-gradient(var(--primary) 1px, transparent 1px), linear-gradient(90deg, var(--primary) 1px, transparent 1px)",
          backgroundSize: "44px 44px",
        }}
        aria-hidden="true"
      />

      {/* Content Grid: Responsive sizing - optimized for 14-inch screens */}
      <div className="w-full max-w-6xl lg:max-w-7xl mx-auto z-10 grid grid-cols-1 md:grid-cols-[40%_60%] lg:grid-cols-[45%_55%] gap-6 md:gap-8 lg:gap-16 items-center">
        
        {/* --- LEFT PANEL: Branding with enhanced design - visible on 14-inch screens --- */}
        <div className="hidden md:flex flex-col items-center md:items-start text-center md:text-left gap-6 p-6 md:p-8">
          <Link href="/" className="inline-flex items-center gap-3 md:gap-4 group">
            <div className="w-16 h-16 md:w-20 md:h-20 rounded-2xl flex items-center justify-center bg-white border border-line">
              <Image src="/images/olml.png" alt="Ofijan Logo" width={56} height={56} priority className="object-contain" />
            </div>
            <div>
              <span className="font-display text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-ink">Ofijan</span>
              <p className="text-xs md:text-sm text-ink-soft mt-1">Exam preparation for Ethiopia</p>
            </div>
          </Link>
          
          <div className="space-y-4 max-w-lg">
            <h3 className="font-display text-2xl md:text-3xl lg:text-3xl font-bold leading-tight text-ink">
              Start preparing for the exam that decides your next step
            </h3>
            <p className="text-base md:text-lg text-ink-soft leading-relaxed">
              Create a free account to practice exit exams, GAT, COC and department mocks — with timed modes, instant feedback, and quizzes that build a habit.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-ink-soft">
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Free to start — upgrade only if you need more
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Progress tracked across every category
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Short notes and study plans for your department
              </li>
            </ul>
          </div>
        </div>

        {/* --- RIGHT PANEL: The Register Card with enhanced design - optimized for 14-inch screens --- */}
        <div className="bg-white md:rounded-2xl lg:rounded-2xl pl-4 pr-4 md:pl-6 md:pr-8 lg:pl-10 lg:pr-10 pt-2 md:pt-4 lg:pt-6 pb-3 border border-line w-full max-w-md md:max-w-lg lg:max-w-none mx-auto">

          <div className="text-center mb-3 md:mb-4">
            {/* Mobile: Show logo and welcome text */}
            <div className="md:hidden flex flex-col items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white border border-line">
                <Image src="/images/olml.png" alt="Ofijan Logo" width={40} height={40} priority className="object-contain" />
              </div>
              <div className="text-center">
                <h2 className="font-display text-xl lg:text-2xl font-bold text-ink mb-1">Create your account</h2>
                <p className="text-xs text-ink-soft">Start with free practice exams today</p>
              </div>
            </div>

            {/* Desktop/Tablet: Show create account heading */}
            <h2 className="hidden md:block font-display text-lg md:text-xl lg:text-2xl font-bold text-ink mb-1">Create your account</h2>
            <p className="hidden md:block text-xs text-ink-soft">Enter your details to get started</p>
          </div>

          {googleError && (
            <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-2 md:p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span className="font-medium">{googleError}</span>
            </div>
          )}

          {justRegistered ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Mail className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h3 className="font-display text-xl font-bold text-ink">Account created!</h3>
                <p className="text-sm text-ink-soft mt-2">
                  We&apos;ve sent a verification link to
                  <span className="block font-semibold text-ink">{email}</span>
                </p>
                <p className="text-xs text-ink-soft mt-2">Please check your inbox and verify your email address.</p>
              </div>

              {resendNote && (
                <p className={`text-xs ${resendNote.kind === 'ok' ? 'text-emerald-600' : 'text-destructive'}`}>
                  {resendNote.text}
                </p>
              )}

              <div className="space-y-2">
                <button
                  type="button"
                  onClick={handleResendVerification}
                  disabled={resendIn > 0}
                  className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-line hover:border-primary/40 text-ink rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                >
                  <RefreshCw className={`w-4 h-4 ${resendIn > 0 ? 'animate-spin' : ''}`} />
                  {resendIn > 0 ? `Resend available in ${resendIn}s` : 'Resend verification email'}
                </button>
                <button
                  type="button"
                  onClick={() => router.replace('/onboarding/profile')}
                  className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold text-sm transition-all"
                >
                  Complete Your Profile
                </button>
              </div>
            </div>
          ) : (
            <>
          {error && (
            <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-2 md:p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-2">

            <div className="space-y-1.5">
              <label htmlFor="name" className="text-xs font-semibold text-ink">
                Full name
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm"
                  placeholder="Abebe Kebede"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="email" className="text-xs font-semibold text-ink">
                Email address
              </label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-10 pr-3 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm"
                  placeholder="name@example.com"
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="password" className="text-xs font-semibold text-ink">
                Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-2.5 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm"
                  placeholder="Enter your password"
                  required
                  minLength={1}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 text-ink-soft hover:text-ink transition-colors"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
              </div>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-xs font-semibold text-ink">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="confirmPassword"
                  type={showPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className={`w-full pl-10 pr-10 py-2.5 bg-mist border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-ink placeholder-ink-soft transition-all text-sm ${
                    confirmPassword && confirmPassword !== password
                      ? 'border-destructive/40 focus:border-destructive'
                      : 'border-line focus:border-primary'
                  }`}
                  placeholder="Re-enter your password"
                  required
                />
                {confirmPassword && (
                  <span className="absolute right-3 top-1/2 -translate-y-1/2">
                    {confirmPassword === password ? (
                      <CheckCircle className="w-4 h-4 text-primary" />
                    ) : (
                      <AlertCircle className="w-4 h-4 text-destructive" />
                    )}
                  </span>
                )}
              </div>
              {confirmPassword && confirmPassword !== password && (
                <p className="text-[11px] text-destructive">Passwords do not match.</p>
              )}
            </div>

            <label className="flex items-center gap-2 cursor-pointer">
              <div className="relative flex items-center">
                <input
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="peer sr-only"
                />
                <div className="w-4 h-4 border-2 border-line rounded-md bg-white peer-checked:bg-primary peer-checked:border-primary transition-all" />
                <CheckCircle className="absolute inset-0 w-4 h-4 text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" strokeWidth={3} />
              </div>
              <span className="text-xs text-ink-soft">
                I agree to the <Link href="/terms" className="text-primary font-semibold hover:text-primary-dark hover:underline">Terms</Link> and <Link href="/privacy" className="text-primary font-semibold hover:text-primary-dark hover:underline">Privacy Policy</Link>
              </span>
            </label>

            <button
              type="submit"
              disabled={isLoading || !name || !email || !password || !confirmPassword || !agreedToTerms}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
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
                <div className="w-full border-t border-line" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="px-3 bg-white text-ink-soft">Or continue with</span>
              </div>
            </div>

            <button
              type="button"
              onClick={handleGoogleRegister}
              disabled={isGoogleLoading}
              className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-white border border-line hover:border-primary/40 text-ink rounded-xl font-semibold text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              {isGoogleLoading ? (
                <div className="w-4 h-4 border-2 border-line border-t-primary rounded-full animate-spin" />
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

            {telegramError && (
              <p className="text-sm text-red-600 flex items-start gap-1.5" role="alert">
                <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                {telegramError}
              </p>
            )}
            <TelegramLoginButton onAuth={handleTelegramRegister} className="mt-1" />
          </form>
            </>
          )}

          <div className="mt-3 pt-3 border-t border-line">
            <p className="text-center text-xs text-ink-soft">
              Already have an account?{' '}
              <Link href="/login" className="text-primary font-semibold hover:text-primary-dark transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
