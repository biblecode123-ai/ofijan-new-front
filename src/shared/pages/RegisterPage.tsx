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
import {
  RETURN_PARAM,
  REGISTER_PASSWORD_HINT,
  registerPasswordProblems,
  safeReturnPath,
  withReturnParam,
} from '../lib/authRedirect';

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
  const [telegramError, setTelegramError] = useState('');
  // Post-registration state (spec: "Account created! Check your email")
  const [justRegistered, setJustRegistered] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [resendNote, setResendNote] = useState<{ kind: 'ok' | 'error'; text: string } | null>(null);
  // Page that sent the student here (?redirect=/quizzes/12), validated as a
  // same-site path. Read on mount so this page needs no Suspense boundary.
  const [returnPath, setReturnPath] = useState<string | null>(null);
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      setReturnPath(safeReturnPath(params.get(RETURN_PARAM)));
    } catch {
      setReturnPath(null);
    }
  }, []);
  // New accounts must finish their profile first (SiteShell sends them to
  // onboarding); the return page rides along so onboarding can use it.
  const afterRegisterPath = withReturnParam('/onboarding/profile', returnPath);
  const passwordProblems = registerPasswordProblems(password);
  const passwordInvalid = password.length > 0 && passwordProblems.length > 0;

  // Department/university are intentionally NOT collected at signup —
  // students fill them later on /student/profile.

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
        router.replace(afterRegisterPath);
      }
    } catch (e) {
      setTelegramError(e instanceof Error ? e.message : 'Telegram registration failed. Please try again.');
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    // Same rule as the backend's registration check (see lib/authRedirect).
    if (passwordProblems.length > 0) {
      setError(`Your password needs ${passwordProblems.join(', ')}.`);
      return;
    }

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
            <h2 className="font-display text-2xl md:text-3xl lg:text-3xl font-bold leading-tight text-ink">
              Start preparing for the exam that decides your next step
            </h2>
            <p className="text-base md:text-lg text-ink-soft leading-relaxed">
              Create a free account to practise the exit exam and NGAT (GAT), with timed practice, answer explanations and progress tracking.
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
                <h1 className="font-display text-xl lg:text-2xl font-bold text-ink mb-1">Create your account</h1>
                <p className="text-xs text-ink-soft">Start with free practice exams today</p>
              </div>
            </div>

            {/* Desktop/Tablet: Show create account heading */}
            <h1 className="hidden md:block font-display text-lg md:text-xl lg:text-2xl font-bold text-ink mb-1">Create your account</h1>
            <p className="hidden md:block text-xs text-ink-soft">Enter your details to get started</p>
          </div>

          {justRegistered ? (
            <div className="text-center py-4 space-y-4">
              <div className="w-14 h-14 rounded-full bg-primary/10 flex items-center justify-center mx-auto">
                <Mail className="w-7 h-7 text-primary" />
              </div>
              <div>
                <h2 className="font-display text-xl font-bold text-ink">Account created!</h2>
                <p className="text-sm text-ink-soft mt-2">
                  We&apos;ve sent a verification link to
                  <span className="block font-semibold text-ink">{email}</span>
                </p>
                <p className="text-xs text-ink-soft mt-2">Please check your inbox and verify your email address.</p>
              </div>

              {resendNote && (
                <p
                  role={resendNote.kind === 'ok' ? 'status' : 'alert'}
                  className={`text-xs ${resendNote.kind === 'ok' ? 'text-emerald-600' : 'text-destructive'}`}
                >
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
                  onClick={() => router.replace(afterRegisterPath)}
                  className="w-full py-2.5 px-4 bg-primary hover:bg-primary-dark text-white rounded-xl font-semibold text-sm transition-all"
                >
                  Complete Your Profile
                </button>
              </div>
            </div>
          ) : (
            <>
          {error && (
            <div role="alert" className="rounded-xl bg-destructive/5 border border-destructive/20 p-2 md:p-3 text-xs text-destructive flex items-center gap-2">
              <AlertCircle className="w-3.5 h-3.5 md:w-4 md:h-4 shrink-0" aria-hidden="true" />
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
                  name="name"
                  type="text"
                  autoComplete="name"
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
                  name="email"
                  type="email"
                  autoComplete="email"
                  inputMode="email"
                  autoCapitalize="none"
                  spellCheck={false}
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
                  name="new-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  aria-describedby="password-hint"
                  aria-invalid={passwordInvalid || undefined}
                  className={`w-full pl-10 pr-10 py-2.5 bg-mist border rounded-xl focus:outline-none focus:ring-2 focus:ring-primary/30 text-ink placeholder-ink-soft transition-all text-sm ${
                    passwordInvalid ? 'border-destructive/40 focus:border-destructive' : 'border-line focus:border-primary'
                  }`}
                  placeholder="Enter your password"
                  required
                  minLength={8}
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
              <p id="password-hint" className={`text-[11px] ${passwordInvalid ? 'text-destructive' : 'text-ink-soft'}`}>
                {passwordInvalid ? `Still needed: ${passwordProblems.join(', ')}.` : REGISTER_PASSWORD_HINT}
              </p>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="confirmPassword" className="text-xs font-semibold text-ink">
                Confirm password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  id="confirmPassword"
                  name="confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  aria-describedby={confirmPassword && confirmPassword !== password ? 'confirm-password-error' : undefined}
                  aria-invalid={(confirmPassword && confirmPassword !== password) || undefined}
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
                <p id="confirm-password-error" className="text-[11px] text-destructive">Passwords do not match.</p>
              )}
            </div>

            <label htmlFor="agreeTerms" className="flex items-center gap-2 cursor-pointer">
              <div className="relative flex items-center">
                <input
                  id="agreeTerms"
                  name="agree-terms"
                  type="checkbox"
                  checked={agreedToTerms}
                  onChange={(e) => setAgreedToTerms(e.target.checked)}
                  className="peer sr-only"
                  required
                />
                <div className="w-4 h-4 border-2 border-line rounded-md bg-white peer-checked:bg-primary peer-checked:border-primary peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2 transition-all" aria-hidden="true" />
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
              <Link href={withReturnParam('/login', returnPath)} className="text-primary font-semibold hover:text-primary-dark transition-colors">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
