"use client";

import { memo, useState } from 'react';
import { Flag, X, Send, Check } from 'lucide-react';
import { studentAPI } from '@shared/lib/apiClient';
import { useAuth } from '@shared/contexts/AuthContext';

const FEEDBACK_TYPES = [
  { value: 'wrong_answer', label: 'Wrong answer' },
  { value: 'unclear', label: 'Unclear' },
  { value: 'typo', label: 'Typo/Error' },
  { value: 'difficult', label: 'Too difficult' },
  { value: 'easy', label: 'Too easy' },
  { value: 'other', label: 'Other' },
] as const;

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
        className="text-xs text-gray-400 hover:text-gray-600 flex items-center gap-1 transition-colors"
        title="Report an issue with this question"
      >
        <Flag className="w-3.5 h-3.5" />
        <span>Report</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-[100] flex items-end sm:items-center justify-center bg-black/70 p-0 sm:p-4" onClick={() => setOpen(false)}>
          <div
            className="relative w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-2xl border border-gray-200 p-5 sm:p-6 animate-in slide-in-from-bottom duration-200"
            onClick={(e) => e.stopPropagation()}
          >
            <button onClick={() => setOpen(false)} className="absolute top-3 right-3 text-gray-400 hover:text-gray-600 p-1">
              <X className="w-4 h-4" />
            </button>

            {submitted ? (
              <div className="text-center py-6">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                  <Check className="w-5 h-5 text-green-600" />
                </div>
                <p className="text-sm font-semibold text-gray-900">Thank you!</p>
              </div>
            ) : (
              <>
                <h3 className="text-sm font-bold text-gray-900 mb-0.5">Feedback on this Question</h3>
                <p className="text-xs text-gray-500 mb-4">Help us improve the learning experience.</p>

                <div className="flex flex-wrap gap-1.5 mb-4">
                  {FEEDBACK_TYPES.map((ft) => (
                    <button
                      key={ft.value}
                      type="button"
                      onClick={() => setSelectedType(selectedType === ft.value ? null : ft.value)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all border ${
                        selectedType === ft.value
                          ? 'bg-[#594fb6] text-white border-[#594fb6]'
                          : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      {ft.label}
                    </button>
                  ))}
                </div>

                <textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Optional comment..."
                  className="w-full px-3 py-2 border border-gray-200 rounded-lg resize-none text-xs focus:outline-none focus:ring-1 focus:ring-[#594fb6] mb-3"
                  rows={2}
                  maxLength={200}
                />
                <div className="flex justify-between items-center">
                  <span className="text-[10px] text-gray-300">{comment.length}/200</span>
                  <button
                    onClick={handleSubmit}
                    disabled={!selectedType || submitting}
                    className="px-4 py-1.5 bg-[#594fb6] text-white rounded-full font-medium text-xs hover:bg-[#4a409d] transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5"
                  >
                    {submitting ? (
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-3 h-3" />
                        Submit
                      </>
                    )}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </>
  );
}

// Memoized: one instance per question inside exam modes that re-render every
// timer tick — memo prevents the flag button from re-rendering each second.
export default memo(QuestionFeedbackButton);
