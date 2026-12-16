"use client";

import Link from 'next/link';
import Image from 'next/image';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, CheckCircle, ArrowRight, AlertCircle, Sparkles, User } from 'lucide-react';
import { useState, useEffect } from 'react';
// Adjust this import based on your actual project structure
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../lib/apiClient';
import TelegramLoginButton from '../components/auth/TelegramLoginButton';
import type { TelegramAuthPayload } from '../hooks/useTelegramLogin';

/**
 * Resolve a safe internal redirect target from the ?redirect= query param.
 * Only same-origin paths are allowed (starts with "/" but not "//" and not
 * an auth route) to avoid open-redirect abuse.
 */
function resolveRedirect(raw: string | null): string | null {
  if (!raw) return null;
  if (!raw.startsWith('/') || raw.startsWith('//')) return null;
  if (/^\/?(login|register|forgot-password|reset-password|auth)(\/|$)/i.test(raw)) return null;
  return raw;
}

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const searchParams = useSearchParams();
  const { isLoading: authLoading } = auth;

  const redirectTo = resolveRedirect(searchParams?.get('redirect'));
  // All users — premium or not — land on the index page after login.
  const defaultDashboard = (_premium: boolean) => '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [telegramError, setTelegramError] = useState('');
  const [telegramUnknown, setTelegramUnknown] = useState(false);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  /**
   * Telegram login (Phase 8/9): the widget data is re-verified server-side.
   * A linked identity logs straight in; an unknown one does NOT auto-register —
   * the student is pointed at the link flow in their profile instead.
   */
  const handleTelegramAuth = async (payload: TelegramAuthPayload) => {
    setTelegramError('');
    setTelegramUnknown(false);
    try {
      const res = await authAPI.telegramLogin(payload);
      if (res.telegram_known === false) {
        // No Ofijan account is linked to this Telegram identity yet (Phase 9).
        setTelegramUnknown(true);
        return;
      }
      if (res.token && res.user) {
        // AuthResponse.user is the broader User type; auth.login expects the
        // raw API shape (role as string|RoleObject). Cast through unknown to
        // bridge the type variance without weakening the context contract.
        auth.login(res.token, res.user as unknown as Parameters<typeof auth.login>[1]);
        router.replace(redirectTo || '/');
      }
    } catch (e) {
      setTelegramError(e instanceof Error ? e.message : 'Telegram login failed. Please try again.');
    }
  };

  // Redirect immediately if already logged in
  useEffect(() => {
    // console.log("LoginPage: Effect check", { user: !!auth?.user, isLoggedIn: auth?.isLoggedIn, loading: authLoading, loggingIn: isLoggingIn, pathname: typeof window !== 'undefined' ? window.location.pathname : 'server' });
    if (auth?.user && auth?.isLoggedIn && !authLoading && !isLoggingIn) {
      // Always redirect based on premium status, ignore URL redirect parameter
      const targetPath = defaultDashboard(Boolean(auth.user.is_premium));
      // console.log("LoginPage: Redirecting to", targetPath);
      router.replace(targetPath);
    }
  }, [auth, router, authLoading, defaultDashboard, isLoggingIn]);

  // Load remembered email on mount
  useEffect(() => {
    const rememberedEmail = localStorage.getItem('remembered_email');
    if (rememberedEmail) {
      setEmail(rememberedEmail);
      setRememberMe(true);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);
    setIsLoggingIn(true);

    if (!auth) {
        setError('Auth system not initialized.');
        setIsLoading(false);
        setIsLoggingIn(false);
        return;
    }

    // Clear any stale cached user data before login
    localStorage.removeItem('user');

    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          password,
          remember_me: rememberMe,
        }),
      });

      const data = await response.json();



      if (!response.ok) {
        setError(data.message || data.error || 'Login failed. Please try again.');
        setIsLoggingIn(false);
        return;
      }

      if (data.token && data.user) {
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }

        auth.login(data.token, data.user);

        const isPremium = Boolean(data.user.is_premium);

        // Always redirect based on premium status, ignore URL redirect parameter
        const targetPath = defaultDashboard(isPremium);
        router.replace(targetPath);
      } else {
          setError('Invalid response structure from server.');
          setIsLoggingIn(false);
      }
    } catch {
      setError('Network error. Please check your connection and try again.');
    } finally {
      setIsLoading(false);
      setIsLoggingIn(false);
    }
  };

  // Don't render anything while checking auth state
  if (auth?.user && !authLoading) {
    return null;
  }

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

      {/* Content Grid: Responsive sizing with glassmorphism - optimized for 14-inch screens */}
      <div className="w-full max-w-6xl lg:max-w-7xl mx-auto z-10 grid grid-cols-1 lg:grid-cols-[45%_55%] gap-6 lg:gap-16 items-center">

        {/* --- LEFT PANEL: Branding with enhanced design - visible on 14-inch screens --- */}
        <div className="hidden lg:flex flex-col items-center lg:items-start text-center lg:text-left gap-6 p-6 lg:p-8">
          <Link href="/" className="inline-flex items-center gap-3 lg:gap-4 group">
            <div className="w-16 h-16 lg:w-20 lg:h-20 rounded-2xl flex items-center justify-center bg-white border border-line">
                 <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo"
                  width={56}
                  height={56}
                  className="object-contain"
                  priority
                />
            </div>
            <div>
              <span className="font-display text-3xl md:text-4xl lg:text-5xl font-bold tracking-tight text-ink">Ofijan</span>
              <p className="text-xs md:text-sm text-ink-soft mt-1">Exam preparation for Ethiopia</p>
            </div>
          </Link>

          <div className="space-y-4 max-w-lg">
            <h2 className="font-display text-2xl md:text-3xl lg:text-3xl font-bold leading-tight text-ink">
              Welcome back — your next exam is waiting
            </h2>
            <p className="text-base md:text-lg text-ink-soft leading-relaxed">
              Pick up where you left off: timed practice, instant feedback, and progress tracking for your Exit Exam and GAT preparation.
            </p>
            <ul className="space-y-2.5 pt-2 text-sm text-ink-soft">
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Exit exam and NGAT (GAT) practice by department
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Timed modes that mirror the real exam
              </li>
              <li className="flex items-center gap-2.5">
                <span className="w-1.5 h-1.5 rounded-full bg-gold" aria-hidden="true" />
                Quizzes and leagues that make practice a habit
              </li>
            </ul>
          </div>
        </div>

        {/* --- RIGHT PANEL: The Login Card with enhanced design - optimized for 14-inch screens --- */}
        {/* Card: soft violet-tinted lift so it sits on the mist canvas (same shadow language as app cards) */}
        <div className="bg-white md:rounded-2xl lg:rounded-2xl pl-4 pr-4 md:pl-6 md:pr-8 lg:pl-10 lg:pr-12 py-6 md:py-8 lg:py-9 border border-line shadow-[0_1px_2px_rgba(33,28,70,0.04),0_12px_32px_-12px_rgba(89,79,182,0.14)] w-full max-w-md md:max-w-lg lg:max-w-none mx-auto">

          <div className="text-center mb-5 md:mb-6">
            {/* Mobile: Show logo and welcome text */}
            <div className="md:hidden flex flex-col items-center gap-3 mb-4">
              <div className="w-14 h-14 rounded-2xl flex items-center justify-center bg-white border border-line">
                <Image
                  src="/images/olml.png"
                  alt="Ofijan Logo"
                  width={40}
                  height={40}
                  className="object-contain"
                  priority
                />
              </div>
              <div className="text-center">
                <h2 className="font-display text-xl lg:text-2xl font-bold text-ink mb-1">Welcome back</h2>
                <p className="text-xs text-ink-soft">Sign in to continue preparing</p>
              </div>
            </div>

            {/* Desktop/Tablet: Show sign in heading */}
            <h2 className="hidden md:block font-display text-lg md:text-xl lg:text-2xl font-bold text-ink mb-1">Sign in to your account</h2>
            <p className="hidden md:block text-xs text-ink-soft">Enter your credentials to continue</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3 md:space-y-4">
            {error && (
              <div className="rounded-xl bg-destructive/5 border border-destructive/20 p-3 md:p-4 text-xs md:text-sm text-destructive flex items-center gap-3">
                <AlertCircle className="w-4 h-4 md:w-5 md:h-5 shrink-0" />
                <span className="font-medium">{error}</span>
              </div>
            )}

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
                  className="w-full pl-10 pr-3 py-3 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm [&:-webkit-autofill]:[box-shadow:inset_0_0_0_9999px_#f6f5fb] [&:-webkit-autofill]:[-webkit-text-fill-color:#211c46]"
                  placeholder="you@example.com"
                  required
                  autoComplete="email"
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between items-center">
              <label htmlFor="password" className="text-xs font-semibold text-ink">
                Password
              </label>
                <Link href="/forgot-password" className="text-xs text-primary hover:text-primary-dark transition-colors font-semibold">
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-mist border border-line rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-ink placeholder-ink-soft transition-all text-sm [&:-webkit-autofill]:[box-shadow:inset_0_0_0_9999px_#f6f5fb] [&:-webkit-autofill]:[-webkit-text-fill-color:#211c46]"
                  placeholder="••••••••"
                  required
                  autoComplete="current-password"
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

            <div className="flex items-center">
              <label htmlFor="rememberMe" className="flex items-center gap-2 cursor-pointer">
                <div className="relative flex items-center">
                  <input
                    id="rememberMe"
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="peer sr-only"
                  />
                  <div className="w-4 h-4 border-2 border-line rounded-md bg-mist peer-checked:bg-primary peer-checked:border-primary transition-all" />
                  <CheckCircle className="absolute inset-0 w-4 h-4 text-white scale-0 peer-checked:scale-100 transition-transform pointer-events-none" strokeWidth={3} />
                </div>
                <span className="text-xs text-ink-soft">Remember me</span>
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading || !email || !password}
              className="w-full flex items-center justify-center gap-2 py-3 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold text-sm shadow-md shadow-primary/25 hover:shadow-lg hover:shadow-primary/30 disabled:opacity-50 disabled:cursor-not-allowed disabled:shadow-none transition-all active:scale-[0.99]"
            >
              {isLoading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign in</span>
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

            {/* Telegram login — official signed widget, verified server-side */}
            <TelegramLoginButton onAuth={handleTelegramAuth} />
            {telegramUnknown && (
              <p className="text-xs text-center text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                This Telegram account isn&apos;t connected to an Ofijan account yet. Log in with
                your email first, then connect Telegram from your profile — or register below.
              </p>
            )}
            {telegramError && (
              <p className="text-xs text-center text-red-600" role="alert">{telegramError}</p>
            )}
          </form>

          <div className="mt-5 pt-4 border-t border-line">
            <p className="text-center text-xs text-ink-soft">
              Don&apos;t have an account?{' '}
              <Link href="/register" className="text-primary font-semibold hover:text-primary-dark transition-colors">
                Sign up for free
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}