"use client";

import { useState } from 'react';
import { Send, CheckCircle, Heart, Star, AlertCircle } from 'lucide-react';
import StudentLayout from '@shared/components/StudentLayout';
import { studentAPI } from '@shared/lib/apiClient';
import { REVIEW_EXAM_OPTIONS, type PublicReviewExam } from '@shared/lib/publicTestimonials';

export default function StudentTestimony() {
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [testimony, setTestimony] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [title, setTitle] = useState('');
  const [exam, setExam] = useState<PublicReviewExam>('Exit Exam');
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);
    if (!title.trim() || !testimony.trim() || rating === 0) return;
    setSubmitting(true);
    try {
      // The exam tag is required so the review can be filtered to the Exit
      // Exam or GAT and shown on the homepage once approved.
      await studentAPI.submitTestimonial({
        testimonial: `${title}\n\n${testimony}`,
        rating,
        course_or_exam: exam,
      });
      setSubmitted(true);
      setTimeout(() => {
        setTitle('');
        setTestimony('');
        setRating(0);
        setSubmitted(false);
      }, 3000);
    } catch (error) {
      const message =
        error instanceof Error && error.message
          ? error.message
          : 'Your testimony could not be saved. Please try again.';
      setSubmitError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <StudentLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold text-black">Share Your Testimony</h1>
          <p className="text-gray-600 mt-1">Tell others about your success story with Ofijan</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {submitted && (
              <div className="bg-green-50 border border-green-200 rounded-xl p-6 flex items-center gap-4">
                <CheckCircle className="w-8 h-8 text-green-600 shrink-0" />
                <div>
                  <h3 className="font-bold text-green-900 text-lg mb-1">Thank You!</h3>
                  <p className="text-sm text-green-700">
                    Your testimony has been submitted successfully. It will be reviewed before publishing.
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3 text-sm text-red-700"
              >
                <AlertCircle className="w-5 h-5 shrink-0" aria-hidden="true" />
                <span>{submitError}</span>
              </div>
            )}

            <div className="bg-white rounded-xl p-6 border border-gray-200">
              <div className="flex items-center gap-3 mb-6">
                <div className="w-12 h-12 bg-[#594fb6] rounded-lg flex items-center justify-center">
                  <Heart className="w-6 h-6 text-white" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-black">Submit Your Testimony</h2>
                  <p className="text-sm text-gray-600">Share how Ofijan helped you achieve your goals</p>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div>
                  <label htmlFor="testimony-exam" className="block text-sm font-medium text-black mb-2">
                    Which exam did you prepare for? *
                  </label>
                  <select
                    id="testimony-exam"
                    value={exam}
                    onChange={(e) => setExam(e.target.value as PublicReviewExam)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                    required
                  >
                    {REVIEW_EXAM_OPTIONS.map((option) => (
                      <option key={option} value={option}>
                        {option === 'GAT' ? 'GAT (Graduate Admission Test)' : option}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="testimony-title" className="block text-sm font-medium text-black mb-2">
                    Testimony Title *
                  </label>
                  <input
                    id="testimony-title"
                    type="text"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                    placeholder="e.g., Improved My Exam Score by 30%"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-black mb-2">Rating *</label>
                  <div className="flex gap-2">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`${star} star${star > 1 ? 's' : ''}`}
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
                </div>

                <div>
                  <label htmlFor="testimony-story" className="block text-sm font-medium text-black mb-2">
                    Your Story *
                  </label>
                  <textarea
                    id="testimony-story"
                    value={testimony}
                    onChange={(e) => setTestimony(e.target.value)}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                    rows={8}
                    placeholder="Share your experience... How did Ofijan help you? What results did you achieve?"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={rating === 0 || submitting}
                  className="w-full py-3 px-4 bg-[#594fb6] hover:bg-[#4a409d] text-white rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {submitting ? (
                    <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <Send className="w-5 h-5" />
                      Submit Testimony
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-gradient-to-br from-[#594fb6]/10 to-[#594fb6]/5 rounded-xl p-6 border border-[#594fb6]/20">
              <h3 className="font-bold text-black mb-3">Tips for a Great Testimony</h3>
              <ul className="space-y-2 text-sm text-gray-700">
                <li className="flex items-start gap-2"><span className="text-[#594fb6]">✓</span> Be specific about your achievements</li>
                <li className="flex items-start gap-2"><span className="text-[#594fb6]">✓</span> Mention specific features you used</li>
                <li className="flex items-start gap-2"><span className="text-[#594fb6]">✓</span> Share measurable results if possible</li>
                <li className="flex items-start gap-2"><span className="text-[#594fb6]">✓</span> Be honest and authentic</li>
                <li className="flex items-start gap-2"><span className="text-[#594fb6]">✓</span> Keep it positive and constructive</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </StudentLayout>
  );
}
