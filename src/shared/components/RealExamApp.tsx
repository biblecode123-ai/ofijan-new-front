"use client";

import React, { useEffect, useState, useCallback, useRef } from "react";
import {
  Lock,
  Clock,
  AlertTriangle,
  CheckCircle,
  Shield,
  Eye,
  EyeOff,
  ArrowRight,
  ArrowLeft,
  Loader2,
} from "lucide-react";
import { realExamApi } from "@shared/lib/apiClient";
import MathText from "@shared/components/MathText";
import RichMathContent from "@shared/components/RichMathContent";
import { resolveQuestionMediaUrl } from "@shared/lib/questionContent";
import { QuizChart } from "@shared/components/quiz/QuizChart";
import { QuizTable } from "@shared/components/quiz/QuizTable";
import type { QuizChartSpec, QuizTableSpec } from "@shared/lib/quizChart";
import { useRealExamAntiCheat } from "@shared/hooks/useRealExamAntiCheat";

// ── Types ──────────────────────────────────────────────────────────────
interface ExamQuestion {
  id: number;
  order_number: number;
  question_text: string;
  question_type: string;
  multiple_correct?: boolean;
  points: number;
  question_image?: string | null;
  question_image_url?: string | null;
  images?: { id: number; url?: string; image_url?: string; alt?: string | null; sort_order?: number }[];
  instructions?: string | string[] | null;
  passage?: { id: number; title?: string | null; content?: string | null; instructions?: string[] } | null;
  visualization_type?: string | null;
  visualization_data?: { chart?: QuizChartSpec | null; table?: QuizTableSpec | null } | null;
  matching_data?: { left_items: { id: number; text: string }[]; right_options: { id: number; text: string }[] } | null;
  group?: { id: number; title?: string | null; description?: string | null; passage_content?: string | null } | null;
  options: { id: number; option_text: string; image_url?: string | null }[];
}

interface ExamSectionMedia {
  url?: string | null;
  path?: string | null;
  mime?: string | null;
  name?: string | null;
}

interface ExamSection {
  id?: number;
  question_ids: number[];
  formatted_heading?: string | null;
  title?: string | null;
  instructions?: string | string[] | null;
  shared_material_content?: string | null;
  media_references?: ExamSectionMedia[] | null;
}

interface RealExamResult {
  score?: number | null;
  passed?: boolean | null;
  pass_mark?: number | null;
  result_visibility?: string | null;
}

interface AttemptState {
  attempt_id: number;
  exam_id: number;
  attempt_number: number;
  status: string;
  started_at: string;
  expires_at: string;
  server_time: string;
  remaining_seconds: number;
  total_questions: number;
  answered_count: number;
  question_order: number[];
  violation_score: number;
  violation_threshold: number;
  score: number | null;
  passed: boolean | null;
  settings: ExamSettings;
}

interface ExamSettings {
  fullscreen_required: boolean;
  tab_switch_detection: boolean;
  copy_paste_detection: boolean;
  right_click_detection: boolean;
  multiple_tab_detection: boolean;
  network_disconnect_policy: string;
  result_visibility: string;
  escalation_warn_at: number;
  escalation_lock_at: number;
  watermark_enabled: boolean;
  watermark_text: string;
}

interface RealExamAppProps {
  examId: string;
  examTitle?: string;
}

type AppPhase =
  | "password"       // Student must enter exam password
  | "starting"       // Starting attempt
  | "exam"           // Active exam
  | "locked"         // Escalation locked — needs reauth
  | "submitting"     // Final submission in progress
  | "submitted"      // Post-submission
  | "expired"        // Time ran out
  | "error";         // Something went wrong

