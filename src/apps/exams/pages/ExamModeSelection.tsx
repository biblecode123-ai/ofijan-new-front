"use client";

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { BookOpen, Gamepad2, FileText, Clock, Lock } from 'lucide-react';
import { apiClient, fetchAPI } from '@shared/lib/apiClient';
import { examCategoriesStore } from '@shared/hooks/useExamCategories';
import StudentLayout from '@shared/components/StudentLayout';
import Loader from '@shared/components/Loader';
import QuizPremiumModal from '@shared/components/QuizPremiumModal';
import PremiumExamGate from '@shared/components/PremiumExamGate';
import { useAuth } from '@shared/contexts/AuthContext';
import { useAccessGate } from '@shared/components/AccessGate';
import {
  ACCESS_MESSAGES,
  evaluateAccess,
  isProfileDenial,
  type AccessDenial,
} from '@shared/lib/accessRules';

interface Exam {
  id: number;
  name: string;
  category: string;
  topic: string;
  totalQuestions: number;
  duration: number;
  isPremium: boolean;
  /** null = general exam every department may open. */
  departmentId?: string | number | null;
  /** False when the backend reported no time limit (total_time null). */
  hasTimeLimit?: boolean;
  description?: string;
}

interface ExamCategory {
  id: number;
  name: string;
  slug: string;
}

/**
 * Backend-authoritative allowed modes (canonical catalog names).
 * The mode-selection UI only ever renders modes the backend will accept;
 * the backend independently re-validates on attempt start.
 */
interface AllowedModesResponse {
  exam_id: number;
  allowed_modes: string[];
}

type Variant = 'student' | 'public';

interface ExamModeSelectionProps {
  examId: string;
  /** student: full chrome, navigates to /student/exam/{id}/{mode}. public: bare chrome, navigates to /exam/{id}?mode={mode}. */
  variant: Variant;
}

interface ModeCard {
  id: string;
  name: string;
  description: string;
  icon: React.ReactNode;
  features: string[];
}

// One visual treatment for every mode — the mode's own name and description
// carry the distinction, not a per-mode color.
const MODE_CARDS: Record<string, ModeCard> = {
  gaming: {
    id: 'gaming',
    name: 'Gaming Mode',
    description: 'Earn points and climb the leaderboard while you practice',
    icon: <Gamepad2 className="w-7 h-7" />,
    features: ['Points for every correct answer', 'Streak tracking', 'Leaderboards'],
  },
  real_state: {
    id: 'real-exam',
    name: 'Real Exam Mode',
    description: 'The official exam, exactly as it will be: strict timing, score at the end',
    icon: <FileText className="w-7 h-7" />,
    features: ['Strict official timing', 'No feedback until you finish', 'Score and review at the end'],
  },
  test: {
    id: 'test',
    name: 'Test Mode',
    description: 'A full timed run with your results right after',
    icon: <Clock className="w-7 h-7" />,
    features: ['Timed questions', 'Immediate results', 'Review every answer'],
  },
  study: {
    id: 'study',
    name: 'Study Mode',
    description: 'Take it slow and learn from each question as you go',
    icon: <BookOpen className="w-7 h-7" />,
    features: ['No time pressure', 'Explanation for every question', 'Learn as you answer'],
  },
};

