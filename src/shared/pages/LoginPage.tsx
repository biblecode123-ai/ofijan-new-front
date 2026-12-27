"use client";

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Mail, Lock, Eye, EyeOff, ArrowRight, AlertCircle } from 'lucide-react';
import { useState, useEffect } from 'react';
// Adjust this import based on your actual project structure
import { useAuth } from '../contexts/AuthContext';
import { authAPI } from '../lib/apiClient';
import TelegramLoginButton from '../components/auth/TelegramLoginButton';
import AuthShell from '../components/auth/AuthShell';
import AuthField, { AuthDivider, AuthSubmit, PasswordToggle } from '../components/auth/AuthField';
import type { TelegramAuthPayload } from '../hooks/useTelegramLogin';
import { RETURN_PARAM, safeReturnPath, withReturnParam } from '../lib/authRedirect';
import { trackLogin } from '../lib/analytics';

export default function LoginPage() {
  const router = useRouter();
  const auth = useAuth();
  const searchParams = useSearchParams();
  const { isLoading: authLoading } = auth;

  // Where the student was before being sent to sign in (e.g. a quiz's Start
  // button sends ?redirect=/quizzes/12). Only same-site paths are honoured.
  const redirectTo = safeReturnPath(searchParams?.get(RETURN_PARAM));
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

  const clearAcquisitionContext = () => {
    try {
      localStorage.removeItem('ofijan_referral_code');
      localStorage.removeItem('ofijan_visitor_id');
    } catch {
      // Login must never depend on browser storage.
    }
  };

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
        trackLogin('telegram');
        // AuthResponse.user is the broader User type; auth.login expects the
        // raw API shape (role as string|RoleObject). Cast through unknown to
        // bridge the type variance without weakening the context contract.
        auth.login(res.token, res.user as unknown as Parameters<typeof auth.login>[1]);
        clearAcquisitionContext();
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
      // Return to the page that sent the student here, else the default.
      const targetPath = redirectTo || defaultDashboard(Boolean(auth.user.is_premium));
      router.replace(targetPath);
    }
  }, [auth, router, authLoading, defaultDashboard, isLoggingIn, redirectTo]);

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
        trackLogin('email');
        if (rememberMe) {
          localStorage.setItem('remembered_email', email);
        } else {
          localStorage.removeItem('remembered_email');
        }

        auth.login(data.token, data.user);
        clearAcquisitionContext();

        const isPremium = Boolean(data.user.is_premium);

        // Return to the page that sent the student here, else the default.
        const targetPath = redirectTo || defaultDashboard(isPremium);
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
    <AuthShell
      eyebrow={<><span lang="am" className="font-[family-name:var(--font-ethiopic)]">እንኳን ደህና መጡ</span> · Welcome back</>}
      asideTitle="Your next exam is waiting. Pick up where you left off."
      asideBody="Timed practice, instant feedback and progress tracking for the Exit Exam and NGAT (GAT)."
      points={[
        'Exit Exam and NGAT (GAT) practice by department',
        'Timed modes that mirror the real exam',
        'Quizzes and leagues that make practice a habit',
      ]}
      title="Sign in"
      subtitle="Use the email and password you registered with."
      footer={
        <>
          New to Ofijan?{' '}
          <Link href={withReturnParam('/register', redirectTo)} className="font-semibold text-primary hover:text-primary-dark">
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-sm text-destructive">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">{error}</span>
          </div>
        )}

        <AuthField
          id="email"
          label="Email address"
          icon={Mail}
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@example.com"
          required
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
        />

        <AuthField
          id="password"
          label="Password"
          icon={Lock}
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          placeholder="Your password"
          required
          autoComplete="current-password"
          labelAction={
            <Link href="/forgot-password" className="text-sm font-semibold text-primary hover:text-primary-dark">
              Forgot password?
            </Link>
          }
          trailing={
            <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)}>
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
            </PasswordToggle>
          }
        />

        <label htmlFor="rememberMe" className="flex w-fit cursor-pointer items-center gap-2.5 select-none">
          <input
            id="rememberMe"
            type="checkbox"
            checked={rememberMe}
            onChange={(e) => setRememberMe(e.target.checked)}
            className="h-[18px] w-[18px] cursor-pointer rounded-[5px] border-line accent-primary"
          />
          <span className="text-sm text-ink-soft">Remember me</span>
        </label>

        <AuthSubmit busy={isLoading} disabled={isLoading || !email || !password}>
          <span>Sign in</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </AuthSubmit>

        <AuthDivider />

        {/* Telegram login — official signed widget, verified server-side */}
        <TelegramLoginButton onAuth={handleTelegramAuth} />
        {telegramUnknown && (
          <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-sm text-amber-800">
            This Telegram account isn&apos;t connected to an Ofijan account yet. Sign in with
            your email first, then connect Telegram from your profile, or create an account.
          </p>
        )}
        {telegramError && (
          <p className="text-center text-sm text-destructive" role="alert">{telegramError}</p>
        )}
      </form>
    </AuthShell>
  );
}
