"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  Clock, Loader2, AlertTriangle, WifiOff, Send, CheckCircle2, Lock,
  ChevronLeft, ChevronRight, X,
} from "lucide-react";
import { useAuth } from "@shared/contexts/AuthContext";
import MathText from "@shared/components/MathText";
import {
  useQuizEngine, formatTimer, type WarningLevel,
} from "@shared/hooks/useQuizEngine";
import { useDialogA11y } from "@shared/components/ui/useDialogA11y";

/**
 * Radio-group keyboard model for the answer options: arrow keys move to the
 * previous/next option and select it, Home/End jump to the first/last.
 */
function handleOptionKeyDown(
  event: React.KeyboardEvent<HTMLButtonElement>,
  onSelect: (index: number) => void,
) {
  const group = event.currentTarget.closest('[role="radiogroup"]');
  if (!group) return;
  const radios = Array.from(group.querySelectorAll<HTMLButtonElement>('[role="radio"]'));
  const index = radios.indexOf(event.currentTarget);
  if (index < 0) return;
  const last = radios.length - 1;
  let next: number | null = null;
  if (event.key === "ArrowDown" || event.key === "ArrowRight") next = index === last ? 0 : index + 1;
  else if (event.key === "ArrowUp" || event.key === "ArrowLeft") next = index === 0 ? last : index - 1;
  else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = last;
  if (next === null) return;
  event.preventDefault();
  radios[next]?.focus();
  onSelect(next);
}

/** Time-up overlay: modal, not dismissible (the attempt is being submitted). */
function ExpiredDialog({ submitError }: { submitError: string | null }) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, () => {}, { closeOnEscape: false });
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4">
      <div
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="attempt-expired-title"
        aria-describedby="attempt-expired-desc"
        tabIndex={-1}
        className="bg-white rounded-3xl p-8 text-center max-w-sm w-full shadow-2xl focus:outline-none"
      >
        <div className="w-14 h-14 mx-auto mb-4 rounded-full bg-red-50 border border-red-200 flex items-center justify-center">
          <Clock className="w-7 h-7 text-red-500" aria-hidden="true" />
        </div>
        <h2 id="attempt-expired-title" className="text-xl font-extrabold text-gray-900 mb-2">Time has expired</h2>
        <p id="attempt-expired-desc" className="text-sm text-gray-500 mb-6">Submitting your quiz…</p>
        {submitError && (
          <p role="alert" className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2 mb-4">{submitError}</p>
        )}
        <div className="flex items-center justify-center gap-2 text-primary" role="status">
          <Loader2 className="w-5 h-5 animate-spin" aria-hidden="true" /> Submitting
        </div>
      </div>
    </div>
  );
}

