"use client";

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import TelegramLoginButton from '../components/auth/TelegramLoginButton';
import type { TelegramAuthPayload } from '../hooks/useTelegramLogin';
import { Mail, Lock, User, Check, CheckCircle, Eye, EyeOff, AlertCircle, ArrowRight, RefreshCw } from 'lucide-react';
import AuthShell from '../components/auth/AuthShell';
import AuthField, { AuthDivider, AuthSubmit, PasswordToggle } from '../components/auth/AuthField';
import { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { markProfileSetupPending } from '../lib/profileNudge';
import { authAPI } from '../lib/apiClient';
import { trackSignUp } from '../lib/analytics';
import {
  RETURN_PARAM,
  REGISTER_PASSWORD_HINT,
  REGISTER_PASSWORD_SPECIALS,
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

  // Use a random first-party visitor ID, not IP/browser fingerprinting.
  const getAcquisitionContext = () => {
    const params = new URLSearchParams(window.location.search);
    let referralCode = params.get('referral_code') || params.get('ref') || undefined;
    let visitorId: string | undefined;
    try {
      referralCode = referralCode || localStorage.getItem('ofijan_referral_code') || undefined;
      visitorId = localStorage.getItem('ofijan_visitor_id') || undefined;
      if (!visitorId && typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
        visitorId = crypto.randomUUID();
        localStorage.setItem('ofijan_visitor_id', visitorId);
      }
    } catch {
      // Storage/attribution is optional and must never block registration.
    }
    return {
      referral_code: referralCode?.slice(0, 100),
      visitor_id: visitorId,
    };
  };
  const clearAcquisitionContext = () => {
    try {
      localStorage.removeItem('ofijan_referral_code');
      localStorage.removeItem('ofijan_visitor_id');
    } catch {
      // Acquisition context cleanup must never affect authentication.
    }
  };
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
      const res = await authAPI.telegramRegister(payload, getAcquisitionContext());
      if (res.token && res.user) {
        trackSignUp('telegram');
        markProfileSetupPending();
        login(res.token, res.user as unknown as Parameters<typeof login>[1]);
        clearAcquisitionContext();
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
          ...getAcquisitionContext(),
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

      // The API returned success: count the account creation, not the form submit.
      trackSignUp('email');

      // Persist the session so the resend-verification call is authenticated,
      // but do NOT navigate away: the student first sees the "check your
      // email" panel (spec #20). The EmailVerificationBanner also rides the
      // session from here on.
      if (data.token && typeof data.token === 'string' && data.user) {
        login(data.token, data.user as any);
      } else if (data.token && typeof data.token === 'string') {
        localStorage.setItem('token', data.token);
      }
      clearAcquisitionContext();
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

  const confirmMismatch = confirmPassword.length > 0 && confirmPassword !== password;

  return (
    <AuthShell
      eyebrow="Free to start · Exit Exam and NGAT (GAT)"
      asideTitle="Start preparing for the exam that decides your next step."
      asideBody="Create a free account to practise the Exit Exam and NGAT (GAT) with timed practice, answer explanations and progress tracking."
      points={[
        'Free to start, upgrade only if you need more',
        'Progress tracked across every category',
        'Short notes and study plans for your department',
      ]}
      title={justRegistered ? 'Check your email' : 'Create your account'}
      subtitle={justRegistered ? 'One more step to secure your account.' : 'It takes less than a minute.'}
      footer={
        <>
          Already have an account?{' '}
          <Link href={withReturnParam('/login', returnPath)} className="font-semibold text-primary hover:text-primary-dark">
            Sign in
          </Link>
        </>
      }
    >
      {justRegistered ? (
        <div className="space-y-5 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-primary/10">
            <Mail className="h-7 w-7 text-primary" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-xl font-bold text-ink">Account created!</h2>
            <p className="mt-2 text-sm text-ink-soft">
              We&apos;ve sent a verification link to
              <span className="block break-all font-semibold text-ink">{email}</span>
            </p>
            <p className="mt-2 text-sm text-ink-soft">Please check your inbox and verify your email address.</p>
          </div>

          {resendNote && (
            <p
              role={resendNote.kind === 'ok' ? 'status' : 'alert'}
              className={`text-sm ${resendNote.kind === 'ok' ? 'text-emerald-700' : 'text-destructive'}`}
            >
              {resendNote.text}
            </p>
          )}

          <div className="space-y-2.5">
            <button
              type="button"
              onClick={() => router.replace(afterRegisterPath)}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 text-[0.95rem] font-semibold text-white transition-colors hover:bg-primary-dark"
            >
              Complete your profile
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleResendVerification}
              disabled={resendIn > 0}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl border border-line bg-white px-4 text-[0.95rem] font-semibold text-ink transition-colors hover:border-primary/40 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${resendIn > 0 ? 'animate-spin' : ''}`} aria-hidden="true" />
              {resendIn > 0 ? `Resend available in ${resendIn}s` : 'Resend verification email'}
            </button>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-5">
          {error && (
            <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/20 bg-destructive/5 p-3.5 text-sm text-destructive">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="font-medium">{error}</span>
            </div>
          )}

          <AuthField
            id="name"
            name="name"
            label="Full name"
            icon={User}
            type="text"
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Abebe Kebede"
            required
          />

          <AuthField
            id="email"
            name="email"
            label="Email address"
            icon={Mail}
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            spellCheck={false}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="name@example.com"
            required
          />

          <AuthField
            id="password"
            name="new-password"
            label="Password"
            icon={Lock}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Create a password"
            required
            minLength={8}
            invalid={passwordInvalid && passwordProblems.some((p) => p.startsWith('only'))}
            hintId="password-hint"
            hint={<PasswordChecklist password={password} problems={passwordProblems} />}
            trailing={
              <PasswordToggle shown={showPassword} onToggle={() => setShowPassword(!showPassword)}>
                {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              </PasswordToggle>
            }
          />

          <AuthField
            id="confirmPassword"
            name="confirm-password"
            label="Confirm password"
            icon={Lock}
            type={showPassword ? 'text' : 'password'}
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Type it again"
            required
            invalid={confirmMismatch}
            hintId="confirm-password-error"
            hint={confirmMismatch ? 'Passwords do not match.' : undefined}
            trailing={
              confirmPassword ? (
                <span className="flex h-9 w-9 items-center justify-center" aria-hidden="true">
                  {confirmMismatch ? (
                    <AlertCircle className="h-[18px] w-[18px] text-destructive" />
                  ) : (
                    <CheckCircle className="h-[18px] w-[18px] text-emerald-600" />
                  )}
                </span>
              ) : undefined
            }
          />

          <label htmlFor="agreeTerms" className="flex cursor-pointer items-start gap-2.5 select-none">
            <input
              id="agreeTerms"
              name="agree-terms"
              type="checkbox"
              checked={agreedToTerms}
              onChange={(e) => setAgreedToTerms(e.target.checked)}
              className="mt-0.5 h-[18px] w-[18px] shrink-0 cursor-pointer rounded-[5px] border-line accent-primary"
              required
            />
            <span className="text-sm leading-snug text-ink-soft">
              I agree to the{' '}
              <Link href="/terms" className="font-semibold text-primary hover:text-primary-dark hover:underline">Terms</Link>{' '}
              and{' '}
              <Link href="/privacy" className="font-semibold text-primary hover:text-primary-dark hover:underline">Privacy Policy</Link>
            </span>
          </label>

          <AuthSubmit
            busy={isLoading}
            disabled={isLoading || !name || !email || !password || !confirmPassword || !agreedToTerms}
          >
            <span>Create free account</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </AuthSubmit>

          <AuthDivider />

          {telegramError && (
            <p className="flex items-start gap-1.5 text-sm text-destructive" role="alert">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              {telegramError}
            </p>
          )}
          <TelegramLoginButton onAuth={handleTelegramRegister} />
        </form>
      )}
    </AuthShell>
  );
}

/**
 * The backend's password rule as a live checklist. Built from
 * registerPasswordProblems so it can never drift from the real check.
 */
const PASSWORD_RULES: { label: string; problemPrefix: string }[] = [
  { label: '8+ characters', problemPrefix: 'at least 8' },
  { label: 'Uppercase letter', problemPrefix: 'an uppercase' },
  { label: 'Lowercase letter', problemPrefix: 'a lowercase' },
  { label: 'Number', problemPrefix: 'a number' },
  { label: `Symbol (${REGISTER_PASSWORD_SPECIALS.split('').join(' ')})`, problemPrefix: 'one of' },
];

function PasswordChecklist({ password, problems }: { password: string; problems: string[] }) {
  if (!password) {
    return <span>{REGISTER_PASSWORD_HINT}</span>;
  }
  const badChars = problems.find((p) => p.startsWith('only'));
  return (
    <div className="space-y-1.5">
      <ul className="flex flex-wrap gap-1.5" aria-label="Password requirements">
        {PASSWORD_RULES.map((rule) => {
          const met = !problems.some((p) => p.startsWith(rule.problemPrefix));
          return (
            <li
              key={rule.label}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                met ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : 'border-line bg-mist text-ink-soft'
              }`}
            >
              {met ? <Check className="h-3 w-3" strokeWidth={3} aria-hidden="true" /> : <span className="h-1 w-1 rounded-full bg-ink-soft/50" aria-hidden="true" />}
              {rule.label}
              <span className="sr-only">{met ? ' (done)' : ' (still needed)'}</span>
            </li>
          );
        })}
      </ul>
      {badChars && <p className="text-destructive">Use {badChars}.</p>}
    </div>
  );
}