const ExamModeSelection: React.FC<ExamModeSelectionProps> = ({ examId, variant }) => {
  const router = useRouter();
  const { user, isLoggedIn, isLoading: authLoading } = useAuth();
  const { guard } = useAccessGate();

  const [exam, setExam] = useState<Exam | null>(null);
  const [category, setCategory] = useState<ExamCategory | null>(null);
  /** Set when the backend rejected the fetch for department reasons (403). */
  const [deptDenial, setDeptDenial] = useState<AccessDenial | null>(null);
  /** Canonical mode names from the backend; null until loaded (then fall back to category heuristic). */
  const [allowedModes, setAllowedModes] = useState<string[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // True when every detail endpoint answered 403 INSUFFICIENT_ENTITLEMENT —
  // renders the shared premium gate instead of a misleading "Exam not found".
  const [premiumLocked, setPremiumLocked] = useState(false);
  const [showPremium, setShowPremium] = useState(false);

  useEffect(() => {
    const fetchExamDetails = async () => {
      try {
        setLoading(true);
        // Fresh run — clear any denial left over from a previous exam/auth state.
        setDeptDenial(null);
        setPremiumLocked(false);
        setError(null);

        let examData: any = null;
        let publicRes: any = null;
        let studentFallback: any = null;

        // Student variant prefers the student API; public variant prefers the
        // public API — each falls back to the other so a failed endpoint never
        // blocks mode selection. Fetch errors are collected (not swallowed) so
        // an entitlement denial can be recognized below.
        const studentFirst = variant === 'student';
        const studentRes = studentFirst
          ? await apiClient.student.getExam(examId).catch((e: any) => ({ error: e?.message || 'request failed', code: e?.code }))
          : null;
        if (studentRes?.data?.id) {
          examData = studentRes.data;
        }
        if (!examData) {
          publicRes = await apiClient.exam.getById(examId).catch((e: any) => ({ error: e?.message || 'request failed', code: e?.code }));
          if (publicRes?.exam?.id) {
            examData = publicRes.exam;
          }
        }
        if (!examData && !studentFirst) {
          studentFallback = await apiClient.student.getExam(examId).catch((e: any) => ({ error: e?.message || 'request failed', code: e?.code }));
          if (studentFallback?.data?.id) {
            examData = studentFallback.data;
          }
        }

        if (!examData) {
          // Both detail endpoints are entitlement-gated: a free student opening
          // a premium exam gets 403 from every path. Surface the upgrade gate
          // (same contract the exam mode pages use) rather than "not found".
          const msgs = [
            (studentRes as any)?.error,
            publicRes?.error,
            studentFallback?.error,
          ]
            .filter(Boolean)
            .join(' ');

          // Department gate (backend `department` middleware) — must be
          // checked BEFORE the premium regex, whose /premium/i could
          // otherwise misread these as an entitlement problem.
          const codes = [
            (studentRes as any)?.code,
            publicRes?.code,
            studentFallback?.code,
          ].filter(Boolean) as string[];
          if (codes.includes('DEPARTMENT_REQUIRED')) {
            setDeptDenial('DEPARTMENT_REQUIRED');
            return;
          }
          if (codes.includes('DEPARTMENT_MISMATCH')) {
            setDeptDenial('WRONG_DEPARTMENT');
            return;
          }

          if (/subscription plan|INSUFFICIENT_ENTITLEMENT|premium/i.test(msgs)) {
            setPremiumLocked(true);
            return;
          }
          setError(`Exam with ID ${examId} not found`);
          return;
        }

        // The public detail endpoint intentionally returns MINIMAL metadata
        // (id/title/count only — no department or premium flags) so guests can
        // browse every exam. When a student is signed in, complete the record
        // from the authed endpoint: it carries department_id + audience +
        // is_premium, and its 403 (department/entitlement middleware) tells us
        // right here that this exam must stay locked instead of silently
        // rendering "Start Test Mode" for content they may not open.
        if (examData && isLoggedIn && examData.department_id === undefined) {
          let authedCode: string | null = null;
          let authedData: any = null;
          try {
            const res: any = await fetchAPI<any>(`/exams/${examId}`);
            authedData = res?.data ?? res;
          } catch (e: any) {
            // NOTE: apiClient.student.getExam swallows this 403 by falling
            // back to the ungated public endpoint, so call fetchAPI directly
            // to keep the middleware's error_code (department/entitlement).
            authedCode = e?.code ?? null;
          }
          if (authedCode === 'DEPARTMENT_REQUIRED') {
            setDeptDenial('DEPARTMENT_REQUIRED');
            return;
          }
          if (authedCode === 'DEPARTMENT_MISMATCH') {
            setDeptDenial('WRONG_DEPARTMENT');
            return;
          }
          if (authedCode === 'INSUFFICIENT_ENTITLEMENT') {
            setPremiumLocked(true);
            return;
          }
          if (authedData?.id) {
            examData = { ...examData, ...authedData };
          }
        }

        // Normalize category. Guard null: typeof null === 'object', so a null
        // category used to fall through as the string "undefined".
        const rawCategory = examData.category;
        const categoryName = rawCategory && typeof rawCategory === 'object'
          ? (rawCategory.name || 'General')
          : (examData.category_name || rawCategory || 'General');

        const rawDuration = examData.duration || examData.total_time;

        const normalizedExam: Exam = {
          id: Number(examData.id),
          name: examData.name || examData.exam_title || `Exam #${examId}`,
          category: String(categoryName),
          topic: examData.topic && typeof examData.topic === 'object' ? examData.topic?.topic_name : (examData.topic || 'General'),
          totalQuestions: examData.totalQuestions || examData.questions_count || examData.question_count
            || (Array.isArray(examData.questions) ? examData.questions.length : 0),
          duration: rawDuration || 60,
          isPremium: Boolean(examData.isPremium || examData.is_premium),
          departmentId: examData.department_id ?? null,
          hasTimeLimit: Boolean(rawDuration),
          description: examData.description,
        };

        // Resolve true count when metadata omits it (backend returns null counts).
        if (!normalizedExam.totalQuestions) {
          try {
            const countRes = await fetch(`/api/exam-counts?ids=${examId}`);
            const countData = await countRes.json();
            const trueCount = Number(countData?.counts?.[String(examId)] || 0);
            if (trueCount > 0) normalizedExam.totalQuestions = trueCount;
          } catch {
            // Failed to resolve question count - use default
          }
        }
        setExam(normalizedExam);

        // The public detail endpoint is deliberately ungated so every exam
        // stays discoverable — which means a successful fetch here does NOT
        // mean the student may open this exam. Re-apply the shared rules
        // (profile → department → ownership → premium) client-side; the
        // backend re-enforces the same order on start + questions.
        const access = evaluateAccess(user, {
          departmentId: normalizedExam.departmentId,
          requiresPremium:
            normalizedExam.isPremium ||
            ['premium', 'tutorial'].includes(String((examData as any)?.audience || '')),
          kind: 'exam',
        });
        if (!access.allowed) {
          if (access.denial === 'PREMIUM_REQUIRED') {
            setPremiumLocked(true);
          } else {
            setDeptDenial(access.denial);
          }
          return;
        }

        // Fetch category details for the heuristic fallback below (shared
        // runtime store — module-cached, deduplicated with every other surface).
        try {
          const categories = await examCategoriesStore.load();
          const examCategory = categories.find(cat =>
            cat.name?.toLowerCase() === normalizedExam.category?.toLowerCase()
          );
          setCategory(examCategory ? { id: examCategory.id, name: examCategory.name, slug: examCategory.slug || "" } : null);
        } catch {
          // Categories are optional
        }

        // Authoritative allowed modes from the backend (per-exam config or
        // category defaults). Requires auth — the public variant falls back
        // to the category heuristic, and the backend re-validates on start.
        if (variant === 'student') {
          try {
            const payload = await fetchAPI<AllowedModesResponse | { data: AllowedModesResponse }>(
              `/exams/${examId}/allowed-modes`,
            );
            const resolved = (payload as any)?.data ?? payload;
            if (Array.isArray(resolved?.allowed_modes) && resolved.allowed_modes.length > 0) {
              setAllowedModes(resolved.allowed_modes);
            }
          } catch {
            // Backend unavailable — fall back to category-based derivation
          }
        }

      } catch {
        setError('Failed to load exam details');
      } finally {
        setLoading(false);
      }
    };

    // Wait for the session to hydrate: running before that makes
    // isLoggedIn read false and skips the student access probe below.
    if (authLoading) return;

    if (examId) {
      fetchExamDetails();
    }
  }, [examId, variant, isLoggedIn, authLoading]);

  const getAvailableModes = (): ModeCard[] => {
    if (!exam) return [];

    // Backend-authoritative list wins whenever available. Map canonical
    // catalog names to their UI cards so only permitted modes render.
    if (allowedModes && allowedModes.length > 0) {
      return allowedModes
        .map((name) => MODE_CARDS[name])
        .filter(Boolean);
    }

    // Fallback (endpoint unavailable): derive from the category slug.
    const modes: ModeCard[] = [];
    const categorySlug = (category?.slug || exam.category || '').toString().toLowerCase();

    if (categorySlug === 'quiz' || categorySlug.includes('quiz')) {
      modes.push(MODE_CARDS.gaming);
    } else if (categorySlug === 'real-exam' || categorySlug === 'real-exams') {
      modes.push(MODE_CARDS.real_state);
    } else {
      modes.push(MODE_CARDS.test);
      modes.push(MODE_CARDS.study);
    }

    return modes;
  };

  const isPremiumUser = !!user?.is_premium;

  /**
   * Client-side premium lock — mirrors the category pages' QuizPremiumModal
   * pattern so non-premium users never see a Start button that the backend
   * will reject. Gaming Mode is premium-only; premium exams lock every mode.
   * The backend re-validates entitlement on attempt start regardless.
   */
  const isModeLocked = (modeId: string) => {
    if (isPremiumUser) return false;
    if (modeId === 'gaming') return true;
    if (exam?.isPremium) return true;
    return false;
  };

  const handleModeSelect = (modeId: string) => {
    // Access rules first — profile → department → ownership → premium. The
    // backend re-validates the same rules on attempt start; this keeps the
    // exact lock reason visible before any mode-specific gate.
    if (
      !guard({
        departmentId: exam?.departmentId ?? null,
        requiresPremium: exam?.isPremium,
        kind: 'exam',
      })
    ) {
      return;
    }
    if (isModeLocked(modeId)) {
      setShowPremium(true);
      return;
    }
    if (variant === 'public') {
      // Public runner reads ?mode= (real-exam → RealExamMode, else PublicTestMode).
      router.push(`/exam/${examId}?mode=${modeId}`);
      return;
    }
    // Dedicated student mode runners.
    router.push(`/student/exam/${examId}/${modeId}`);
  };

  const renderContent = (currentExam: Exam) => (
    <div className="max-w-4xl mx-auto px-4 py-10">
      {/* Exam header */}
      <div className="bg-white rounded-xl border border-line p-6 mb-10">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-ink mb-2">{currentExam.name}</h1>
            <p className="text-ink-soft mb-4">{currentExam.description || `Prepare for your ${currentExam.category} exam`}</p>
            <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-ink-soft">
              <span className="inline-flex items-center gap-1.5">
                <FileText className="w-4 h-4" />
                {currentExam.totalQuestions > 0 ? `${currentExam.totalQuestions} questions` : 'General'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4" />
                {currentExam.hasTimeLimit ? `${currentExam.duration} minutes` : 'No time limit'}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="w-4 h-4" />
                {currentExam.category}
              </span>
            </div>
          </div>
          {currentExam.isPremium && (
            <span className="shrink-0 inline-flex items-center gap-1 bg-gold/15 text-gold-deep px-3 py-1 rounded-full text-sm font-semibold">
              Premium
            </span>
          )}
        </div>
      </div>

      {/* Mode selection */}
      <div className="mb-6">
        <h2 className="font-display text-xl font-bold text-ink mb-1">Choose how to practice</h2>
        <p className="text-ink-soft">Every mode uses the same exam — pick the pace and feedback you want.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        {getAvailableModes().map((mode) => {
          const locked = isModeLocked(mode.id);
          return (
            <div
              key={mode.id}
              role="button"
              tabIndex={locked ? -1 : 0}
              aria-disabled={locked}
              onKeyDown={(e) => {
                if (!locked && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  handleModeSelect(mode.id);
                }
              }}
              onClick={() => handleModeSelect(mode.id)}
              className={`group bg-white rounded-xl border p-6 cursor-pointer transition-colors ${
                locked ? 'border-line opacity-90' : 'border-line hover:border-primary'
              }`}
            >
              <div className="flex items-start gap-4">
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center shrink-0 text-primary">
                  {mode.icon}
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-ink mb-1.5 flex items-center gap-2 flex-wrap">
                    {mode.name}
                    {locked && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-gold/15 text-gold-deep px-2 py-0.5 text-xs font-semibold">
                        <Lock className="w-3 h-3" /> Premium
                      </span>
                    )}
                  </h3>
                  <p className="text-ink-soft text-sm mb-4">{mode.description}</p>

                  <div className="space-y-1.5">
                    {mode.features.map((feature, index) => (
                      <div key={index} className="flex items-center gap-2 text-sm text-ink-soft">
                        <span className="w-1.5 h-1.5 rounded-full bg-primary/50" aria-hidden="true"></span>
                        {feature}
                      </div>
                    ))}
                  </div>

                  <span
                    className={`mt-5 block w-full text-center py-2.5 rounded-lg font-semibold text-sm transition-colors ${
                      locked
                        ? 'bg-gold/15 text-gold-deep'
                        : 'bg-primary text-white group-hover:bg-primary-dark'
                    }`}
                  >
                    {locked ? 'Unlock with Premium' : `Start ${mode.name}`}
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  const body = (() => {
    if (loading) {
      return (
        <div className="flex justify-center items-center min-h-96">
          <Loader />
        </div>
      );
    }

    if (premiumLocked) {
      return (
        <PremiumExamGate
          examName={exam?.name}
          isStudent={variant === 'student'}
          backHref={variant === 'student' ? '/student/exam' : '/exams'}
        />
      );
    }

    if (deptDenial) {
      // Backend said the student's profile/department doesn't cover this exam.
      const needsProfile = isProfileDenial(deptDenial);
      const message =
        deptDenial === 'PROFILE_INCOMPLETE'
          ? ACCESS_MESSAGES.PROFILE_INCOMPLETE
          : deptDenial === 'DEPARTMENT_REQUIRED'
            ? ACCESS_MESSAGES.DEPARTMENT_REQUIRED
            : ACCESS_MESSAGES.WRONG_DEPARTMENT.exam;
      return (
        <div className="text-center py-16 px-4">
          <div className="max-w-md mx-auto bg-white border border-line rounded-2xl p-8">
            <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Lock className="w-6 h-6" />
            </span>
            <h2 className="font-display text-xl font-bold text-ink mt-4 mb-2">
              {deptDenial === 'WRONG_DEPARTMENT'
                ? "Another department's exam"
                : needsProfile
                  ? 'Complete your profile'
                  : 'Select your department'}
            </h2>
            <p className="text-ink-soft mb-6">{message}</p>
            <div className="flex gap-3 justify-center flex-wrap">
              <Link
                href="/exams"
                className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-semibold"
              >
                Browse exams
              </Link>
              {needsProfile && (
                <Link
                  href="/student/profile?focus=academic"
                  className="inline-block px-6 py-3 border border-line text-ink rounded-lg hover:border-primary hover:text-primary transition-colors font-semibold"
                >
                  {deptDenial === 'DEPARTMENT_REQUIRED' ? 'Choose department' : 'Complete profile'}
                </Link>
              )}
            </div>
          </div>
        </div>
      );
    }

    if (error || !exam) {
      return (
        <div className="text-center py-16 px-4">
          <div className="max-w-md mx-auto">
            <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <FileText className="w-7 h-7 text-primary" />
            </div>
            <h2 className="font-display text-2xl font-bold text-ink mb-2">Exam not found</h2>
            <p className="text-ink-soft mb-6">
              {error || `Exam with ID ${examId} is not available.`}
            </p>
            <div className="flex gap-3 justify-center">
              <Link
                href="/exams"
                className="inline-block px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary-dark transition-colors font-semibold"
              >
                Browse exams
              </Link>
              <Link
                href="/"
                className="inline-block px-6 py-3 border border-line text-ink rounded-lg hover:border-primary hover:text-primary transition-colors font-semibold"
              >
                Back to home
              </Link>
            </div>
          </div>
        </div>
      );
    }

    return renderContent(exam);
  })();

  const withModal = (content: React.ReactNode) => (
    <>
      {content}
      {showPremium && <QuizPremiumModal onClose={() => setShowPremium(false)} isLoggedIn={isLoggedIn} />}
    </>
  );

  if (variant === 'public') {
    // The public runner pages render their own chrome (fixed navbar offsets
    // are baked into PublicTestMode), so mode selection stays bare here too.
    return withModal(<div className="min-h-screen bg-mist">{body}</div>);
  }

  return withModal(<StudentLayout>{body}</StudentLayout>);
};

export default ExamModeSelection;