function SubmitConfirmDialog({
  answeredCount, totalQuestions, submitting, onCancel, onConfirm,
}: {
  answeredCount: number;
  totalQuestions: number;
  submitting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const dialogRef = useDialogA11y<HTMLDivElement>(true, onCancel);
  return (
    <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center px-4">
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby="attempt-submit-title"
        aria-describedby="attempt-submit-desc"
        tabIndex={-1}
        className="bg-white rounded-3xl p-6 md:p-8 max-w-sm w-full shadow-2xl focus:outline-none"
      >
        <div className="flex items-start justify-between mb-4">
          <h2 id="attempt-submit-title" className="text-xl font-extrabold text-gray-900">Submit Quiz?</h2>
          <button
            type="button"
            onClick={onCancel}
            className="p-1.5 rounded-lg text-gray-500 hover:text-gray-700 hover:bg-gray-100 transition-colors"
            aria-label="Cancel submission"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        <div className="space-y-2 mb-6">
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Answered</span>
            <span className="font-bold text-gray-900 tabular-nums">{answeredCount} / {totalQuestions}</span>
          </div>
          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-500">Unanswered</span>
            <span className="font-bold text-gray-900 tabular-nums">{Math.max(0, totalQuestions - answeredCount)}</span>
          </div>
          <div className="h-2 bg-gray-100 rounded-full overflow-hidden mt-3" aria-hidden="true">
            <div
              className="h-full bg-gradient-to-r from-primary to-primary-dark rounded-full transition-all duration-300"
              style={{ width: totalQuestions > 0 ? `${(answeredCount / totalQuestions) * 100}%` : "0%" }}
            />
          </div>
        </div>

        <p id="attempt-submit-desc" className="text-xs text-gray-500 mb-6">
          Once submitted, you cannot change your answers.
        </p>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 py-3 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-xl hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={submitting}
            className="flex-1 py-3 bg-gradient-to-r from-primary to-primary-dark text-white text-sm font-bold rounded-xl hover:shadow-lg hover:shadow-primary/25 transition-all flex items-center justify-center gap-2 disabled:opacity-60"
          >
            {submitting ? (
              <><Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" /> Submitting…</>
            ) : (
              <><Send className="w-4 h-4" aria-hidden="true" /> Submit</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

/**
 * In-quiz player (personal attempt timer).
 *
 * - The attempt timer is driven by the server's `remaining_seconds` anchored
 *   to monotonic performance.now(); refreshing the page re-fetches the attempt
 *   and re-anchors — the timer NEVER restarts.
 * - Warning states: >5min normal, ≤5min yellow, ≤1min red pulsing.
 * - Answers auto-save in the background and are mirrored to localStorage.
 * - At 00:00 all inputs lock and the attempt auto-submits, then redirects to
 *   the result page.
 * - Question navigator: answered (emerald ✓) / current (primary ring) /
 *   unanswered (outline) chips that scroll to a question; Prev/Next buttons
 *   move between questions; Submit opens a confirmation modal with counts.
 */
export default function AttemptPlayerPage() {
  const params = useParams<{ attemptId: string }>();
  const attemptId = params?.attemptId ?? null;
  const router = useRouter();
  const { isLoggedIn, isLoading } = useAuth();

  const {
    attempt, questions: engineQuestions, status, error, answers, remainingSeconds, warningLevel,
    offline, submitting, submitError, expiredOverlay,
    selectAnswer, submit, retry, focusQuestion,
  } = useQuizEngine(attemptId, {
    onSubmitted: id => router.push(`/attempts/${id}/result`),
  });

  // LOOP 4 additions — pure UI state layered on the hook's data.
  const [currentIndex, setCurrentIndex] = useState(0);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);

  // Warn before closing/refreshing mid-quiz (the attempt itself survives on
  // the server and resumes — this only prevents accidental data loss).
  useEffect(() => {
    if (status !== "in_progress") return;
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "Your quiz is still in progress. Are you sure you want to leave?";
      return e.returnValue;
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [status]);

  // If the student isn't authenticated the API will 401 — bounce to login.
  useEffect(() => {
    if (!isLoading && !isLoggedIn && attemptId) {
      router.replace(`/login?redirect=${encodeURIComponent(`/attempts/${attemptId}`)}`);
    }
  }, [isLoading, isLoggedIn, attemptId, router]);

  // The hook normalizes the backend payload once; keep the sorted view memoized.
  const questions = useMemo(
    () => [...engineQuestions].sort((a, b) => a.position - b.position),
    [engineQuestions],
  );
  const totalQuestions = questions.length;
  const answeredCount = questions.filter(q => answers[q.question_id] !== undefined).length;
  // Clamp so a stale index (e.g. after refresh) never overflows the list.
  const safeIndex = Math.min(currentIndex, Math.max(0, totalQuestions - 1));

  // Per-question timing: tell the engine which question is on screen so it can
  // accumulate seconds per question for the results page's avg-time metric.
  const activeQuestionId = questions[safeIndex]?.question_id ?? null;
  useEffect(() => {
    focusQuestion(activeQuestionId);
    // Re-run only when the visible question actually changes.
  }, [activeQuestionId, focusQuestion]);

  const scrollToQuestion = useCallback((index: number) => {
    const question = questions[index];
    if (!question) return;
    setCurrentIndex(index);
    document
      .getElementById(`question-${question.question_id}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [questions]);

  const goPrev = useCallback(() => {
    if (safeIndex > 0) scrollToQuestion(safeIndex - 1);
  }, [safeIndex, scrollToQuestion]);

  const goNext = useCallback(() => {
    if (safeIndex < totalQuestions - 1) scrollToQuestion(safeIndex + 1);
  }, [safeIndex, totalQuestions, scrollToQuestion]);

  if (status === "loading") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="w-8 h-8 animate-spin text-primary mx-auto mb-3" />
          <p className="text-gray-500 text-sm">Loading your quiz attempt…</p>
        </div>
      </div>
    );
  }

  if (status === "error") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <AlertTriangle className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Couldn&apos;t load the attempt</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={retry}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (status === "conflict") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-red-100 shadow-sm text-center max-w-md">
          <Lock className="w-10 h-10 text-red-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Quiz open in another tab</h1>
          <p className="text-sm text-gray-500 mb-5">{error}</p>
          <button
            onClick={() => router.push("/quizzes")}
            className="px-5 py-2.5 bg-gray-900 text-white text-sm font-bold rounded-xl hover:bg-gray-800 transition-all"
          >
            Back to quizzes
          </button>
        </div>
      </div>
    );
  }

  if (status === "submitted") {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
        <div className="bg-white rounded-2xl p-8 border border-gray-100 shadow-sm text-center max-w-md">
          <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-3" />
          <h1 className="font-bold text-gray-900 text-lg mb-2">Quiz submitted!</h1>
          <p className="text-sm text-gray-500 mb-5">Redirecting you to your results…</p>
          <button
            onClick={() => attemptId && router.push(`/attempts/${attemptId}/result`)}
            className="px-5 py-2.5 bg-primary text-white text-sm font-bold rounded-xl hover:bg-primary-dark transition-all"
          >
            View results
          </button>
        </div>
      </div>
    );
  }

  if (!attempt) return null;

  const timerTone = (level: WarningLevel) =>
    level === "critical"
      ? "bg-red-600 text-white animate-pulse shadow-lg shadow-red-300"
      : level === "warning"
        ? "bg-amber-400 text-amber-950"
        : "bg-gray-900 text-white";

  const canSubmit = status === "in_progress" && !expiredOverlay && !submitting;

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      {/* Expiry overlay — locks everything and auto-submits */}
      {expiredOverlay && <ExpiredDialog submitError={submitError} />}

      {/* Submit confirmation modal */}
      {showSubmitConfirm && !expiredOverlay && (
        <SubmitConfirmDialog
          answeredCount={answeredCount}
          totalQuestions={totalQuestions}
          submitting={submitting}
          onCancel={() => setShowSubmitConfirm(false)}
          onConfirm={() => {
            setShowSubmitConfirm(false);
            void submit();
          }}
        />
      )}

      <div className="max-w-3xl mx-auto px-4 py-6">
        {/* Header + attempt timer */}
        <div className="sticky top-0 z-40 -mx-4 px-4 py-3 bg-gray-50/95 backdrop-blur border-b border-gray-200/80 mb-5">
          <div className="flex items-center justify-between gap-4">
            <div className="min-w-0">
              <h1 className="font-extrabold text-gray-900 truncate">{attempt.quiz_title || "Quiz"}</h1>
              <p className="text-xs text-gray-400 mt-0.5">
                {totalQuestions} questions · Server-tracked timer
              </p>
            </div>
            <div className={`flex-shrink-0 rounded-2xl px-4 py-2.5 text-center ${timerTone(warningLevel)}`}>
              <div className="text-[9px] uppercase tracking-widest font-bold opacity-80">Time Remaining</div>
              <div className="text-xl md:text-2xl font-black tabular-nums leading-none mt-0.5">
                {remainingSeconds === null ? "--:--" : formatTimer(remainingSeconds)}
              </div>
            </div>
          </div>

          {/* Question navigator grid */}
          {totalQuestions > 0 && (
            <div className="mt-3">
              <div className="flex items-center justify-between text-[11px] font-semibold text-gray-500 mb-1.5">
                <span>
                  Answered <span className="text-gray-900 tabular-nums">{answeredCount}</span> / {totalQuestions}
                </span>
                <span className="hidden sm:flex items-center gap-3">
                  <span className="flex items-center gap-1"><CheckCircle2 className="w-3 h-3 text-emerald-500" /> Answered</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-primary" /> Current</span>
                  <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full border border-gray-300" /> Unanswered</span>
                </span>
              </div>
              <div className="flex gap-1.5 overflow-x-auto pb-1.5 -mx-1 px-1 scrollbar-thin">
                {questions.map((q, index) => {
                  const isAnswered = answers[q.question_id] !== undefined;
                  const isCurrent = index === safeIndex;
                  return (
                    <button
                      key={q.question_id}
                      type="button"
                      onClick={() => scrollToQuestion(index)}
                      aria-label={`Go to question ${index + 1}${isAnswered ? " (answered)" : ""}`}
                      aria-current={isCurrent ? "true" : undefined}
                      className={`flex-shrink-0 w-9 h-9 rounded-xl text-xs font-bold transition-all duration-150 flex items-center justify-center relative ${
                        isCurrent
                          ? "bg-primary text-white ring-2 ring-primary/30 shadow-md shadow-primary/20 scale-105"
                          : isAnswered
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-white text-gray-500 border border-gray-200 hover:border-primary/40 hover:text-primary"
                      }`}
                    >
                      {index + 1}
                      {isAnswered && !isCurrent && (
                        <span className="absolute -top-1 -right-1 w-3 h-3 bg-emerald-500 rounded-full border-2 border-white flex items-center justify-center">
                          <CheckCircle2 className="w-2 h-2 text-white" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {offline && (
            <div role="status" className="mt-3 flex items-center gap-2 text-xs font-semibold text-amber-800 bg-amber-100 border border-amber-200 rounded-xl px-3 py-2">
              <WifiOff className="w-3.5 h-3.5 flex-shrink-0" />
              Working offline. Answers saved locally and will sync when you reconnect — your timer keeps running on server time.
            </div>
          )}
          {submitError && !expiredOverlay && (
            <div role="alert" className="mt-3 flex items-center gap-2 text-xs font-semibold text-red-700 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
              <AlertTriangle className="w-3.5 h-3.5 flex-shrink-0" /> {submitError}
            </div>
          )}
        </div>

        {/* Questions */}
        <div className="space-y-5">
          {questions.map((q, index) => {
            const selected = answers[q.question_id];
            const answered = selected !== undefined;
            const isCurrent = index === safeIndex;
            return (
              <div
                key={q.question_id}
                id={`question-${q.question_id}`}
                className={`bg-white rounded-2xl p-5 border shadow-sm transition-all scroll-mt-40 ${
                  isCurrent
                    ? "border-primary/50 ring-2 ring-primary/10"
                    : "border-gray-100"
                }`}
              >
                <div className="flex items-start gap-3 mb-4">
                  <span className={`flex-shrink-0 w-7 h-7 rounded-lg text-xs font-bold flex items-center justify-center ${isCurrent ? "bg-primary text-white" : "bg-primary/10 text-primary"}`}>
                    {index + 1}
                  </span>
                  <p id={`question-text-${q.question_id}`} className="text-sm font-semibold text-gray-900 leading-relaxed">
                    <span className="sr-only">Question {index + 1}: </span>
                    <MathText>{q.question_text}</MathText>
                  </p>
                </div>

                <div className="space-y-2" role="radiogroup" aria-labelledby={`question-text-${q.question_id}`}>
                  {q.options.map((opt, optIndex) => {
                    const active = selected === opt.option_id;
                    // Roving tab stop: the chosen option, or the first one
                    // when nothing is chosen yet.
                    const tabStop = answered ? active : optIndex === 0;
                    return (
                      <button
                        key={opt.option_id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        tabIndex={tabStop ? 0 : -1}
                        disabled={expiredOverlay || submitting}
                        onClick={() => selectAnswer(q.question_id, opt.option_id)}
                        onKeyDown={(e) =>
                          handleOptionKeyDown(e, (i) => {
                            const target = q.options[i];
                            if (target) selectAnswer(q.question_id, target.option_id);
                          })
                        }
                        className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-all flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-1 ${
                          active
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-gray-200 bg-white text-gray-700 hover:border-primary/40 hover:bg-gray-50"
                        } disabled:opacity-60 disabled:cursor-not-allowed`}
                      >
                        <span aria-hidden="true" className={`flex-shrink-0 w-4 h-4 rounded-full border-2 flex items-center justify-center ${active ? "border-primary" : "border-gray-300"}`}>
                          {active && <span className="w-2 h-2 rounded-full bg-primary" />}
                        </span>
                        <span><MathText>{opt.option_text}</MathText></span>
                      </button>
                    );
                  })}
                </div>

                <p className={`text-[11px] mt-3 font-medium ${answered ? "text-emerald-600" : "text-gray-400"}`}>
                  {answered ? "✓ Answer saved" : "Not answered yet"}
                </p>
              </div>
            );
          })}
        </div>

        {/* Prev / Next navigation */}
        {totalQuestions > 1 && (
          <div className="mt-6 flex items-center justify-between gap-3">
            <button
              onClick={goPrev}
              disabled={safeIndex === 0}
              className="inline-flex items-center gap-1.5 px-5 py-3 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-2xl hover:border-primary/40 hover:text-primary transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <ChevronLeft className="w-4 h-4" /> Previous
            </button>
            <span className="text-xs font-semibold text-gray-400 tabular-nums">
              Question {safeIndex + 1} of {totalQuestions}
            </span>
            <button
              onClick={goNext}
              disabled={safeIndex === totalQuestions - 1}
              className="inline-flex items-center gap-1.5 px-5 py-3 bg-white border border-gray-200 text-gray-700 text-sm font-bold rounded-2xl hover:border-primary/40 hover:text-primary transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Submit */}
        <div className="mt-8">
          <button
            onClick={() => setShowSubmitConfirm(true)}
            disabled={!canSubmit}
            className="w-full py-4 bg-gradient-to-r from-primary to-primary-dark text-white font-bold rounded-2xl hover:shadow-lg hover:shadow-primary/25 hover:scale-[1.005] transition-all flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed"
          >
            {submitting ? (
              <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</>
            ) : (
              <><Send className="w-5 h-5" /> Submit Quiz</>
            )}
          </button>
          <p className="text-[11px] text-gray-400 text-center mt-3">
            Your quiz will auto-submit when the timer reaches 00:00.
          </p>
        </div>
      </div>
    </main>
  );
}
