"use client";

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { usePathname } from 'next/navigation';
import {
  X,
  Star,
  ChevronLeft,
  ChevronRight,
  MessageSquare,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Lock,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  REFERENCE_TESTIMONIALS,
  SUPPORTED_EXAM_CATEGORIES,
  type TestimonialItem,
  isRouteExcluded,
  EXCLUDED_ROUTE_PREFIXES,
} from '../lib/feedbackService';

const DISMISSAL_STORAGE_KEY = 'ofijan_testimonials_dismissed_until';
const COOLDOWN_DAYS = 7;
const ENGAGEMENT_DELAY_MS = 8000;

export function isDismissed(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const until = localStorage.getItem(DISMISSAL_STORAGE_KEY);
    if (!until) return false;
    return Date.now() < Number(until);
  } catch {
    return false;
  }
}

export function setDismissed(days = COOLDOWN_DAYS): void {
  if (typeof window === 'undefined') return;
  try {
    const expireTime = Date.now() + days * 24 * 60 * 60 * 1000;
    localStorage.setItem(DISMISSAL_STORAGE_KEY, String(expireTime));
  } catch {
    // Ignore storage errors
  }
}

export default function TestimonialPopup() {
  const pathname = usePathname();
  const { user, isLoggedIn } = useAuth();

  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<'testimonials' | 'form'>('testimonials');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [testimonials, setTestimonials] = useState<TestimonialItem[]>(REFERENCE_TESTIMONIALS);

  // Form states
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [category, setCategory] = useState<string>(SUPPORTED_EXAM_CATEGORIES[0]);
  const [message, setMessage] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [consent, setConsent] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const modalRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);

  // Check if reduced motion is requested
  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // Auto-fill user name if logged in
  useEffect(() => {
    if (user?.name && !displayName) {
      setDisplayName(user.name);
    }
  }, [user, displayName]);

  // Load published testimonials or fallback to verified reference items
  useEffect(() => {
    let cancelled = false;
    fetch('/api/feedback')
      .then((res) => res.json())
      .then((data) => {
        if (!cancelled && data.success && Array.isArray(data.data) && data.data.length > 0) {
          // Combine fetched approved items with reference items, keeping reference items prominent
          const combined = [...data.data];
          REFERENCE_TESTIMONIALS.forEach((ref) => {
            if (!combined.some((item) => item.student_name === ref.student_name)) {
              combined.unshift(ref);
            }
          });
          setTestimonials(combined);
        }
      })
      .catch(() => {
        // Fallback to reference items
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Listen to manual trigger event (e.g. from buttons on home page or footer)
  useEffect(() => {
    const handleOpen = (e?: Event) => {
      const customEvent = e as CustomEvent<{ view?: 'testimonials' | 'form' }>;
      setView(customEvent?.detail?.view || 'testimonials');
      setIsOpen(true);
    };

    window.addEventListener('open-testimonial-popup', handleOpen);
    window.addEventListener('open-feedback-form', () => {
      setView('form');
      setIsOpen(true);
    });

    return () => {
      window.removeEventListener('open-testimonial-popup', handleOpen);
      window.removeEventListener('open-feedback-form', () => {});
    };
  }, []);

  // Timer to open popup after engagement delay on eligible routes
  useEffect(() => {
    if (isRouteExcluded(pathname) || isDismissed()) {
      return;
    }

    const timer = setTimeout(() => {
      // Re-verify route in case navigation occurred during timeout
      if (!isRouteExcluded(window.location.pathname) && !isDismissed()) {
        setIsOpen(true);
      }
    }, ENGAGEMENT_DELAY_MS);

    return () => clearTimeout(timer);
  }, [pathname]);

  // Carousel auto-advance
  useEffect(() => {
    if (!isOpen || view !== 'testimonials' || isPaused || prefersReducedMotion) {
      return;
    }

    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 6000);

    return () => clearInterval(interval);
  }, [isOpen, view, isPaused, testimonials.length, prefersReducedMotion]);

  // Keyboard navigation & focus management
  useEffect(() => {
    if (!isOpen) return;

    // Focus close button on open for accessibility
    setTimeout(() => {
      closeButtonRef.current?.focus();
    }, 50);

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleDismiss();
      } else if (view === 'testimonials') {
        if (e.key === 'ArrowRight') {
          handleNext();
        } else if (e.key === 'ArrowLeft') {
          handlePrev();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, view, testimonials.length]);

  const handleDismiss = useCallback(() => {
    setDismissed(COOLDOWN_DAYS);
    setIsOpen(false);
    setView('testimonials');
  }, []);

  const handlePrev = useCallback(() => {
    setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);
  }, [testimonials.length]);

  const handleNext = useCallback(() => {
    setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  }, [testimonials.length]);

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError(null);

    if (message.trim().length < 15) {
      setSubmitError('Please write at least 15 characters of feedback.');
      return;
    }

    setSubmitting(true);
    try {
      const token = typeof window !== 'undefined' ? localStorage.getItem('token') : null;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (token) {
        headers['Authorization'] = `Bearer ${token}`;
      }

      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          rating,
          category,
          message: message.trim(),
          display_name: displayName.trim() || undefined,
          consent_to_publish: consent,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        const errorMsg =
          data.errors && typeof data.errors === 'object'
            ? Object.values(data.errors).join(' ')
            : data.message || 'Failed to submit feedback.';
        setSubmitError(errorMsg);
      } else {
        setSubmitSuccess(true);
        // Persist dismissal so user is not prompted again immediately
        setDismissed(14);
        setTimeout(() => {
          setMessage('');
          setSubmitSuccess(false);
          setIsOpen(false);
          setView('testimonials');
        }, 3000);
      }
    } catch {
      setSubmitError('Network error. Please check your connection and try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // If closed or on an active exam / auth path, do not render
  if (!isOpen || isRouteExcluded(pathname)) return null;

  const currentItem = testimonials[currentIndex] || REFERENCE_TESTIMONIALS[0];
  const averageRating = (
    testimonials.reduce((sum, item) => sum + item.rating, 0) / (testimonials.length || 1)
  ).toFixed(1);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="testimonial-popup-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm transition-opacity duration-300"
      onKeyDown={(e) => {
        if (e.key === 'Escape') handleDismiss();
      }}
    >
      <div
        ref={modalRef}
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
        className="relative w-full max-w-lg bg-white rounded-2xl shadow-2xl border border-gray-100 overflow-hidden transform transition-all duration-300"
      >
        {/* Header gradient banner */}
        <div className="bg-gradient-to-r from-[#594fb6] to-[#43399e] px-6 py-5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white/20 flex items-center justify-center">
              <Sparkles className="w-4 h-4 text-white" />
            </div>
            <div>
              <h2 id="testimonial-popup-title" className="text-lg font-bold leading-tight">
                {view === 'testimonials' ? 'Student Voices' : 'Share Your Experience'}
              </h2>
              <p className="text-xs text-white/80">Ofijan Exams — Your Exam Companion</p>
            </div>
          </div>
          <button
            ref={closeButtonRef}
            onClick={handleDismiss}
            aria-label="Close popup"
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/25 flex items-center justify-center text-white transition-colors focus:outline-none focus:ring-2 focus:ring-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* View 1: Testimonials Carousel */}
        {view === 'testimonials' && (
          <div className="p-6">
            {/* Aggregate rating badge */}
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-gray-100">
              <div className="flex items-center gap-2">
                <div className="flex text-amber-400">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(Number(averageRating))
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-semibold text-gray-700">
                  {averageRating} / 5.0 Rating
                </span>
              </div>
              <span className="text-xs bg-[#594fb6]/10 text-[#594fb6] font-medium px-2.5 py-0.5 rounded-full">
                Verified Student Reviews
              </span>
            </div>

            {/* Testimonial Quote Card */}
            <div className="min-h-[140px] flex flex-col justify-between py-2">
              <p className="text-gray-800 text-sm sm:text-base leading-relaxed italic mb-4">
                &ldquo;{currentItem.testimonial}&rdquo;
              </p>
              <div className="flex items-center justify-between mt-auto">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#594fb6]/10 border border-[#594fb6]/20 flex items-center justify-center font-bold text-[#594fb6] text-sm">
                    {currentItem.student_name.charAt(0).toUpperCase()}
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-gray-900 leading-tight">
                      {currentItem.student_name}
                    </h4>
                    <p className="text-xs text-gray-500 font-medium">
                      {currentItem.course_or_exam}
                    </p>
                  </div>
                </div>

                <div className="flex text-amber-400" aria-label={`Rated ${currentItem.rating} of 5`}>
                  {Array.from({ length: 5 }, (_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < currentItem.rating
                          ? 'fill-amber-400 text-amber-400'
                          : 'text-gray-300'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Carousel Navigation & Indicators */}
            <div className="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
              <div className="flex gap-1.5 items-center">
                {testimonials.map((_, idx) => (
                  <button
                    key={idx}
                    onClick={() => setCurrentIndex(idx)}
                    aria-label={`Go to slide ${idx + 1}`}
                    className={`h-2 rounded-full transition-all duration-200 ${
                      idx === currentIndex ? 'w-6 bg-[#594fb6]' : 'w-2 bg-gray-200 hover:bg-gray-300'
                    }`}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={handlePrev}
                  aria-label="Previous testimonial"
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  onClick={handleNext}
                  aria-label="Next testimonial"
                  className="p-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-600 transition"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col sm:flex-row gap-2.5">
              <button
                onClick={() => setView('form')}
                className="flex-1 py-2.5 px-4 bg-[#594fb6] hover:bg-[#4a409d] text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 shadow-sm"
              >
                <MessageSquare className="w-4 h-4" />
                Share your experience
              </button>
              <button
                onClick={handleDismiss}
                className="py-2.5 px-4 text-gray-600 hover:text-gray-800 text-sm font-medium rounded-xl hover:bg-gray-100 transition"
              >
                Maybe later
              </button>
            </div>
          </div>
        )}

        {/* View 2: Feedback Form */}
        {view === 'form' && (
          <div className="p-6">
            {submitSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 rounded-full bg-green-100 text-green-600 flex items-center justify-center mx-auto">
                  <CheckCircle2 className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-bold text-gray-900">Thank You for Your Feedback!</h3>
                <p className="text-sm text-gray-600 max-w-sm mx-auto">
                  Your feedback has been received and will be reviewed by our team before publishing.
                </p>
              </div>
            ) : (
              <form onSubmit={handleFormSubmit} className="space-y-4">
                {submitError && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Rating selection */}
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                    How would you rate Ofijan? *
                  </label>
                  <div className="flex gap-1.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        className="p-1 text-gray-300 hover:scale-110 transition"
                        aria-label={`Rate ${star} stars`}
                      >
                        <Star
                          className={`w-7 h-7 ${
                            star <= (hoverRating || rating)
                              ? 'text-amber-400 fill-amber-400'
                              : 'text-gray-300'
                          }`}
                        />
                      </button>
                    ))}
                  </div>
                </div>

                {/* Exam Category */}
                <div>
                  <label
                    htmlFor="feedback-category-select"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Exam or Department Category *
                  </label>
                  <select
                    id="feedback-category-select"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                  >
                    {SUPPORTED_EXAM_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Written Message */}
                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label
                      htmlFor="feedback-message-text"
                      className="text-xs font-semibold text-gray-700"
                    >
                      Your Story or Feedback *
                    </label>
                    <span className="text-[11px] text-gray-400">
                      {message.length} / 500
                    </span>
                  </div>
                  <textarea
                    id="feedback-message-text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    maxLength={500}
                    rows={4}
                    placeholder="How did Ofijan help you prepare? What features worked best for you?"
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                    required
                  />
                </div>

                {/* Optional Display Name */}
                <div>
                  <label
                    htmlFor="feedback-display-name"
                    className="block text-xs font-semibold text-gray-700 mb-1.5"
                  >
                    Display Name (Optional)
                  </label>
                  <input
                    id="feedback-display-name"
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="e.g. Salah M."
                    maxLength={50}
                    className="w-full px-3 py-2 border border-gray-300 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#594fb6]"
                  />
                  <p className="text-[11px] text-gray-400 mt-1">
                    Leave blank to appear as an Anonymous Student.
                  </p>
                </div>

                {/* Consent Checkbox */}
                <div className="flex items-start gap-2 pt-1">
                  <input
                    id="feedback-consent-checkbox"
                    type="checkbox"
                    checked={consent}
                    onChange={(e) => setConsent(e.target.checked)}
                    className="mt-0.5 rounded text-[#594fb6] focus:ring-[#594fb6]"
                  />
                  <label htmlFor="feedback-consent-checkbox" className="text-xs text-gray-600 leading-tight">
                    I agree to let Ofijan publish my review and display name publicly after review.
                  </label>
                </div>

                {/* Form Buttons */}
                <div className="pt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={() => setView('testimonials')}
                    className="px-4 py-2.5 border border-gray-200 text-gray-600 text-sm font-semibold rounded-xl hover:bg-gray-50 transition"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    disabled={submitting || message.trim().length < 15}
                    className="flex-1 py-2.5 bg-[#594fb6] hover:bg-[#4a409d] text-white text-sm font-semibold rounded-xl transition flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {submitting ? (
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    ) : (
                      'Submit Feedback'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
