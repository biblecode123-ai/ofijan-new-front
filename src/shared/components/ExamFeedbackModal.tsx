"use client";

import { memo, useState } from 'react';
import { Star, X, Send } from 'lucide-react';
import { studentAPI } from '@shared/lib/apiClient';

interface ExamFeedbackModalProps {
  examId: string | number;
  examTitle?: string;
  attemptId?: number;
  onClose: () => void;
  onSubmitted: () => void;
}

function ExamFeedbackModal({ examId, examTitle, onClose, onSubmitted }: ExamFeedbackModalProps) {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) return;
    setSubmitting(true);
    try {
      await studentAPI.submitTestimonial({
        testimonial: comment || 'Great exam!',
        rating,
        course_or_exam: examTitle || String(examId),
      });
      setSubmitted(true);
      setTimeout(onSubmitted, 2000);
    } catch {
      // silent
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="relative max-w-md w-full bg-white rounded-3xl shadow-2xl p-6 sm:p-8">
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-gray-600">
          <X className="w-5 h-5" />
        </button>

        {submitted ? (
          <div className="text-center py-6">
            <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="w-8 h-8 text-green-600 fill-green-600" />
            </div>
            <h3 className="text-xl font-bold text-gray-900 mb-2">Thank You!</h3>
            <p className="text-gray-500">Your feedback helps us improve.</p>
          </div>
        ) : (
          <>
            <h3 className="text-xl font-bold text-gray-900 mb-1">How was this exam?</h3>
            <p className="text-sm text-gray-500 mb-6">Your feedback helps us improve the experience.</p>

            <div className="flex justify-center gap-2 mb-6">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="p-1 transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-8 h-8 ${
                      star <= (hoverRating || rating)
                        ? 'text-yellow-400 fill-yellow-400'
                        : 'text-gray-300'
                    }`}
                  />
                </button>
              ))}
            </div>

            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Share your thoughts (optional)..."
              className="w-full px-4 py-3 border border-gray-200 rounded-xl resize-none focus:outline-none focus:ring-2 focus:ring-[#594fb6] focus:border-transparent"
              rows={4}
            />

            <button
              onClick={handleSubmit}
              disabled={rating === 0 || submitting}
              className="mt-4 w-full py-3 bg-[#594fb6] text-white rounded-xl font-bold hover:bg-[#4a409d] transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              {submitting ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Send className="w-4 h-4" />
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

// Memoized: rendered conditionally inside exam modes that re-render every
// timer tick — memo prevents the modal from re-rendering each second.
export default memo(ExamFeedbackModal);
