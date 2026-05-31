"use client";

import { useState } from 'react';
import { AlertCircle, ThumbsDown, X, Send } from 'lucide-react';
import { studentAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';

const FEEDBACK_TYPES = [
  { value: 'wrong_answer', label: 'Wrong answer', icon: '❌' },
  { value: 'unclear', label: 'Unclear wording', icon: '❓' },
  { value: 'typo', label: 'Typo/mistake', icon: '✏️' },
  { value: 'difficult', label: 'Too difficult', icon: '📚' },
  { value: 'easy', label: 'Too easy', icon: '✅' },
  { value: 'other', label: 'Other', icon: '💬' },
] as const;

interface QuestionFeedbackButtonProps {
  questionId: number;
  examAttemptId?: number;
}

export default function QuestionFeedbackButton({ questionId, examAttemptId }: QuestionFeedbackButtonProps) {
  const { isLoggedIn } = useAuth();
  const [open, setOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<string | null>(null);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Don't render the button if user is not logged in
  if (!isLoggedIn) {
    return null;
  }

  const handleSubmit = async () => {
    if (!selectedType) return;
    setSubmitting(true);
    try {
      await studentAPI.submitQuestionFeedback({
        question_id: questionId,
        exam_attempt_id: examAttemptId,
        feedback_type: selectedType,
        comment: comment || undefined,
      });
      setSubmitted(true);
      setTimeout(() => { setOpen(false); setSubmitted(false); setSelectedType(null); setComment(''); }, 1500);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-xs text-gray-400 hover:text-[#594fb6] flex items-center gap-1 transition-colors"
        title="Report an issue with this question"
      >
        <AlertCircle className="w-3.5 h-3.5" />
        <span>Feedback</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/40 backdrop-blur-sm p-4">
          <div className="relative max-w-sm w-full bg-white rounded-2xl shadow-2xl p-6" onClick={(e) => e.stopPropagation()}>
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600">
              <X className="w-4 h-4" />
            </button>

            {submitted ? (
              <div className="text-center py-4">
                <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <ThumbsDown className="w-6 h-6 text-green-600 rotate-180" />
                </div>
                <p className="text-sm font-medium text-gray-900">Thanks for your feedback!</p>
                <p className="text-xs text-gray-500 mt-1">We'll review this question.</p>
              </div>
            ) : (
              <>
                <h3 className="text-base font-bold text-gray-900 mb-1">Report an Issue</h3>
                <p className="text-xs text-gray-500 mb-4">What's wrong with this question?</p>

                <div className="grid grid-cols-2 gap-2 mb-4">
                  {FEEDBACK_TYPES.map((ft) => (
                    <button
                      key={ft.value}
                      type="button"
                      onClick={() => setSelectedType(ft.value)}
                      className={`flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                        selectedType === ft.value
                          ? 'bg-[#594fb6] text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <span>{ft.icon}</span>
                      {ft.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Additional details (optional)..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl resize-none text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                  rows={3}
                />

                <button
                  onClick={handleSubmit}
                  disabled={!selectedType || submitting}
                  className="mt-3 w-full py-2.5 bg-[#594fb6] text-white rounded-xl font-medium text-sm hover:bg-[#4a409d] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send className="w-3.5 h-3.5" />
                      Submit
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
