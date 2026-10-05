"use client";

import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Edit3,
  HelpCircle,
  Send,
  ThumbsDown,
  ThumbsUp,
  X,
  XCircle,
} from 'lucide-react';
import { studentAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';

/** ApiError-ish shape attached by fetchAPI (status + server message). */
type ApiErrorLike = Error & { status?: number; message: string };

/**
 * The feedback form for a single question.
 *
 * This is the ONE place the question-feedback design lives — the exam runner
 * and the study page both render it (via QuestionFeedbackButton), so their
 * forms can never drift apart again.
 */

const FEEDBACK_TYPES = [
  { value: 'wrong_answer', label: 'Wrong Answer', icon: XCircle },
  { value: 'unclear', label: 'Unclear', icon: HelpCircle },
  { value: 'typo', label: 'Typo/Error', icon: AlertTriangle },
  { value: 'difficult', label: 'Too Difficult', icon: ThumbsDown },
  { value: 'easy', label: 'Too Easy', icon: ThumbsUp },
  { value: 'other', label: 'Other', icon: Edit3 },
] as const;

const MAX_COMMENT = 1000;
const AUTO_CLOSE_MS = 1500;

interface QuestionFeedbackModalProps {
  questionId: number;
  examAttemptId?: number;
  onClose: () => void;
  /**
   * When provided, a signed-out visitor pressing submit is handed here (the
   * caller usually opens a login prompt). Without it the modal is only
   * reachable by signed-in students.
   */
  onRequireLogin?: () => void;
}

export default function QuestionFeedbackModal({
  questionId,
  examAttemptId,
  onClose,
  onRequireLogin,
}: QuestionFeedbackModalProps) {
  const { isLoggedIn } = useAuth();
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Escape closes the form, matching the rest of the app's modals.
  useEffect(() => {
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [onClose]);

  const handleSubmit = async () => {
    if (!selectedType || submitting) return;

    if (!isLoggedIn) {
      if (onRequireLogin) onRequireLogin();
      return;
    }

    setSubmitting(true);
    setError(null);
    try {
      await studentAPI.submitQuestionFeedback({
        question_id: questionId,
        exam_attempt_id: examAttemptId,
        feedback_type: selectedType,
        comment: comment.trim() || undefined,
      });
      setSubmitted(true);
      setTimeout(onClose, AUTO_CLOSE_MS);
    } catch (caught) {
      const apiError = caught as ApiErrorLike;
      // A dead/expired session is recoverable — hand the user to login.
      if (apiError?.status === 401 && onRequireLogin) {
        onRequireLogin();
        return;
      }
      // Otherwise surface the server's own reason (e.g. a 403 for an
      // account without the student role) instead of failing silently.
      setError(
        apiError?.message?.trim() ||
          'Could not send your feedback. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-gray-200 bg-white p-6 shadow-2xl">
        {submitted ? (
          <div className="py-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-green-100">
              <Check className="h-7 w-7 text-green-600" />
            </div>
            <h3 className="mb-1 text-base font-bold text-gray-900">Feedback submitted</h3>
            <p className="text-sm text-gray-500">Thank you for helping us improve.</p>
          </div>
        ) : (
          <>
            <div className="mb-4 flex items-start justify-between gap-4">
              <div>
                <h3 className="text-base font-bold text-gray-900">Feedback on this Question</h3>
                <p className="mt-1 text-xs text-gray-500">
                  Let us know what you think about this question. Your feedback helps improve the learning experience.
                </p>
              </div>
              <button
                onClick={onClose}
                aria-label="Close feedback form"
                className="-mr-1 -mt-1 rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mb-4">
              <span className="mb-2 block text-sm font-medium text-gray-700">Feedback Type</span>
              <div className="grid grid-cols-2 gap-2">
                {FEEDBACK_TYPES.map(({ value, label, icon: Icon }) => {
                  const isActive = selectedType === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={isActive}
                      onClick={() => setSelectedType(isActive ? null : value)}
                      className={`flex items-center gap-2 rounded-lg border-2 px-3 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'border-primary bg-primary/10 text-primary'
                          : 'border-gray-200 text-gray-600 hover:border-gray-300'
                      }`}
                    >
                      <Icon className="h-4 w-4 flex-shrink-0" />
                      <span className="flex-1 text-left">{label}</span>
                      {isActive && <Check className="h-3.5 w-3.5 flex-shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="mb-4">
              <label
                htmlFor={`feedback-comment-${questionId}`}
                className="mb-2 block text-sm font-medium text-gray-700"
              >
                Comment (optional)
              </label>
              <textarea
                id={`feedback-comment-${questionId}`}
                value={comment}
                onChange={(event) => setComment(event.target.value.slice(0, MAX_COMMENT))}
                placeholder="Tell us more about your feedback..."
                rows={3}
                maxLength={MAX_COMMENT}
                className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
              <p className="mt-1 text-right text-xs text-gray-400">
                {comment.length}/{MAX_COMMENT}
              </p>
            </div>

            {error && <p className="mb-3 text-xs text-red-600">{error}</p>}

            <button
              onClick={handleSubmit}
              disabled={!selectedType || submitting}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-primary py-2.5 text-sm font-medium text-white transition-colors hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-40"
            >
              {submitting ? (
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <Send className="h-4 w-4" />
                  Submit Feedback
                </>
              )}
            </button>
          </>
        )}
      </div>
    </div>
  );
}