// ── Main Component ─────────────────────────────────────────────────────
export default function RealExamApp({ examId, examTitle }: RealExamAppProps) {
  // Phase management
  const [phase, setPhase] = useState<AppPhase>("password");
  const [error, setError] = useState("");
  const [examPassword, setExamPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  // Attempt state (server-authoritative)
  const [attempt, setAttempt] = useState<AttemptState | null>(null);
  const [questions, setQuestions] = useState<ExamQuestion[]>([]);
  const [generalInstructions, setGeneralInstructions] = useState<string | null>(null);
  const [sections, setSections] = useState<ExamSection[]>([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const questionTimeSecondsRef = useRef<Record<number, number>>({});
  const activeQuestionTimerRef = useRef<{ questionId: number; startedAt: number | null } | null>(null);
  const [answers, setAnswers] = useState<Record<number, number | null | string>>({});
  const [matchingAnswers, setMatchingAnswers] = useState<Record<number, Record<number, string>>>({});

  // Timer
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // Violation tracking
  const [violationScore, setViolationScore] = useState(0);
  const [warningMessage, setWarningMessage] = useState("");

  // Reauthorize
  const [reauthPassword, setReauthPassword] = useState("");
  const [reauthLoading, setReauthLoading] = useState(false);

  // Submission result
  const [result, setResult] = useState<RealExamResult | null>(null);

  // Debounce ref for event reporting
  const eventDebounce = useRef<Map<string, NodeJS.Timeout>>(new Map());

  const accumulateQuestionTimer = useCallback((timer: { questionId: number; startedAt: number | null }) => {
    if (timer.startedAt === null) return;
    const elapsed = Math.max(0, Math.floor((Date.now() - timer.startedAt) / 1000));
    if (elapsed > 0) {
      questionTimeSecondsRef.current[timer.questionId] =
        (questionTimeSecondsRef.current[timer.questionId] || 0) + elapsed;
    }
    timer.startedAt = null;
  }, []);

  const getQuestionTimeSeconds = useCallback((questionId: number) => {
    const stored = questionTimeSecondsRef.current[questionId] || 0;
    const active = activeQuestionTimerRef.current;
    if (!active || active.questionId !== questionId || active.startedAt === null) return stored;
    return stored + Math.max(0, Math.floor((Date.now() - active.startedAt) / 1000));
  }, []);

  useEffect(() => {
    const question = questions[currentIndex];
    if (phase !== "exam" || !attempt || !question?.id) {
      activeQuestionTimerRef.current = null;
      return;
    }

    const timer = {
      questionId: Number(question.id),
      startedAt: typeof document !== "undefined" && document.visibilityState === "hidden" ? null : Date.now(),
    };
    activeQuestionTimerRef.current = timer;

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        accumulateQuestionTimer(timer);
      } else if (activeQuestionTimerRef.current === timer && timer.startedAt === null) {
        timer.startedAt = Date.now();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      accumulateQuestionTimer(timer);
      if (activeQuestionTimerRef.current === timer) activeQuestionTimerRef.current = null;
    };
  }, [phase, attempt, currentIndex, questions, accumulateQuestionTimer]);

  // ── Event reporter (debounced to avoid flooding) ──────────────────────
  const reportEvent = useCallback(
    async (eventType: string, metadata?: Record<string, unknown>) => {
      if (!attempt) return;

      // Debounce same event type within 2 seconds
      const key = eventType;
      if (eventDebounce.current.has(key)) return;
      eventDebounce.current.set(key, setTimeout(() => eventDebounce.current.delete(key), 2000));

      try {
        const res = await realExamApi.reportEvent(attempt.attempt_id, eventType, metadata);
        if (res?.violation_score !== undefined) {
          setViolationScore(res.violation_score);
        }
        if (res?.auto_submitted) {
          setPhase("submitted");
          // Refresh attempt to get result
          const snap = await realExamApi.getAttempt(attempt.attempt_id);
          setResult(snap?.data);
        }
      } catch {
        // Event reporting must not break the exam
      }
    },
    [attempt]
  );

  // ── Anti-cheat hook ──────────────────────────────────────────────────
  const { requestFullscreen } = useRealExamAntiCheat({
    attemptId: attempt?.attempt_id ?? 0,
    report: reportEvent,
    enabled: phase === "exam" && !!attempt,
    settings: attempt?.settings ?? {},
  });

  // ── Password verification ────────────────────────────────────────────
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!examPassword.trim()) return;

    setError("");

    try {
      // Verify password first
      await realExamApi.verifyPassword(examId, examPassword);

      // Then start the attempt
      setPhase("starting");
      const startRes = await realExamApi.start(examId, examPassword);
      const data = startRes?.data;

      if (!data?.attempt_id) {
        throw new Error("Failed to start exam session.");
      }

      setAttempt(data as AttemptState);
      setRemainingSeconds(data.remaining_seconds ?? 0);

      // Fetch questions
      const qRes = await realExamApi.getQuestions(data.attempt_id);
      setQuestions(qRes?.data?.questions ?? []);
      setGeneralInstructions(qRes?.data?.general_instructions ?? null);
      setSections(qRes?.data?.sections ?? []);

      setPhase("exam");

      // Enter fullscreen if required
      if (data.settings?.fullscreen_required) {
        setTimeout(() => requestFullscreen(), 500);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Failed to start exam.";
      if (msg.includes("locked") || msg.includes("active session")) {
        // Try to resume existing session
        try {
          const snap = await realExamApi.getAttempt(attempt?.attempt_id ?? 0);
          if (snap?.data) {
            setAttempt(snap.data);
            setRemainingSeconds(snap.data.remaining_seconds ?? 0);
            const qRes = await realExamApi.getQuestions(snap.data.attempt_id);
            setQuestions(qRes?.data?.questions ?? []);
            setGeneralInstructions(qRes?.data?.general_instructions ?? null);
            setSections(qRes?.data?.sections ?? []);
            setPhase(snap.data.status === "locked" ? "locked" : "exam");
            return;
          }
        } catch { /* fall through to error */ }
      }
      setError(msg);
      setPhase("password");
    } finally {
    }
  };

  // ── Heartbeat (sync with server every 30s) ───────────────────────────
  useEffect(() => {
    if (phase !== "exam" || !attempt) return;

    const hb = setInterval(async () => {
      try {
        const res = await realExamApi.heartbeat(attempt.attempt_id);
        if (res?.data) {
          setRemainingSeconds(res.data.remaining_seconds ?? 0);
          if (res.data.status === "expired" || res.data.status === "submitted") {
            setPhase(res.data.status === "expired" ? "expired" : "submitted");
            setResult(res.data);
          }
        }
      } catch {
        // Heartbeat failure must not crash — server timer is authoritative
      }
    }, 30000);

    return () => clearInterval(hb);
  }, [phase, attempt]);

  // ── Answer save ──────────────────────────────────────────────────────
  const handleAnswerSelect = useCallback(
    async (questionId: number, optionId: number | null) => {
      setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
      if (!attempt) return;
      try {
        await realExamApi.saveAnswer(attempt.attempt_id, questionId, optionId, undefined, getQuestionTimeSeconds(questionId));
      } catch {
        // Answer save is progressive — retries happen on next selection
      }
    },
    [attempt, getQuestionTimeSeconds]
  );

  const handleTextAnswer = useCallback(async (questionId: number, answerText: string) => {
    setAnswers((prev) => ({ ...prev, [questionId]: answerText }));
    if (!attempt) return;
    try {
      await realExamApi.saveAnswer(attempt.attempt_id, questionId, null, answerText, getQuestionTimeSeconds(questionId));
    } catch {
      // The next edit retries the progressive save.
    }
  }, [attempt, getQuestionTimeSeconds]);

  const handleMultipleAnswer = useCallback(async (questionId: number, optionId: number, checked: boolean) => {
    const current = answers[questionId];
    let selected: number[] = [];
    if (typeof current === "string") {
      try { const parsed = JSON.parse(current); if (Array.isArray(parsed)) selected = parsed.map(Number); } catch { /* empty selection */ }
    } else if (typeof current === "number") {
      selected = [current];
    }
    const next = checked ? [...new Set([...selected, optionId])] : selected.filter((id) => id !== optionId);
    const serialized = JSON.stringify(next);
    setAnswers((prev) => ({ ...prev, [questionId]: serialized }));
    if (!attempt) return;
    try {
      await realExamApi.saveAnswer(attempt.attempt_id, questionId, null, serialized, getQuestionTimeSeconds(questionId));
    } catch {
      // The next change retries the progressive save.
    }
  }, [answers, attempt, getQuestionTimeSeconds]);

  const handleMatchingAnswer = useCallback(async (questionId: number, leftId: number, rightText: string) => {
    const next = { ...(matchingAnswers[questionId] || {}), [leftId]: rightText };
    setMatchingAnswers((prev) => ({ ...prev, [questionId]: next }));
    const question = questions.find((item) => item.id === questionId);
    const answerMap: Record<string, string> = {};
    (question?.matching_data?.left_items || []).forEach((item) => {
      const value = next[item.id];
      if (value) answerMap[item.text] = value;
    });
    const serialized = JSON.stringify(answerMap);
    setAnswers((prev) => ({ ...prev, [questionId]: serialized }));
    if (!attempt) return;
    try {
      await realExamApi.saveAnswer(attempt.attempt_id, questionId, null, serialized, getQuestionTimeSeconds(questionId));
    } catch {
      // The next selection retries the progressive save.
    }
  }, [attempt, matchingAnswers, questions, getQuestionTimeSeconds]);

  // ── Submission ───────────────────────────────────────────────────────
  const handleSubmit = useCallback(
    async () => {
      if (!attempt) return;
      if (phase === "submitting" || phase === "submitted") return;

      // Flush the latest accumulated question times before final submission.
      const answerTimeSaves = Object.entries(answers)
        .filter(([, value]) => value !== null && value !== undefined && value !== "")
        .map(([rawQuestionId, value]) => {
          const questionId = Number(rawQuestionId);
          const optionId = typeof value === "number" ? value : null;
          const answerText = typeof value === "string" ? value : undefined;
          return realExamApi.saveAnswer(
            attempt.attempt_id,
            questionId,
            optionId,
            answerText,
            getQuestionTimeSeconds(questionId)
          );
        });

      setPhase("submitting");
      if (timerRef.current) clearInterval(timerRef.current);

      try {
        await Promise.allSettled(answerTimeSaves);
        const res = await realExamApi.submit(attempt.attempt_id);
        setResult(res?.data);
        setPhase("submitted");
      } catch {
        setPhase("exam");
      }
    },
    [attempt, phase, answers, getQuestionTimeSeconds]
  );

  // ── Server-authoritative timer ───────────────────────────────────────
  useEffect(() => {
    if (phase !== "exam" || !attempt) return;

    timerRef.current = setInterval(() => {
      setRemainingSeconds((prev) => {
        if (prev <= 1) {
          if (timerRef.current) clearInterval(timerRef.current);
          // Auto-submit on expiry
          handleSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [phase, attempt, handleSubmit]);


  // ── Reauthorize after escalation lock ────────────────────────────────
  const handleReauthorize = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!attempt || !reauthPassword) return;

    setReauthLoading(true);
    try {
      const res = await realExamApi.reauthorize(attempt.attempt_id, reauthPassword);
      if (res?.data?.status === "active") {
        setAttempt((prev) => (prev ? { ...prev, status: "active" } : prev));
        setPhase("exam");
        setReauthPassword("");
        setWarningMessage("");
      } else {
        setError("Incorrect password. Please try again.");
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Reauthorization failed.");
    } finally {
      setReauthLoading(false);
    }
  };

  // ── Format time ──────────────────────────────────────────────────────
  const formatTime = (seconds: number) => {
    const m = Math.floor(Math.max(0, seconds) / 60);
    const s = Math.max(0, seconds) % 60;
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  const currentQuestion = questions[currentIndex];
  const activeSection = currentQuestion ? sections.find((section) => Array.isArray(section.question_ids) && section.question_ids.includes(currentQuestion.id)) : null;
  const totalAnswered = Object.values(answers).filter((v) => v !== null && v !== undefined).length;
  const progress = questions.length > 0 ? ((currentIndex + 1) / questions.length) * 100 : 0;
  const isTimeLow = remainingSeconds < 300 && remainingSeconds > 0;

  // ── RENDER ───────────────────────────────────────────────────────────

  // PASSWORD GATE
  if (phase === "password" || phase === "starting") {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-line max-w-md w-full p-8">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Shield className="w-8 h-8 text-red-600" />
            </div>
            <h1 className="text-2xl font-bold text-ink mb-2">
              {examTitle || "Real Exam"}
            </h1>
            <p className="text-sm text-ink-soft">
              This is a secure exam environment. Enter the exam password to begin.
            </p>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handlePasswordSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-ink mb-1.5">
                Exam Password
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-soft" />
                <input
                  type={showPassword ? "text" : "password"}
                  value={examPassword}
                  onChange={(e) => setExamPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-mist border border-line rounded-xl text-ink placeholder-ink-soft focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary text-sm"
                  placeholder="Enter exam password"
                  autoFocus
                  disabled={phase === "starting"}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-ink-soft hover:text-ink"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={!examPassword.trim() || phase === "starting"}
              className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-dark disabled:opacity-50 disabled:cursor-not-allowed transition-all flex items-center justify-center gap-2"
            >
              {phase === "starting" ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Starting exam...
                </>
              ) : (
                <>
                  Enter Exam
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <h3 className="text-xs font-bold text-amber-800 mb-2 flex items-center gap-1.5">
              <AlertTriangle className="w-3.5 h-3.5" />
              Exam Rules
            </h3>
            <ul className="text-xs text-amber-700 space-y-1">
              <li>• Fullscreen mode is required</li>
              <li>• Tab switching is monitored</li>
              <li>• Copy/paste is restricted</li>
              <li>• Timer cannot be paused</li>
              <li>• Leaving the exam generates a security event</li>
            </ul>
          </div>
        </div>
      </div>
    );
  }

  // ESCALATION LOCKED
  if (phase === "locked") {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-line max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock className="w-8 h-8 text-amber-600" />
          </div>
          <h1 className="text-2xl font-bold text-ink mb-2">Exam Locked</h1>
          <p className="text-sm text-ink-soft mb-6">
            Too many security events were recorded. Re-enter your account password to continue.
            The timer is still running.
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl mb-4 text-sm">
              {error}
            </div>
          )}

          <form onSubmit={handleReauthorize} className="space-y-4">
            <input
              type="password"
              value={reauthPassword}
              onChange={(e) => setReauthPassword(e.target.value)}
              className="w-full px-4 py-3 bg-mist border border-line rounded-xl text-ink text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
              placeholder="Your account password"
              autoFocus
            />
            <button
              type="submit"
              disabled={!reauthPassword || reauthLoading}
              className="w-full py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-dark disabled:opacity-50 transition-all flex items-center justify-center gap-2"
            >
              {reauthLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <Lock className="w-4 h-4" />
                  Unlock Exam
                </>
              )}
            </button>
          </form>
        </div>
      </div>
    );
  }

  // EXPIRED
  if (phase === "expired") {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-line max-w-md w-full p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Clock className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-ink mb-2">Time Expired</h1>
          <p className="text-sm text-ink-soft mb-6">
            Your exam time has ended. Your answers have been submitted automatically.
          </p>
          <button
            onClick={() => window.location.href = `/student/exam/${examId}/results`}
            className="px-6 py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-dark transition-all"
          >
            View Results
          </button>
        </div>
      </div>
    );
  }

  // SUBMITTED
  if (phase === "submitted" || result) {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-line max-w-lg w-full p-8 text-center">
          <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h1 className="text-2xl font-bold text-ink mb-2">Exam Submitted</h1>
          <p className="text-sm text-ink-soft mb-6">
            Your exam has been submitted and graded.
          </p>

          {result?.score !== null && result?.score !== undefined && (
            <div className="bg-mist rounded-xl p-6 mb-6">
              <div className="text-4xl font-bold text-ink mb-2">
                {Math.round(result.score)}%
              </div>
              <div className={`text-lg font-semibold ${result.passed ? "text-green-600" : "text-red-600"}`}>
                {result.passed ? "PASSED" : "FAILED"}
              </div>
              {result.pass_mark !== undefined && (
                <p className="text-xs text-ink-soft mt-1">Pass mark: {result.pass_mark}%</p>
              )}
            </div>
          )}

          <div className="flex gap-3 justify-center">
            {result?.result_visibility === "full_review" && (
              <button
                onClick={() => window.location.href = `/student/exam/${examId}/results`}
                className="px-6 py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-dark transition-all"
              >
                Review Answers
              </button>
            )}
            <button
              onClick={() => window.location.href = "/student/exam"}
              className="px-6 py-3 bg-gray-100 text-gray-700 rounded-xl font-semibold text-sm hover:bg-gray-200 transition-all"
            >
              Back to Exams
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ERROR
  if (phase === "error") {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-lg border border-line max-w-md w-full p-8 text-center">
          <AlertTriangle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-ink mb-2">Error</h1>
          <p className="text-sm text-ink-soft mb-6">{error || "Something went wrong."}</p>
          <button
            onClick={() => window.location.href = "/student/exam"}
            className="px-6 py-3 bg-primary text-white rounded-xl font-semibold text-sm hover:bg-primary-dark transition-all"
          >
            Back to Exams
          </button>
        </div>
      </div>
    );
  }

  // SUBMITTING
  if (phase === "submitting") {
    return (
      <div className="min-h-screen bg-mist flex items-center justify-center p-4">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-primary animate-spin mx-auto mb-4" />
          <h2 className="text-xl font-bold text-ink">Submitting your exam...</h2>
          <p className="text-sm text-ink-soft mt-2">Please do not close this page.</p>
        </div>
      </div>
    );
  }

  // ── ACTIVE EXAM ──────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-mist text-ink">
      {/* Watermark overlay */}
      {attempt?.settings?.watermark_enabled && (
        <div
          className="fixed inset-0 pointer-events-none z-[9999] opacity-[0.04] select-none"
          style={{
            backgroundImage: `repeating-linear-gradient(
              45deg,
              transparent,
              transparent 200px,
              ${attempt.settings.watermark_text ? "rgba(0,0,0,0.3)" : "transparent"} 200px,
              ${attempt.settings.watermark_text ? "rgba(0,0,0,0.3)" : "transparent"} 202px
            )`,
            fontSize: "14px",
            letterSpacing: "0.5em",
          }}
        >
          {attempt.settings.watermark_text || "OFIJAN PROTECTED EXAM"}
        </div>
      )}

      {/* Top bar */}
      <div className="sticky top-0 z-50 bg-white border-b border-line shadow-sm">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-5 h-5 text-red-600" />
            <span className="font-semibold text-sm hidden sm:inline">
              {examTitle || "Real Exam"}
            </span>
            <span className="text-xs text-ink-soft bg-red-50 px-2 py-0.5 rounded-full text-red-700">
              Secure Mode
            </span>
          </div>

          <div className="flex items-center gap-4">
            {/* Violation score */}
            {violationScore > 0 && (
              <div className="text-xs text-amber-700 bg-amber-50 px-2 py-1 rounded-lg flex items-center gap-1">
                <AlertTriangle className="w-3 h-3" />
                {violationScore}/{attempt?.settings?.escalation_lock_at ?? 5}
              </div>
            )}

            {/* Timer */}
            <div
              className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-mono font-bold text-sm ${
                isTimeLow
                  ? "bg-red-100 text-red-700 animate-pulse"
                  : "bg-mist text-ink"
              }`}
            >
              <Clock className="w-4 h-4" />
              {formatTime(remainingSeconds)}
            </div>

            {/* Submit button */}
            <button
              onClick={() => {
                if (window.confirm("Are you sure you want to submit your exam?")) {
                  handleSubmit();
                }
              }}
              className="px-4 py-2 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-all flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              Submit
            </button>
          </div>
        </div>

        {/* Progress bar */}
        <div className="h-1 bg-gray-100">
          <div
            className="h-1 bg-primary transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Warning banner */}
      {warningMessage && (
        <div className="bg-amber-50 border-b border-amber-200 px-4 py-3 text-center text-sm text-amber-800 font-medium">
          {warningMessage}
        </div>
      )}

      {/* Main content */}
      <div className="max-w-5xl mx-auto px-4 py-6">
        {generalInstructions && (
          <section className="mb-5 rounded-xl border border-blue-200 bg-blue-50 p-5" aria-label="Exam instructions">
            <h2 className="font-semibold text-blue-950 mb-2">Exam Instructions</h2>
            <RichMathContent className="text-sm text-blue-900">{generalInstructions}</RichMathContent>
          </section>
        )}
        {currentQuestion && (
          <div className="bg-white rounded-2xl border border-line shadow-sm p-6">
            {activeSection && (
              <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4">
                {activeSection.formatted_heading && <div className="font-semibold text-slate-900 mb-1">{activeSection.formatted_heading}</div>}
                {activeSection.title && <div className="font-semibold text-slate-900 mb-1">{activeSection.title}</div>}
                {activeSection.instructions && <RichMathContent className="text-sm text-slate-700">{String(activeSection.instructions)}</RichMathContent>}
                {activeSection.shared_material_content && (
                  <RichMathContent className="mt-3 border-t border-slate-200 pt-3 text-sm text-slate-800">{String(activeSection.shared_material_content)}</RichMathContent>
                )}
                {activeSection.media_references?.map((media, mediaIndex) => {
                  const mediaUrl = resolveQuestionMediaUrl(media.url || media.path);
                  if (!mediaUrl) return null;
                  const isPdf = media.mime === "application/pdf" || /\.pdf(?:$|\?)/i.test(mediaUrl);
                  return isPdf ? (
                    <a key={media.url || mediaIndex} href={mediaUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex text-sm font-medium text-primary underline">
                      Open shared document: {media.name || "PDF"}
                    </a>
                  ) : (
                    <img key={media.url || mediaIndex} src={mediaUrl} alt={media.name || "Shared exam illustration"} loading="lazy" className="mt-3 max-h-80 max-w-full rounded-lg border border-slate-200 object-contain" />
                  );
                })}
              </section>
            )}
            {currentQuestion.passage && (
              <section className="mb-5 rounded-lg border border-blue-200 bg-blue-50/60 p-4" aria-label="Reading passage">
                {currentQuestion.passage.title && <h3 className="font-semibold text-gray-900 mb-2">{currentQuestion.passage.title}</h3>}
                <RichMathContent className="text-gray-800 leading-relaxed">{String(currentQuestion.passage.content ?? "")}</RichMathContent>
                {currentQuestion.passage.instructions?.map((instruction, index) => (
                  <RichMathContent key={index} className="mt-2 text-sm text-blue-900">{instruction}</RichMathContent>
                ))}
              </section>
            )}
            {currentQuestion.instructions && (
              <section className="mb-5 rounded-lg border border-amber-200 bg-amber-50 p-4" aria-label="Question instructions">
                {Array.isArray(currentQuestion.instructions)
                  ? currentQuestion.instructions.map((instruction, index) => <RichMathContent key={index}>{instruction}</RichMathContent>)
                  : <RichMathContent>{currentQuestion.instructions}</RichMathContent>}
              </section>
            )}
            {(currentQuestion.group?.title || currentQuestion.group?.description) && (
              <section className="mb-5 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
                {currentQuestion.group.title && <h3 className="mb-2 font-semibold text-slate-900">{currentQuestion.group.title}</h3>}
                {currentQuestion.group.description && <RichMathContent>{currentQuestion.group.description}</RichMathContent>}
                {currentQuestion.group.passage_content && <RichMathContent className="mt-3 border-t border-slate-200 pt-3">{currentQuestion.group.passage_content}</RichMathContent>}
              </section>
            )}
            {/* Question header */}
            <div className="flex items-start gap-4 mb-6">
              <div className="w-10 h-10 bg-primary text-white rounded-xl flex items-center justify-center font-bold text-sm shrink-0">
                {currentQuestion.order_number}
              </div>
              <div className="flex-1">
                <h2 className="text-lg font-semibold text-ink leading-relaxed">
                  <RichMathContent>{currentQuestion.question_text}</RichMathContent>
                </h2>
                {(currentQuestion.question_image_url || currentQuestion.question_image) && (
                  <img
                    src={resolveQuestionMediaUrl(currentQuestion.question_image_url || currentQuestion.question_image) || undefined}
                    alt="Question illustration"
                    loading="lazy"
                    className="mt-4 max-w-full h-auto rounded-lg"
                  />
                )}
                {currentQuestion.images?.map((media, index) => {
                  const imageUrl = resolveQuestionMediaUrl(media.url || media.image_url);
                  if (!imageUrl || imageUrl === currentQuestion.question_image) return null;
                  return <img key={media.id || index} src={imageUrl} alt={media.alt || `Question illustration ${index + 1}`} loading="lazy" className="mt-4 max-w-full h-auto rounded-lg" />;
                })}
                <QuizChart chart={currentQuestion.visualization_data?.chart} className="mt-5 rounded-lg border border-gray-200 bg-white p-3" />
                <QuizTable table={currentQuestion.visualization_data?.table} className="mt-5 rounded-lg border border-gray-200 bg-white p-3" />
                <p className="text-xs text-ink-soft mt-1">
                  {currentQuestion.points} point{currentQuestion.points !== 1 ? "s" : ""}
                </p>
              </div>
            </div>

            {/* Answer input is selected by the stored question type. */}
            <div className="space-y-3 ml-14">
              {currentQuestion.question_type === "matching" && currentQuestion.matching_data ? (
                <div className="space-y-3">
                  {currentQuestion.matching_data.left_items.map((item) => (
                    <label key={item.id} className="grid gap-2 rounded-xl border border-line p-4 sm:grid-cols-[minmax(0,1fr)_minmax(12rem,0.8fr)] sm:items-center">
                      <span className="text-sm font-medium text-ink"><MathText>{item.text}</MathText></span>
                      <select
                        value={matchingAnswers[currentQuestion.id]?.[item.id] || ""}
                        onChange={(event) => handleMatchingAnswer(currentQuestion.id, item.id, event.target.value)}
                        className="w-full rounded-lg border border-line bg-white px-3 py-2 text-sm text-ink"
                        aria-label={`Match for ${item.text}`}
                      >
                        <option value="">Choose a match…</option>
                        {currentQuestion.matching_data!.right_options.map((option) => (
                          <option key={option.id} value={option.text}>{option.text}</option>
                        ))}
                      </select>
                    </label>
                  ))}
                </div>
              ) : currentQuestion.question_type === "blank" ? (
                <input
                  type="text"
                  value={typeof answers[currentQuestion.id] === "string" ? answers[currentQuestion.id] as string : ""}
                  onChange={(event) => handleTextAnswer(currentQuestion.id, event.target.value)}
                  className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
                  placeholder="Type your answer"
                />
              ) : currentQuestion.question_type === "essay" ? (
                <textarea
                  value={typeof answers[currentQuestion.id] === "string" ? answers[currentQuestion.id] as string : ""}
                  onChange={(event) => handleTextAnswer(currentQuestion.id, event.target.value)}
                  rows={7}
                  className="w-full rounded-xl border border-line bg-white px-4 py-3 text-sm text-ink"
                  placeholder="Write your answer…"
                />
              ) : currentQuestion.multiple_correct ? (
                currentQuestion.options.map((option) => {
                  let selected: number[] = [];
                  const raw = answers[currentQuestion.id];
                  if (typeof raw === "string") { try { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) selected = parsed.map(Number); } catch { /* empty */ } }
                  else if (typeof raw === "number") selected = [raw];
                  const checked = selected.includes(option.id);
                  return (
                    <label key={option.id} className={`flex items-center gap-3 rounded-xl border-2 p-4 transition-all ${checked ? "border-primary bg-primary/5" : "border-line hover:border-primary/30"}`}>
                      <input type="checkbox" checked={checked} onChange={(event) => handleMultipleAnswer(currentQuestion.id, option.id, event.target.checked)} />
                      <div className="text-sm text-ink"><RichMathContent>{option.option_text}</RichMathContent></div>
                    </label>
                  );
                })
              ) : (
                currentQuestion.options.map((option) => (
                  <label
                    key={option.id}
                    className={`flex items-center p-4 rounded-xl border-2 cursor-pointer transition-all ${
                      answers[currentQuestion.id] === option.id
                        ? "border-primary bg-primary/5"
                        : "border-line hover:border-primary/30"
                    }`}
                  >
                    <input
                      type="radio"
                      name={`q-${currentQuestion.id}`}
                      checked={answers[currentQuestion.id] === option.id}
                      onChange={() => handleAnswerSelect(currentQuestion.id, option.id)}
                      className="sr-only"
                    />
                    <div className={`w-5 h-5 rounded-full border-2 mr-3 flex items-center justify-center shrink-0 ${answers[currentQuestion.id] === option.id ? "border-primary bg-primary" : "border-gray-300"}`}>
                      {answers[currentQuestion.id] === option.id && <div className="w-2 h-2 bg-white rounded-full" />}
                    </div>
                    <div className="text-sm text-ink"><RichMathContent>{option.option_text}</RichMathContent></div>
                  </label>
                ))
              )}
            </div>
          </div>
        )}

        {/* Navigation */}
        <div className="flex items-center justify-between mt-6">
          <button
            onClick={() => setCurrentIndex((prev) => Math.max(0, prev - 1))}
            disabled={currentIndex === 0}
            className="px-4 py-2.5 bg-white border border-line rounded-xl text-sm font-medium text-ink disabled:opacity-40 disabled:cursor-not-allowed hover:border-primary/40 transition-all flex items-center gap-1.5"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </button>

          {/* Question navigator */}
          <div className="flex items-center gap-1.5 flex-wrap justify-center max-w-md">
            {questions.map((q, i) => (
              <button
                key={q.id}
                onClick={() => setCurrentIndex(i)}
                className={`w-8 h-8 rounded-lg text-xs font-medium transition-colors ${
                  i === currentIndex
                    ? "bg-primary text-white"
                    : answers[q.id] != null
                    ? "bg-green-100 text-green-700"
                    : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                }`}
              >
                {q.order_number}
              </button>
            ))}
          </div>

          {currentIndex < questions.length - 1 ? (
            <button
              onClick={() => setCurrentIndex((prev) => prev + 1)}
              className="px-4 py-2.5 bg-primary text-white rounded-xl text-sm font-semibold hover:bg-primary-dark transition-all flex items-center gap-1.5"
            >
              Next
              <ArrowRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={() => {
                if (window.confirm("Submit your exam?")) handleSubmit();
              }}
              className="px-4 py-2.5 bg-green-600 text-white rounded-xl text-sm font-semibold hover:bg-green-700 transition-all flex items-center gap-1.5"
            >
              <CheckCircle className="w-4 h-4" />
              Submit Exam
            </button>
          )}
        </div>

        {/* Answer summary */}
        <div className="mt-6 bg-white rounded-xl border border-line p-4 text-center">
          <p className="text-xs text-ink-soft">
            Answered: <span className="font-semibold text-ink">{totalAnswered}</span> of{" "}
            <span className="font-semibold text-ink">{questions.length}</span> questions
          </p>
        </div>
      </div>
    </div>
  );
}
