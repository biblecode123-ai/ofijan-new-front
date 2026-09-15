"use client";

import { memo, useState } from 'react';
import {
  Flag,
  X,
  Send,
  Check,
  XCircle,
  HelpCircle,
  AlertTriangle,
  ThumbsDown,
  ThumbsUp,
  Edit3,
} from 'lucide-react';
import { studentAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';

const FEEDBACK_TYPES = [
  { value: 'wrong_answer', label: 'Wrong Answer', icon: XCircle },
  { value: 'unclear', label: 'Unclear', icon: HelpCircle },
  { value: 'typo', label: 'Typo/Error', icon: AlertTriangle },
  { value: 'difficult', label: 'Too Difficult', icon: ThumbsDown },
  { value: 'easy', label: 'Too Easy', icon: ThumbsUp },
  { value: 'other', label: 'Other', icon: Edit3 },
] as const;

const MAX_COMMENT = 1000;

interface QuestionFeedbackButtonProps {
  questionId: number;
  examAttemptId?: number;
}

function QuestionFeedbackButton({ questionId, examAttemptId }: QuestionFeedbackButtonProps) {
  const { isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (!isLoggedIn) return null;

  // Always start clean, so a previous submission's type/comment can never be
  // sent by accident when the form is reopened for another question.
  const openModal = () => {
    setSelectedType(null);
    setComment('');
    setSubmitted(false);
    setOpen(true);
  };

  const closeModal = () => setOpen(false);

  const handleSubmit = async () => {
    if (!selectedType || submitting) return;
    setSubmitting(true);
    try {
      await studentAPI.submitQuestionFeedback({
        question_id: questionId,
        exam_attempt_id: examAttemptId,
        feedback_type: selectedType,
        comment: comment.trim() || undefined,
      });
      setSubmitted(true);
      setTimeout(closeModal, 1500);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Visible trigger — a low-profile chip that still reads as clickable. */}
      <button
        type="button"
        onClick={openModal}
        title="Report an issue with this question"
        className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-1.5 text-xs font-medium text-gray-600 transition-colors hover:border-primary/40 hover:text-primary"
      >
        <Flag className="h-3.5 w-3.5" />
        <span>Report</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={closeModal} />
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
                    onClick={closeModal}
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
                    onChange={(e) => setComment(e.target.value.slice(0, MAX_COMMENT))}
                    placeholder="Tell us more about your feedback..."
                    rows={3}
                    maxLength={MAX_COMMENT}
                    className="w-full resize-none rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-800 focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                  />
                  <p className="mt-1 text-right text-xs text-gray-400">
                    {comment.length}/{MAX_COMMENT}
                  </p>
                </div>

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
      )}
    </>
  );
}

// Memoized: one instance per question inside exam modes that re-render every
// timer tick — memo prevents the feedback control from re-rendering each second.
export default memo(QuestionFeedbackButton);
